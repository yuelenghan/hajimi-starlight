import Cocoa
import CoreServices
import Darwin
import Foundation
import WebKit

struct HitRect {
    let x: CGFloat
    let y: CGFloat
    let w: CGFloat
    let h: CGFloat
    let kind: String
}

struct AnchorOffset: Codable {
    var dxFromRight: Double
    var dyFromBottom: Double
    var followActiveOnly: Bool
    var themeMode: String?
    var pinnedScreenX: Double?
    var pinnedScreenY: Double?
}

final class NonActivatingPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect {
        return frameRect
    }
}

/// Long-lived NDJSON bridge to `adapters/telemetry.py --serve`.
/// Eliminates repeated Python interpreter cold-starts on high-frequency file events
/// and streams line-delimited responses incrementally to avoid 64KB POSIX pipe deadlocks.
final class TelemetryWorker {
    private let pythonBin: String
    private let telemetryScript: URL
    private let dataDir: URL

    private var process: Process?
    private var inPipe: Pipe?
    private var outPipe: Pipe?
    private var readBuffer = Data()
    private var scanOffset = 0

    init(pythonBin: String, telemetryScript: URL, dataDir: URL) {
        self.pythonBin = pythonBin
        self.telemetryScript = telemetryScript
        self.dataDir = dataDir
    }

    private func startIfNeeded() -> Bool {
        if let p = process, p.isRunning, inPipe != nil, outPipe != nil {
            return true
        }
        teardown()
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: pythonBin)
        proc.arguments = [telemetryScript.path, "--data-dir=\(dataDir.path)", "--serve"]
        let ip = Pipe()
        let op = Pipe()
        proc.standardInput = ip
        proc.standardOutput = op
        proc.standardError = FileHandle.nullDevice
        do {
            try proc.run()
            self.process = proc
            self.inPipe = ip
            self.outPipe = op
            self.readBuffer.removeAll(keepingCapacity: true)
            self.scanOffset = 0
            return true
        } catch {
            teardown()
            return false
        }
    }

    private func teardown() {
        if let ip = inPipe {
            try? ip.fileHandleForWriting.close()
        }
        if let op = outPipe {
            try? op.fileHandleForReading.close()
        }
        if let p = process, p.isRunning {
            p.terminate()
            p.waitUntilExit()
        }
        process = nil
        inPipe = nil
        outPipe = nil
        readBuffer.removeAll(keepingCapacity: false)
        scanOffset = 0
    }

    private func readNextLine(from handle: FileHandle) -> Data? {
        while true {
            let searchStart = readBuffer.startIndex + scanOffset
            if searchStart < readBuffer.endIndex,
               let nlIdx = readBuffer[searchStart...].firstIndex(of: 0x0A) {
                let line = readBuffer.subdata(in: readBuffer.startIndex..<nlIdx)
                readBuffer.removeSubrange(readBuffer.startIndex...nlIdx)
                scanOffset = 0
                return line
            }
            scanOffset = readBuffer.count
            let chunk = handle.availableData
            if chunk.isEmpty {
                return nil
            }
            readBuffer.append(chunk)
        }
    }

    /// Execute one JSON request on the worker's serial queue, retrying once on unexpected worker exit.
    func request(_ payload: [String: Any]) -> Data? {
        guard var reqData = try? JSONSerialization.data(withJSONObject: payload, options: []) else {
            return nil
        }
        reqData.append(0x0A)

        for attempt in 0..<2 {
            guard startIfNeeded(), let ip = inPipe, let op = outPipe else {
                return nil
            }
            do {
                try ip.fileHandleForWriting.write(contentsOf: reqData)
            } catch {
                teardown()
                if attempt == 0 { continue }
                return nil
            }
            if let line = readNextLine(from: op.fileHandleForReading) {
                return line
            }
            teardown()
        }
        return nil
    }

    func stop() {
        if let ip = inPipe, let p = process, p.isRunning {
            let quitBytes = Data("{\"cmd\":\"quit\"}\n".utf8)
            try? ip.fileHandleForWriting.write(contentsOf: quitBytes)
        }
        teardown()
    }
}

final class HajimiOverlayApp: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let pluginRoot: URL
    private let dataDir: URL
    private let cliDataDir: URL
    private let cliAnnotationsDir: URL
    private let cliPresenceDir: URL
    private let enableCliHost: Bool
    private let overlayHtml: URL
    private let telemetryScript: URL
    private let anchorFile: URL
    private let profileFile: URL
    private let pythonBin: String
    private let runDragTest: Bool
    private let runTopmostTest: Bool
    private let instanceLockFd: Int32
    private var currentOwnerPid: pid_t?
    private var ownerWatcher: DispatchSourceProcess?

    private var window: NonActivatingPanel!
    private var webView: WKWebView!
    private var statusItem: NSStatusItem?
    private var activeOnlyItem: NSMenuItem?
    private var showBubbleItem: NSMenuItem?
    private var themeMenuItem: NSMenuItem?
    private var langMenuItem: NSMenuItem?
    private var outfitMenuItems: [String: NSMenuItem] = [:]
    private var currentOutfitMode: String = "auto"
    private var currentLang: String = "en"
    private var isCardOpen = false
    private var isCollapsed = false
    private var lastEdgeSig: String = ""
    private let panelSize = NSSize(width: 364, height: 980)
    private let petBottomPadDelta: CGFloat = 380
    private var hitRects: [HitRect] = []
    private var cacheHoverRects: [HitRect] = []
    private var hoveredCacheZone: String = ""
    private var cachedWindowFrame: NSRect = .zero
    private var cachedHitBoundsInScreen: NSRect = .zero
    private var lastGlobalMoveCheckAt: CFAbsoluteTime = 0
    private var lastGlobalMovePt: NSPoint = .zero
    private var localMouseMonitor: Any?
    private var globalMouseMonitor: Any?
    private var dirFD: CInt = -1
    private var dirWatcher: DispatchSourceFileSystemObject?
    private var configDirFD: CInt = -1
    private var configDirWatcher: DispatchSourceFileSystemObject?
    private var appStorageDirFD: CInt = -1
    private var appStorageDirWatcher: DispatchSourceFileSystemObject?
    private var lastAppStorageSig: String = ""
    private var distributedObservers: [NSObjectProtocol] = []
    private var annotationsDirFD: CInt = -1
    private var annotationsDirWatcher: DispatchSourceFileSystemObject?
    private var cliDirFD: CInt = -1
    private var cliDirWatcher: DispatchSourceFileSystemObject?
    private var cliAnnotationsDirFD: CInt = -1
    private var cliAnnotationsDirWatcher: DispatchSourceFileSystemObject?
    private var cliPresenceDirFD: CInt = -1
    private var cliPresenceDirWatcher: DispatchSourceFileSystemObject?
    private var cliPidWatchers: [pid_t: DispatchSourceProcess] = [:]
    private var activeHostSource: String = "auto"
    private var lastKnownHostSource: String = "app"
    private var activeHostOwnerPid: pid_t? = nil
    private var activeCliPids: [pid_t] = []
    private var lastCliStateSig: String = ""
    private var watchedTranscriptPath: String = ""
    private var watchedTranscriptInode: UInt64 = 0
    private var transcriptFD: CInt = -1
    private var transcriptWatcher: DispatchSourceFileSystemObject?
    private var transcriptDirFD: CInt = -1
    private var transcriptDirWatcher: DispatchSourceFileSystemObject?
    private var transcriptRetryWork: DispatchWorkItem?
    private var transcriptRetryCount: Int = 0
    private var mouseUpSyncWork: DispatchWorkItem?
    private var syncCoalesceWork: DispatchWorkItem?
    private var hostClickRefreshWork1: DispatchWorkItem?
    private var hostClickRefreshWork2: DispatchWorkItem?
    private var fsEventStream: FSEventStreamRef? = nil
    private var watchedFsEventPaths: Set<String> = []
    private var lastTranscriptSig: String = ""
    private var unifiedTelemetryDebounceWork: DispatchWorkItem?
    private var unifiedTelemetryDeadline: CFAbsoluteTime = 0
    private var unifiedTelemetryAllowInvisibleSync: Bool = false
    private var lastWatcherCheckAt: CFAbsoluteTime = 0
    private var cachedPrimaryMaxY: CGFloat = 900
    private var workspaceObservers: [NSObjectProtocol] = []
    private var appObservers: [NSObjectProtocol] = []
    private var lastStateSig: String = ""
    private var lastProfileSig: String = ""
    private var lastConfigMtimeNs: Int64 = 0
    private var detectedAntigravityTheme: String = "dark"

    private var isPolling = false
    private var pollQueued = false
    private var mouseDownActive = false
    private var isDragging = false
    private var mouseDownScreen = NSPoint.zero
    private var mouseDownOrigin = NSPoint.zero
    private var lastMouseDownKind = ""
    private var pendingSingleClick: DispatchWorkItem?

    private var userHidden = false
    private var showBubble = true
    private var lastAppliedTargetFrame: NSRect?
    private var dynamicVisualInsets: (left: CGFloat, right: CGFloat, bottom: CGFloat, top: CGFloat)? = nil
    private var anchor = AnchorOffset(dxFromRight: 22, dyFromBottom: 24, followActiveOnly: true, themeMode: "auto")
    private var alwaysOnTop: Bool { !anchor.followActiveOnly }
    private let pollQueue = DispatchQueue(label: "hajimi.telemetry.poll", qos: .utility)
    private lazy var telemetryWorker = TelemetryWorker(
        pythonBin: pythonBin,
        telemetryScript: telemetryScript,
        dataDir: dataDir
    )

    init(pluginRoot: URL, dataDir: URL, runDragTest: Bool = false, runTopmostTest: Bool = false, ownerPid: pid_t? = nil, instanceLockFd: Int32 = -1) {
        self.pluginRoot = pluginRoot
        self.dataDir = dataDir
        let homeDir = FileManager.default.homeDirectoryForCurrentUser
        let defaultAppData = homeDir.appendingPathComponent(".gemini/antigravity/plugin_data/hajimi-starlight").standardizedFileURL.path
        let defaultCliData = homeDir.appendingPathComponent(".gemini/antigravity-cli/plugin_data/hajimi-starlight").standardizedFileURL.path
        let resolvedData = dataDir.standardizedFileURL.path
        self.cliDataDir = homeDir.appendingPathComponent(".gemini/antigravity-cli/plugin_data/hajimi-starlight")
        self.cliAnnotationsDir = homeDir.appendingPathComponent(".gemini/antigravity-cli/annotations")
        self.cliPresenceDir = homeDir.appendingPathComponent(".gemini/antigravity-cli/presence")
        self.enableCliHost = !runDragTest && !runTopmostTest && (resolvedData == defaultAppData || resolvedData == defaultCliData)
        self.runDragTest = runDragTest
        self.runTopmostTest = runTopmostTest
        self.instanceLockFd = instanceLockFd
        self.currentOwnerPid = ownerPid
        self.overlayHtml = pluginRoot.appendingPathComponent("ui/overlay.html")
        self.telemetryScript = pluginRoot.appendingPathComponent("adapters/telemetry.py")
        self.anchorFile = dataDir.appendingPathComponent("overlay_anchor.json")
        self.profileFile = dataDir.appendingPathComponent("pet_profile.json")
        let envPython = ProcessInfo.processInfo.environment["HAJIMI_PYTHON"]
        let venvPython = pluginRoot.appendingPathComponent(".venv/bin/python3").path
        let candidates = [
            envPython,
            venvPython,
            "/opt/homebrew/bin/python3",
            "/usr/local/bin/python3",
            "/usr/bin/python3",
        ].compactMap { $0 }
        self.pythonBin = candidates.first(where: { FileManager.default.isExecutableFile(atPath: $0) })
            ?? "/usr/bin/python3"
        super.init()
        loadAnchor()
        loadShowBubblePref()
    }

    private func refreshScreenMetricsCache() {
        cachedPrimaryMaxY = NSScreen.screens.first?.frame.maxY ?? NSScreen.main?.frame.maxY ?? 900
    }

    private func cancelUnifiedTelemetryDebounce() {
        unifiedTelemetryDebounceWork?.cancel()
        unifiedTelemetryDebounceWork = nil
        unifiedTelemetryDeadline = 0
        unifiedTelemetryAllowInvisibleSync = false
    }

    private func scheduleTelemetryFetch(delay: TimeInterval, allowInvisibleSync: Bool = false) {
        guard !userHidden else { return }
        if !allowInvisibleSync && !window.isVisible { return }
        let targetDeadline = CFAbsoluteTimeGetCurrent() + delay
        if allowInvisibleSync {
            unifiedTelemetryAllowInvisibleSync = true
        }
        if unifiedTelemetryDebounceWork != nil && unifiedTelemetryDeadline <= targetDeadline + 0.005 {
            return
        }
        unifiedTelemetryDebounceWork?.cancel()
        unifiedTelemetryDeadline = targetDeadline
        let work = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            let canSyncInvisible = self.unifiedTelemetryAllowInvisibleSync
            self.unifiedTelemetryDebounceWork = nil
            self.unifiedTelemetryDeadline = 0
            self.unifiedTelemetryAllowInvisibleSync = false
            guard !self.userHidden else { return }
            if !self.window.isVisible {
                if canSyncInvisible {
                    self.syncWithAntigravityWindow(force: false)
                } else {
                    return
                }
            }
            if self.window.isVisible {
                self.fetchTelemetry(forceRefresh: false)
            }
        }
        unifiedTelemetryDebounceWork = work
        DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: work)
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        refreshScreenMetricsCache()
        setupWindow()
        setupMouseMonitor()
        setupStatusBar()
        setupWorkspaceObserver()
        syncWithAntigravityWindow(force: true)

        if runDragTest {
            executeAutomatedDragTest()
            return
        }
        if runTopmostTest {
            executeAutomatedTopmostTest()
            return
        }

        startDataDirWatcher()
        startConfigDirWatcher()
        startAppStorageDirWatcher()
        startAnnotationsDirWatcher()
        if enableCliHost {
            startCliWatchers()
        }
        startOrUpdateMetadataFsEventStream()
        startOwnerWatcher()
        if window.isVisible {
            fetchTelemetry(forceRefresh: false)
        }
    }

    private static func cCharArrayString<T>(_ tuple: T) -> String {
        return withUnsafeBytes(of: tuple) { raw -> String in
            let bytes = raw.bindMemory(to: UInt8.self)
            let len = bytes.firstIndex(of: 0) ?? bytes.count
            return String(decoding: bytes.prefix(len), as: UTF8.self)
        }
    }

    private static func listAllProcs() -> [kinfo_proc] {
        var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_ALL]
        let stride = MemoryLayout<kinfo_proc>.stride
        var size: Int = 0
        guard sysctl(&mib, UInt32(mib.count), nil, &size, nil, 0) == 0 else {
            return []
        }
        var extra = 64
        for _ in 0..<3 {
            let cap = max(1, size / stride) + extra
            var procs = [kinfo_proc](repeating: kinfo_proc(), count: cap)
            var bufSize = cap * stride
            if sysctl(&mib, UInt32(mib.count), &procs, &bufSize, nil, 0) == 0 {
                let count = min(cap, bufSize / stride)
                if count < procs.count {
                    procs.removeLast(procs.count - count)
                }
                return procs
            }
            if errno != ENOMEM {
                return []
            }
            extra *= 2
            var refreshedSize: Int = 0
            if sysctl(&mib, UInt32(mib.count), nil, &refreshedSize, nil, 0) == 0 && refreshedSize > size {
                size = refreshedSize
            }
        }
        return []
    }

    private static func procArgs(for pid: pid_t) -> [String]? {
        var mib: [Int32] = [CTL_KERN, KERN_PROCARGS2, pid]
        var size: Int = 0
        guard sysctl(&mib, UInt32(mib.count), nil, &size, nil, 0) == 0,
              size > MemoryLayout<Int32>.size else {
            return nil
        }
        var buf = [UInt8](repeating: 0, count: size)
        guard sysctl(&mib, UInt32(mib.count), &buf, &size, nil, 0) == 0,
              size > MemoryLayout<Int32>.size else {
            return nil
        }
        var argc: Int32 = 0
        _ = memcpy(&argc, &buf, MemoryLayout<Int32>.size)
        guard argc > 0, argc < 4096 else { return nil }
        var idx = MemoryLayout<Int32>.size
        let limit = min(size, buf.count)
        while idx < limit && buf[idx] != 0 { idx += 1 }
        while idx < limit && buf[idx] == 0 { idx += 1 }
        var result: [String] = []
        result.reserveCapacity(Int(argc))
        for _ in 0..<Int(argc) {
            if idx >= limit { break }
            let start = idx
            while idx < limit && buf[idx] != 0 { idx += 1 }
            if idx > start {
                result.append(String(decoding: buf[start..<idx], as: UTF8.self))
            } else {
                result.append("")
            }
            idx += 1
        }
        return result
    }

    private func findSurvivingMcpOwnerPid(excluding deadPid: pid_t) -> pid_t? {
        let myUid = getuid()
        for kp in HajimiOverlayApp.listAllProcs() {
            let pid = kp.kp_proc.p_pid
            if pid <= 1 || pid == deadPid { continue }
            guard kp.kp_eproc.e_ucred.cr_uid == myUid else { continue }
            guard let argv = HajimiOverlayApp.procArgs(for: pid) else { continue }
            if argv.contains(where: { $0.contains("hajimi_mcp.py") }) && kill(pid, 0) == 0 {
                return pid
            }
        }
        return nil
    }

    private func attachOwnerWatcher(to pid: pid_t) {
        ownerWatcher?.cancel()
        ownerWatcher = nil
        currentOwnerPid = pid
        let src = DispatchSource.makeProcessSource(identifier: pid, eventMask: .exit, queue: .main)
        src.setEventHandler { [weak self] in
            guard let self = self else { return }
            if self.enableCliHost, let nextOwner = self.findSurvivingMcpOwnerPid(excluding: pid) {
                self.attachOwnerWatcher(to: nextOwner)
                return
            }
            self.saveAnchor()
            NSApp.terminate(nil)
        }
        src.resume()
        ownerWatcher = src
    }

    private func startOwnerWatcher() {
        guard let pid = currentOwnerPid, pid > 1 else { return }
        if kill(pid, 0) != 0 && errno == ESRCH {
            if enableCliHost, let nextOwner = findSurvivingMcpOwnerPid(excluding: pid) {
                attachOwnerWatcher(to: nextOwner)
                return
            }
            DispatchQueue.main.async { NSApp.terminate(nil) }
            return
        }
        attachOwnerWatcher(to: pid)
    }

    func applicationWillTerminate(_ notification: Notification) {
        ownerWatcher?.cancel()
        ownerWatcher = nil
        for (_, src) in cliPidWatchers {
            src.cancel()
        }
        cliPidWatchers.removeAll()
        pendingSingleClick?.cancel()
        pendingSingleClick = nil
        cancelUnifiedTelemetryDebounce()
        syncCoalesceWork?.cancel()
        syncCoalesceWork = nil
        mouseUpSyncWork?.cancel()
        hostClickRefreshWork1?.cancel()
        hostClickRefreshWork2?.cancel()
        stopMetadataFsEventStream()
        dirWatcher?.cancel()
        configDirWatcher?.cancel()
        appStorageDirWatcher?.cancel()
        annotationsDirWatcher?.cancel()
        cliDirWatcher?.cancel()
        cliAnnotationsDirWatcher?.cancel()
        cliPresenceDirWatcher?.cancel()
        transcriptWatcher?.cancel()
        transcriptDirWatcher?.cancel()
        pollQueue.sync {
            telemetryWorker.stop()
        }
        for obs in workspaceObservers {
            NSWorkspace.shared.notificationCenter.removeObserver(obs)
        }
        for obs in appObservers {
            NotificationCenter.default.removeObserver(obs)
        }
        for obs in distributedObservers {
            DistributedNotificationCenter.default().removeObserver(obs)
        }
        if let m = localMouseMonitor { NSEvent.removeMonitor(m) }
        if let g = globalMouseMonitor { NSEvent.removeMonitor(g) }
        saveAnchor()
        let pidFile = dataDir.appendingPathComponent("overlay.pid")
        if let txt = try? String(contentsOf: pidFile, encoding: .utf8),
           txt.trimmingCharacters(in: .whitespacesAndNewlines) == "\(getpid())" {
            try? FileManager.default.removeItem(at: pidFile)
        }
        if instanceLockFd >= 0 {
            _ = posixFlock(instanceLockFd, LOCK_UN)
            Darwin.close(instanceLockFd)
        }
    }

    private func loadAnchor() {
        guard let data = try? Data(contentsOf: anchorFile),
              let decoded = try? JSONDecoder().decode(AnchorOffset.self, from: data) else {
            return
        }
        anchor = decoded
    }

    private func saveAnchor() {
        try? FileManager.default.createDirectory(at: dataDir, withIntermediateDirectories: true)
        if let data = try? JSONEncoder().encode(anchor) {
            try? data.write(to: anchorFile, options: .atomic)
        }
    }

    private func tr(_ en: String, _ zh: String) -> String {
        return currentLang == "zh" ? zh : en
    }

    private func loadShowBubblePref() {
        guard let data = try? Data(contentsOf: profileFile),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            return
        }
        if let val = obj["showBubble"] as? Bool {
            showBubble = val
        }
        if let aot = obj["alwaysOnTop"] as? Bool {
            anchor.followActiveOnly = !aot
        }
        if let lg = obj["lang"] as? String {
            currentLang = (lg.lowercased() == "zh") ? "zh" : "en"
        }
    }

    private func applyWindowLevelAndBehavior() {
        guard let w = window else { return }
        if alwaysOnTop {
            w.level = .statusBar
            w.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            statusItem?.button?.toolTip = tr("Hajimi Starlight · Always on top", "哈基米星夜 · 全局置顶中")
        } else {
            w.level = .floating
            w.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            statusItem?.button?.toolTip = tr("Hajimi Starlight · Smart companion", "哈基米星夜 · 智能跟随伴侣")
        }
    }

    private func pushAlwaysOnTopToWebView() {
        let jsVal = alwaysOnTop ? "true" : "false"
        webView.evaluateJavaScript("window.__HAJIMI_SET_ALWAYS_ON_TOP__ && window.__HAJIMI_SET_ALWAYS_ON_TOP__(\(jsVal));", completionHandler: nil)
    }

    private func dispatchTelemetryPayload(_ payload: [String: Any], syncHostState: Bool = false, completion: (() -> Void)? = nil) {
        pollQueue.async { [weak self] in
            defer {
                if let completion = completion {
                    DispatchQueue.main.async(execute: completion)
                }
            }
            guard let self = self,
                  let data = self.telemetryWorker.request(payload),
                  let jsonStr = String(data: data, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines),
                  !jsonStr.isEmpty else {
                return
            }
            // Parse snapshot JSON on pollQueue off the main thread
            let parsedObj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            if parsedObj?["error"] != nil {
                return
            }
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                if syncHostState, let obj = parsedObj {
                    self.syncHostStateFromSnapshot(obj)
                }
                let js = "window.__HAJIMI_UPDATE__ && window.__HAJIMI_UPDATE__(\(jsonStr));"
                self.webView.evaluateJavaScript(js, completionHandler: nil)
            }
        }
    }

    private func withHostContext(_ payload: [String: Any]) -> [String: Any] {
        var out = payload
        out["host"] = activeHostSource
        out["lastHost"] = lastKnownHostSource
        out["cliPids"] = activeCliPids.map { Int($0) }
        return out
    }

    private func syncHostStateFromSnapshot(_ obj: [String: Any]) {
        if let prof = obj["profile"] as? [String: Any],
           let sb = prof["showBubble"] as? Bool,
           self.showBubble != sb {
            self.showBubble = sb
            self.showBubbleItem?.state = sb ? .on : .off
        }
        if let prof = obj["profile"] as? [String: Any],
           let aot = prof["alwaysOnTop"] as? Bool,
           aot != self.alwaysOnTop {
            self.setAlwaysOnTop(aot, persistProfile: false)
        }
        if let prof = obj["profile"] as? [String: Any],
           let lg = prof["lang"] as? String {
            let norm = (lg.lowercased() == "zh") ? "zh" : "en"
            if norm != self.currentLang {
                self.currentLang = norm
                self.rebuildStatusBarMenu()
                self.applyWindowLevelAndBehavior()
            }
        }
        if let th = obj["theme"] as? [String: Any],
           let mode = th["mode"] as? String,
           (mode == "dark" || mode == "light"),
           mode != self.detectedAntigravityTheme {
            self.detectedAntigravityTheme = mode
            self.themeMenuItem?.title = self.themeMenuTitle()
        }
        if let cid = obj["activeConversationId"] as? String {
            let src = (obj["activeSource"] as? String) ?? "app"
            self.updateTranscriptWatcher(convId: cid, source: src)
        }
        self.ensureDirectoryWatchersAttached()
        if let fest = obj["festival"] as? [String: Any],
           let om = fest["outfitMode"] as? String,
           om != self.currentOutfitMode {
            self.syncOutfitMenuState(om)
        }
    }

    private func persistAlwaysOnTop(_ val: Bool) {
        dispatchTelemetryPayload(withHostContext(["cmd": "set_always_on_top", "value": val]))
    }

    private func setAlwaysOnTop(_ enabled: Bool, persistProfile: Bool = true) {
        let changed = (enabled != alwaysOnTop)
        anchor.followActiveOnly = !enabled
        if enabled {
            anchor.pinnedScreenX = Double(window.frame.origin.x)
            anchor.pinnedScreenY = Double(window.frame.origin.y)
        } else if changed, let target = findActiveHostWindowFrame() {
            lastAppliedTargetFrame = target
            anchor.dxFromRight = Double(target.maxX - window.frame.maxX)
            anchor.dyFromBottom = Double((window.frame.minY + petBottomPadDelta) - target.minY)
        }
        activeOnlyItem?.state = enabled ? .on : .off
        saveAnchor()
        applyWindowLevelAndBehavior()
        pushAlwaysOnTopToWebView()
        if persistProfile && changed {
            persistAlwaysOnTop(enabled)
        }
        syncWithAntigravityWindow(force: true)
    }

    private func persistShowBubble(_ val: Bool) {
        dispatchTelemetryPayload(withHostContext(["cmd": "set_bubble", "value": val]))
    }

    private func persistOutfitMode(_ mode: String) {
        let cleaned = mode.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let valid = ["auto", "normal", "commander", "christmas", "spring", "midautumn", "halloween"].contains(cleaned) ? cleaned : "auto"
        dispatchTelemetryPayload(withHostContext(["cmd": "set_outfit", "value": valid]))
    }

    private func persistInteraction(_ action: String) {
        let cleaned = action.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let valid = ["pet", "pat", "poke", "tap", "feed", "play"].contains(cleaned) ? cleaned : "pat"
        dispatchTelemetryPayload(withHostContext(["cmd": "interact", "value": valid]))
    }

    private func findWindowFrame(forOwnerPid ownerPid: pid_t) -> NSRect? {
        guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
            return nil
        }
        let primaryMaxY = cachedPrimaryMaxY
        for w in list {
            let pid = w[kCGWindowOwnerPID as String] as? Int ?? -1
            let layer = w[kCGWindowLayer as String] as? Int ?? -1
            if layer != 0 || pid != Int(ownerPid) { continue }
            guard let b = w[kCGWindowBounds as String] as? [String: Any],
                  let x = b["X"] as? Double,
                  let y = b["Y"] as? Double,
                  let bw = b["Width"] as? Double,
                  let bh = b["Height"] as? Double,
                  bw > 320, bh > 220 else { continue }
            let appKitY = primaryMaxY - CGFloat(y) - CGFloat(bh)
            return NSRect(x: CGFloat(x), y: appKitY, width: CGFloat(bw), height: CGFloat(bh))
        }
        return nil
    }

    private func findActiveHostWindowFrame() -> NSRect? {
        if let ownerPid = activeHostOwnerPid, let f = findWindowFrame(forOwnerPid: ownerPid) {
            return f
        }
        return findAntigravityWindowFrame()
    }

    private static let nonInteractiveAgyTokens: Set<String> = [
        "-p", "--print", "--prompt", "--help", "-h",
        "help", "usage", "plugin", "plugins", "mcp", "server",
        "login", "logout", "update", "acp", "changelog", "models",
        "conversations", "install", "mic-serve", "remote-control",
        "agent", "agents",
    ]

    private func findInteractiveAgyPids(ownedBy frontPid: pid_t) -> [pid_t] {
        let allProcs = HajimiOverlayApp.listAllProcs()
        if allProcs.isEmpty { return [] }

        var ppidOf: [pid_t: pid_t] = Dictionary(minimumCapacity: allProcs.count)
        var basenameOf: [pid_t: String] = Dictionary(minimumCapacity: allProcs.count)
        var agyCandidates: [pid_t] = []
        var multiplexerPids: [pid_t] = []

        for kp in allProcs {
            let pid = kp.kp_proc.p_pid
            if pid <= 0 { continue }
            ppidOf[pid] = kp.kp_eproc.e_ppid
            var base = HajimiOverlayApp.cCharArrayString(kp.kp_proc.p_comm).lowercased()
            let tdev = kp.kp_eproc.e_tdev
            let hasRealTty = tdev != 0 && tdev != -1

            if hasRealTty {
                if let argTokens = HajimiOverlayApp.procArgs(for: pid), let cmd0 = argTokens.first, !cmd0.isEmpty {
                    base = URL(fileURLWithPath: cmd0).lastPathComponent.lowercased()
                    if base == "agy" {
                        let isNonInteractive = argTokens.dropFirst().contains { tok in
                            let low = tok.lowercased()
                            return HajimiOverlayApp.nonInteractiveAgyTokens.contains(low)
                                || low.hasPrefix("--print=")
                                || low.hasPrefix("--prompt=")
                        }
                        if !isNonInteractive {
                            agyCandidates.append(pid)
                        }
                    }
                } else if base == "agy" {
                    agyCandidates.append(pid)
                }
                if base == "tmux" || base == "screen" {
                    multiplexerPids.append(pid)
                }
            }
            basenameOf[pid] = base
        }
        if agyCandidates.isEmpty { return [] }

        func hasAncestor(_ pid: pid_t, matching target: (pid_t) -> Bool) -> Bool {
            var cur = pid
            for _ in 0..<32 {
                guard let parent = ppidOf[cur], parent > 0, parent != cur else { break }
                if target(parent) { return true }
                cur = parent
            }
            return false
        }

        var matched: [pid_t] = []
        for apid in agyCandidates {
            if hasAncestor(apid, matching: { $0 == frontPid }) {
                matched.append(apid)
            }
        }
        if matched.isEmpty {
            let frontHasMux = multiplexerPids.contains { hasAncestor($0, matching: { $0 == frontPid }) }
            if frontHasMux {
                for apid in agyCandidates {
                    if hasAncestor(apid, matching: { p in
                        let b = basenameOf[p] ?? ""
                        return b == "tmux" || b == "screen"
                    }) {
                        matched.append(apid)
                    }
                }
            }
        }
        return matched.sorted()
    }

    private func updateCliPidWatchers(_ pids: [pid_t]) {
        let wanted = Set(pids)
        for (oldPid, src) in cliPidWatchers where !wanted.contains(oldPid) {
            src.cancel()
            cliPidWatchers.removeValue(forKey: oldPid)
        }
        for pid in wanted where cliPidWatchers[pid] == nil && pid > 1 {
            let src = DispatchSource.makeProcessSource(identifier: pid, eventMask: .exit, queue: .main)
            src.setEventHandler { [weak self] in
                guard let self = self else { return }
                self.cliPidWatchers[pid]?.cancel()
                self.cliPidWatchers.removeValue(forKey: pid)
                self.syncWithAntigravityWindow(force: true)
            }
            src.resume()
            cliPidWatchers[pid] = src
        }
    }

    private func resolveFrontmostHost() -> (source: String, ownerPid: pid_t, cliPids: [pid_t])? {
        guard let front = NSWorkspace.shared.frontmostApplication else { return nil }
        let name = front.localizedName ?? ""
        if name == "Antigravity" || name == "Google Antigravity" {
            return ("app", front.processIdentifier, [])
        }
        if enableCliHost {
            let pids = findInteractiveAgyPids(ownedBy: front.processIdentifier)
            if !pids.isEmpty {
                return ("cli", front.processIdentifier, pids)
            }
        }
        return nil
    }

    private func findAntigravityWindowFrame() -> NSRect? {
        guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
            return nil
        }
        let primaryMaxY = cachedPrimaryMaxY

        // CGWindowListCopyWindowInfo returns windows in front-to-back Z-order; pick the frontmost main window.
        for w in list {
            let owner = w[kCGWindowOwnerName as String] as? String ?? ""
            let layer = w[kCGWindowLayer as String] as? Int ?? -1
            if layer != 0 { continue }
            if owner != "Antigravity" && owner != "Google Antigravity" { continue }
            guard let b = w[kCGWindowBounds as String] as? [String: Any],
                  let x = b["X"] as? Double,
                  let y = b["Y"] as? Double,
                  let bw = b["Width"] as? Double,
                  let bh = b["Height"] as? Double,
                  bw > 320, bh > 220 else { continue }
            let appKitY = primaryMaxY - CGFloat(y) - CGFloat(bh)
            return NSRect(x: CGFloat(x), y: appKitY, width: CGFloat(bw), height: CGFloat(bh))
        }
        return nil
    }

    private func allScreensUnion() -> NSRect {
        let screens = NSScreen.screens
        guard let first = screens.first else {
            return NSRect(x: 0, y: 0, width: 1440, height: 900)
        }
        return screens.dropFirst().reduce(first.visibleFrame) { $0.union($1.visibleFrame) }
    }

    private func isAntigravityFrontmost() -> Bool {
        let name = NSWorkspace.shared.frontmostApplication?.localizedName ?? ""
        return name == "Antigravity" || name == "Google Antigravity"
    }

    private func rectsDiffer(_ a: NSRect?, _ b: NSRect?) -> Bool {
        guard let r1 = a, let r2 = b else { return a != b }
        return abs(r1.origin.x - r2.origin.x) > 1.0 ||
               abs(r1.origin.y - r2.origin.y) > 1.0 ||
               abs(r1.size.width - r2.size.width) > 1.0 ||
               abs(r1.size.height - r2.size.height) > 1.0
    }

    private func petBodyInsets() -> (left: CGFloat, right: CGFloat, bottom: CGFloat, top: CGFloat) {
        if isCollapsed {
            // 44x44 .pet-orb centered horizontally at x=182, resting just above padding-bottom (390pt)
            return (left: 160, right: 204, bottom: 396, top: 440)
        }
        if let dyn = dynamicVisualInsets {
            return dyn
        }
        // Visible companion body inside 364x980 panel: 192pt .perch + #petActor + .pet-buddy-btn
        return (left: 86, right: 278, bottom: 390, top: 544)
    }

    private func screenForPoint(_ pt: NSPoint) -> NSScreen? {
        let screens = NSScreen.screens
        if screens.isEmpty { return NSScreen.main }
        if let exact = screens.first(where: { $0.frame.contains(pt) }) {
            return exact
        }
        var best: NSScreen = screens[0]
        var bestDist = CGFloat.greatestFiniteMagnitude
        for s in screens {
            let f = s.frame
            let cx = min(max(pt.x, f.minX), f.maxX)
            let cy = min(max(pt.y, f.minY), f.maxY)
            let d = hypot(pt.x - cx, pt.y - cy)
            if d < bestDist {
                bestDist = d
                best = s
            }
        }
        return best
    }

    private func clampWindowOrigin(_ candidate: NSPoint, preferredScreen: NSScreen? = nil) -> NSPoint {
        let ins = petBodyInsets()
        let petCenter = NSPoint(x: candidate.x + 182, y: candidate.y + (ins.bottom + ins.top) * 0.5)
        guard let screen = preferredScreen ?? screenForPoint(petCenter) else {
            return NSPoint(x: round(candidate.x), y: round(candidate.y))
        }
        let sf = screen.frame
        let vf = screen.visibleFrame
        let minX = sf.minX + 4 - ins.left
        let maxX = sf.maxX - 4 - ins.right
        let minY = sf.minY + 4 - ins.bottom
        let maxY = vf.maxY - 2 - ins.top
        let cx = minX <= maxX ? min(max(candidate.x, minX), maxX) : (minX + maxX) * 0.5
        let cy = minY <= maxY ? min(max(candidate.y, minY), maxY) : (minY + maxY) * 0.5
        return NSPoint(x: round(cx), y: round(cy))
    }

    private func syncEdgeLayoutWithWebView(force: Bool = false) {
        guard let w = window else { return }
        let ins = petBodyInsets()
        let petCenter = NSPoint(x: w.frame.minX + 182, y: w.frame.minY + (ins.bottom + ins.top) * 0.5)
        guard let screen = screenForPoint(petCenter) else { return }
        let sf = screen.frame
        let vf = screen.visibleFrame
        let petTop = w.frame.minY + ins.top
        let petBottom = w.frame.minY + ins.bottom
        let cardBelow = (petTop + 405) > vf.maxY
        let bubbleBelow = !isCollapsed && ((petTop + 48) > vf.maxY)
        let tipAbove = !isCollapsed && ((petBottom - sf.minY) < 220)
        var shiftX: CGFloat = 0
        if w.frame.minX + 298 > sf.maxX - 8 {
            shiftX = (sf.maxX - 8) - (w.frame.minX + 298)
        } else if w.frame.minX + 66 < sf.minX + 8 {
            shiftX = (sf.minX + 8) - (w.frame.minX + 66)
        }
        let shiftInt = Int(round(shiftX))
        let sig = "\(cardBelow)|\(bubbleBelow)|\(shiftInt)|\(tipAbove)"
        if force || sig != lastEdgeSig {
            lastEdgeSig = sig
            let cb = cardBelow ? "true" : "false"
            let bb = bubbleBelow ? "true" : "false"
            let ta = tipAbove ? "true" : "false"
            webView.evaluateJavaScript("window.__HAJIMI_SET_EDGE_LAYOUT__ && window.__HAJIMI_SET_EDGE_LAYOUT__(\(cb), \(bb), \(shiftInt), \(ta));", completionHandler: nil)
        }
    }

    private func applyWindowOrigin(_ origin: NSPoint, preferredScreen: NSScreen? = nil) {
        let clamped = clampWindowOrigin(origin, preferredScreen: preferredScreen)
        if abs(clamped.x - window.frame.origin.x) > 0.5 || abs(clamped.y - window.frame.origin.y) > 0.5 {
            window.setFrameOrigin(clamped)
        }
        recomputeCachedHitGeometry()
        syncEdgeLayoutWithWebView()
    }

    private func desiredOrigin(targetFrame: NSRect?, size: NSSize) -> NSPoint {
        let base = targetFrame ?? NSScreen.main?.visibleFrame ?? allScreensUnion()
        let rawX = base.maxX - size.width - CGFloat(anchor.dxFromRight)
        let rawY = base.minY + CGFloat(anchor.dyFromBottom) - petBottomPadDelta
        let prefScreen = screenForPoint(NSPoint(x: rawX + 182, y: rawY + 450))
        return clampWindowOrigin(NSPoint(x: rawX, y: rawY), preferredScreen: prefScreen)
    }

    private func setupWindow() {
        let size = panelSize
        let target = findActiveHostWindowFrame()
        lastAppliedTargetFrame = target
        let origin = desiredOrigin(targetFrame: target, size: size)
        let rect = NSRect(origin: origin, size: size)

        window = NonActivatingPanel(
            contentRect: rect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        window.isFloatingPanel = true
        window.becomesKeyOnlyIfNeeded = true
        window.hidesOnDeactivate = false
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        applyWindowLevelAndBehavior()
        window.ignoresMouseEvents = true
        window.acceptsMouseMovedEvents = true
        window.isMovableByWindowBackground = false

        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(self, name: "hajimi")
        cfg.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")

        webView = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: cfg)
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        webView.autoresizingMask = [.width, .height]

        window.contentView = webView
        webView.loadFileURL(overlayHtml, allowingReadAccessTo: pluginRoot)
        window.orderFrontRegardless()
        recomputeCachedHitGeometry()
        syncEdgeLayoutWithWebView(force: true)
    }

    private func recomputeCachedHitGeometry() {
        guard let w = window else {
            cachedWindowFrame = .zero
            cachedHitBoundsInScreen = .zero
            return
        }
        let wf = w.frame
        cachedWindowFrame = wf
        guard !hitRects.isEmpty else {
            cachedHitBoundsInScreen = .zero
            return
        }
        var minX = CGFloat.greatestFiniteMagnitude
        var minY = CGFloat.greatestFiniteMagnitude
        var maxX = -CGFloat.greatestFiniteMagnitude
        var maxY = -CGFloat.greatestFiniteMagnitude
        for r in hitRects {
            let sx0 = wf.origin.x + r.x
            let sx1 = sx0 + r.w
            let sy1 = wf.origin.y + (wf.height - r.y)
            let sy0 = sy1 - r.h
            if sx0 < minX { minX = sx0 }
            if sx1 > maxX { maxX = sx1 }
            if sy0 < minY { minY = sy0 }
            if sy1 > maxY { maxY = sy1 }
        }
        if minX <= maxX && minY <= maxY {
            let pad: CGFloat = 18
            cachedHitBoundsInScreen = NSRect(
                x: minX - pad,
                y: minY - pad,
                width: (maxX - minX) + pad * 2,
                height: (maxY - minY) + pad * 2
            )
        } else {
            cachedHitBoundsInScreen = .zero
        }
    }

    // Native reliable drag state machine (mouse drag + macOS three-finger drag directly on pet)
    private func hitRectKind(_ mouseScreen: NSPoint) -> String? {
        let wf = cachedWindowFrame.width > 0 ? cachedWindowFrame : window.frame
        guard wf.contains(mouseScreen) else { return nil }
        let localX = mouseScreen.x - wf.origin.x
        let localY = wf.height - (mouseScreen.y - wf.origin.y)
        // Strict z-priority matching CSS stacking order (card > buddy > perch[z6] > actor[z3] > orb > clone).
        // Two-pass test (exact bounds first, then +6pt forgiving halo) ensures no element's halo steals an exact hit.
        let priority = ["card", "buddy", "perch", "actor", "orb", "clone"]
        for pad in [CGFloat(0), CGFloat(6)] {
            for wanted in priority {
                for r in hitRects where r.kind == wanted {
                    if localX >= r.x - pad && localX <= r.x + r.w + pad &&
                       localY >= r.y - pad && localY <= r.y + r.h + pad {
                        return r.kind
                    }
                }
            }
        }
        return nil
    }

    private func isDraggableKind(_ kind: String) -> Bool {
        return kind == "actor" || kind == "perch" || kind == "orb" || kind == "clone"
    }

    private func isPointInHitRects(_ mouseScreen: NSPoint) -> Bool {
        return hitRectKind(mouseScreen) != nil
    }

    private func beginDrag(at mouseScreen: NSPoint) {
        setCacheHoverZone("")
        mouseDownActive = true
        isDragging = false
        mouseDownScreen = mouseScreen
        mouseDownOrigin = window.frame.origin
    }

    private func moveDrag(to mouseScreen: NSPoint) -> Bool {
        guard mouseDownActive else { return false }
        let dx = mouseScreen.x - mouseDownScreen.x
        let dy = mouseScreen.y - mouseDownScreen.y
        if !isDragging && hypot(dx, dy) > 5.0 {
            isDragging = true
            webView.evaluateJavaScript("window.__HAJIMI_SET_DRAGGING__ && window.__HAJIMI_SET_DRAGGING__(true);", completionHandler: nil)
        }
        if isDragging {
            let raw = NSPoint(x: mouseDownOrigin.x + dx, y: mouseDownOrigin.y + dy)
            let dragScreen = NSScreen.screens.first(where: { $0.frame.contains(mouseScreen) })
            applyWindowOrigin(raw, preferredScreen: dragScreen)
            return true
        }
        return false
    }

    private func endDrag() -> Bool {
        let wasDragging = isDragging
        mouseDownActive = false
        isDragging = false
        if wasDragging {
            webView.evaluateJavaScript("window.__HAJIMI_SET_DRAGGING__ && window.__HAJIMI_SET_DRAGGING__(false);", completionHandler: nil)
            updateRelativeAnchorFromWindow()
        }
        updateMousePassthrough(at: NSEvent.mouseLocation)
        return wasDragging
    }

    private func setCacheHoverZone(_ zone: String) {
        guard hoveredCacheZone != zone else { return }
        hoveredCacheZone = zone
        webView.evaluateJavaScript("window.__HAJIMI_SET_CACHE_HOVER__ && window.__HAJIMI_SET_CACHE_HOVER__('\(zone)');", completionHandler: nil)
    }

    private func updateCacheHover(at mouseScreen: NSPoint) {
        guard window.isVisible, !userHidden, !isDragging, !mouseDownActive, !isCollapsed else {
            setCacheHoverZone("")
            return
        }
        let wf = cachedWindowFrame.width > 0 ? cachedWindowFrame : window.frame
        guard wf.contains(mouseScreen) else {
            setCacheHoverZone("")
            return
        }
        let localX = mouseScreen.x - wf.origin.x
        let localY = wf.height - (mouseScreen.y - wf.origin.y)
        let wantedKind = isCardOpen ? "card" : "perch"
        for r in cacheHoverRects where r.kind == wantedKind {
            if localX >= r.x && localX <= r.x + r.w &&
               localY >= r.y && localY <= r.y + r.h {
                setCacheHoverZone(wantedKind)
                return
            }
        }
        setCacheHoverZone("")
    }

    private func updateMousePassthrough(at mouseScreen: NSPoint) {
        guard window.isVisible, !isDragging, !mouseDownActive else {
            setCacheHoverZone("")
            return
        }
        let wf = cachedWindowFrame.width > 0 ? cachedWindowFrame : window.frame
        if !wf.contains(mouseScreen) {
            if !window.ignoresMouseEvents {
                window.ignoresMouseEvents = true
            }
            setCacheHoverZone("")
            return
        }
        let shouldIgnore = (cachedHitBoundsInScreen.width > 0 && !cachedHitBoundsInScreen.contains(mouseScreen))
            ? true
            : !isPointInHitRects(mouseScreen)
        if window.ignoresMouseEvents != shouldIgnore {
            window.ignoresMouseEvents = shouldIgnore
        }
        updateCacheHover(at: mouseScreen)
    }

    private func handleClickRelease(hadMouseDown: Bool, downKind: String?, clickCount: Int) {
        if hadMouseDown && downKind == "orb" && clickCount == 1 {
            self.toggleCollapse()
        } else if hadMouseDown && downKind == "perch" && clickCount == 1 {
            self.pendingSingleClick?.cancel()
            let work = DispatchWorkItem { [weak self] in
                self?.webView.evaluateJavaScript("window.__HAJIMI_TOGGLE_CARD__ && window.__HAJIMI_TOGGLE_CARD__();", completionHandler: nil)
            }
            self.pendingSingleClick = work
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.22, execute: work)
        }
    }

    private func setupMouseMonitor() {
        localMouseMonitor = NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDown, .leftMouseDragged, .leftMouseUp, .rightMouseDown]) { [weak self] event in
            guard let self = self, event.window === self.window else { return event }
            let loc = NSEvent.mouseLocation
            switch event.type {
            case .mouseMoved:
                if self.mouseDownActive && (NSEvent.pressedMouseButtons & 1) == 0 {
                    _ = self.endDrag()
                }
                self.updateMousePassthrough(at: loc)
                return event
            case .rightMouseDown:
                // Allow right-click on 4-point star (and other hit rects) to open radial wheel in WKWebView
                return event
            case .leftMouseDown:
                guard let kind = self.hitRectKind(loc) else { return event }
                self.lastMouseDownKind = kind
                if kind == "card" || kind == "buddy" {
                    // Quota detail card, quick wheel, and 4-point star hub handle their own clicks
                    return event
                }
                // Double-clicking perch collapses; dragging anywhere on pet / perch / orb / clone moves it directly
                if kind == "perch" && event.clickCount == 2 {
                    self.pendingSingleClick?.cancel()
                    self.pendingSingleClick = nil
                    self.mouseDownActive = false
                    self.isDragging = false
                    self.toggleCollapse()
                    return nil
                }
                if self.isDraggableKind(kind) {
                    self.beginDrag(at: loc)
                }
                return event
            case .leftMouseDragged:
                if self.moveDrag(to: loc) {
                    self.pendingSingleClick?.cancel()
                    self.pendingSingleClick = nil
                    return nil
                }
                return event
            case .leftMouseUp:
                let hadMouseDown = self.mouseDownActive
                let downKind = self.lastMouseDownKind
                if self.endDrag() {
                    return nil
                }
                self.handleClickRelease(hadMouseDown: hadMouseDown, downKind: downKind, clickCount: event.clickCount)
                return event
            default:
                return event
            }
        }
        globalMouseMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged, .leftMouseDown, .leftMouseUp]) { [weak self] event in
            guard let self = self else { return }
            let loc = NSEvent.mouseLocation
            switch event.type {
            case .leftMouseDragged:
                if self.mouseDownActive {
                    if self.moveDrag(to: loc) {
                        self.pendingSingleClick?.cancel()
                        self.pendingSingleClick = nil
                    }
                    return
                }
                if self.window.ignoresMouseEvents && !self.cachedHitBoundsInScreen.contains(loc) {
                    return
                }
                self.updateMousePassthrough(at: loc)
            case .leftMouseUp:
                if self.mouseDownActive {
                    let downKind = self.lastMouseDownKind
                    if !self.endDrag() {
                        self.handleClickRelease(hadMouseDown: true, downKind: downKind, clickCount: event.clickCount)
                    }
                    return
                }
                self.updateMousePassthrough(at: loc)
                if self.window.isVisible && !self.isDragging {
                    if !self.alwaysOnTop {
                        self.syncWithAntigravityWindow(force: false)
                    }
                    self.mouseUpSyncWork?.cancel()
                    let syncWork = DispatchWorkItem { [weak self] in
                        guard let self = self, self.window.isVisible, !self.isDragging else { return }
                        self.syncWithAntigravityWindow(force: false)
                    }
                    self.mouseUpSyncWork = syncWork
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.08, execute: syncWork)

                    // Clicking a conversation in Antigravity overwrites annotations/<cid>.pbtxt in-place
                    // (which APFS directory kqueue ignores); probe at +100ms and +420ms so switches reflect immediately.
                    let isHostFront = self.alwaysOnTop ? (self.resolveFrontmostHost() != nil) : (self.activeHostOwnerPid != nil)
                    if !self.userHidden && !self.isPointInHitRects(loc) && isHostFront {
                        self.hostClickRefreshWork1?.cancel()
                        self.hostClickRefreshWork2?.cancel()
                        let w1 = DispatchWorkItem { [weak self] in
                            guard let self = self, self.window.isVisible, !self.userHidden, !self.isDragging else { return }
                            self.fetchTelemetry(forceRefresh: false)
                        }
                        let w2 = DispatchWorkItem { [weak self] in
                            guard let self = self, self.window.isVisible, !self.userHidden, !self.isDragging else { return }
                            self.fetchTelemetry(forceRefresh: false)
                        }
                        self.hostClickRefreshWork1 = w1
                        self.hostClickRefreshWork2 = w2
                        DispatchQueue.main.asyncAfter(deadline: .now() + 0.10, execute: w1)
                        DispatchQueue.main.asyncAfter(deadline: .now() + 0.42, execute: w2)
                    }
                }
            case .leftMouseDown:
                if self.window.isVisible && !self.isPointInHitRects(loc) {
                    if self.isCardOpen || !self.hoveredCacheZone.isEmpty {
                        self.isCardOpen = false
                        self.setCacheHoverZone("")
                        self.webView.evaluateJavaScript("window.__HAJIMI_CLOSE_OVERLAYS__ && window.__HAJIMI_CLOSE_OVERLAYS__();", completionHandler: nil)
                    }
                } else if self.window.isVisible && self.window.ignoresMouseEvents,
                          let kind = self.hitRectKind(loc) {
                    // Immediate grab/click support if pointer was stationary or moved quickly before ignoresMouseEvents flipped
                    self.window.ignoresMouseEvents = false
                    self.lastMouseDownKind = kind
                    if kind == "perch" && event.clickCount == 2 {
                        self.pendingSingleClick?.cancel()
                        self.pendingSingleClick = nil
                        self.mouseDownActive = false
                        self.isDragging = false
                        self.toggleCollapse()
                    } else if self.isDraggableKind(kind) {
                        self.beginDrag(at: loc)
                    }
                }
                self.updateMousePassthrough(at: loc)
            case .mouseMoved:
                if self.mouseDownActive {
                    if (NSEvent.pressedMouseButtons & 1) == 0 {
                        _ = self.endDrag()
                    }
                    return
                }
                guard !self.userHidden, self.window.isVisible else {
                    self.setCacheHoverZone("")
                    return
                }
                if self.window.ignoresMouseEvents && !self.cachedHitBoundsInScreen.contains(loc) {
                    self.setCacheHoverZone("")
                    return
                }
                if self.window.ignoresMouseEvents {
                    let now = CFAbsoluteTimeGetCurrent()
                    if (now - self.lastGlobalMoveCheckAt) < 0.020 &&
                       hypot(loc.x - self.lastGlobalMovePt.x, loc.y - self.lastGlobalMovePt.y) < 3.0 {
                        return
                    }
                    self.lastGlobalMoveCheckAt = now
                    self.lastGlobalMovePt = loc
                }
                self.updateMousePassthrough(at: loc)
            default:
                break
            }
        }
    }

    static func makeStatusBarIcon() -> NSImage {
        let iconSize = NSSize(width: 18, height: 18)
        let img = NSImage(size: iconSize, flipped: true) { rect in
            guard let cg = NSGraphicsContext.current?.cgContext else { return false }
            cg.saveGState()
            defer { cg.restoreGState() }

            // Optically center the 24x24 Variant A artwork inside 18x18pt with crisp margins
            let s: CGFloat = 18.0 / 22.0
            cg.translateBy(x: rect.midX - 12.0 * s, y: rect.midY - 11.55 * s)
            cg.scaleBy(x: s, y: s)

            // Isolate .clear cutouts so they never punch through the menu bar backing store
            cg.beginTransparencyLayer(auxiliaryInfo: nil)
            defer { cg.endTransparencyLayer() }

            // Pass 1: Solid chibi catgirl silhouette
            cg.setBlendMode(.normal)
            cg.setFillColor(NSColor.black.cgColor)

            let ahoge = CGMutablePath()
            ahoge.move(to: CGPoint(x: 10.9, y: 5.9))
            ahoge.addCurve(to: CGPoint(x: 14.3, y: 1.9), control1: CGPoint(x: 10.3, y: 3.2), control2: CGPoint(x: 11.7, y: 1.3))
            ahoge.addCurve(to: CGPoint(x: 14.0, y: 2.6), control1: CGPoint(x: 14.8, y: 2.0), control2: CGPoint(x: 14.6, y: 2.7))
            ahoge.addCurve(to: CGPoint(x: 12.6, y: 5.8), control1: CGPoint(x: 12.7, y: 2.5), control2: CGPoint(x: 12.1, y: 3.7))
            ahoge.closeSubpath()
            cg.addPath(ahoge)
            cg.fillPath()

            let leftEar = CGMutablePath()
            leftEar.move(to: CGPoint(x: 5.4, y: 9.6))
            leftEar.addLine(to: CGPoint(x: 4.3, y: 3.1))
            leftEar.addQuadCurve(to: CGPoint(x: 5.2, y: 2.7), control: CGPoint(x: 4.3, y: 2.3))
            leftEar.addLine(to: CGPoint(x: 10.1, y: 5.6))
            leftEar.closeSubpath()
            cg.addPath(leftEar)
            cg.fillPath()

            let rightEar = CGMutablePath()
            rightEar.move(to: CGPoint(x: 18.6, y: 9.6))
            rightEar.addLine(to: CGPoint(x: 19.7, y: 3.1))
            rightEar.addQuadCurve(to: CGPoint(x: 18.8, y: 2.7), control: CGPoint(x: 19.7, y: 2.3))
            rightEar.addLine(to: CGPoint(x: 13.9, y: 5.6))
            rightEar.closeSubpath()
            cg.addPath(rightEar)
            cg.fillPath()

            cg.fillEllipse(in: CGRect(x: 4.6 - 2.1, y: 10.6 - 2.1, width: 4.2, height: 4.2))
            cg.fillEllipse(in: CGRect(x: 19.4 - 2.1, y: 10.6 - 2.1, width: 4.2, height: 4.2))

            let head = CGMutablePath()
            head.move(to: CGPoint(x: 5.2, y: 10.4))
            head.addCurve(to: CGPoint(x: 12.0, y: 4.8), control1: CGPoint(x: 5.4, y: 6.6), control2: CGPoint(x: 8.2, y: 4.8))
            head.addCurve(to: CGPoint(x: 18.8, y: 10.4), control1: CGPoint(x: 15.8, y: 4.8), control2: CGPoint(x: 18.6, y: 6.6))
            head.addCurve(to: CGPoint(x: 19.9, y: 17.0), control1: CGPoint(x: 19.2, y: 12.4), control2: CGPoint(x: 20.1, y: 14.5))
            head.addCurve(to: CGPoint(x: 17.5, y: 19.8), control1: CGPoint(x: 19.8, y: 18.7), control2: CGPoint(x: 18.8, y: 20.0))
            head.addCurve(to: CGPoint(x: 16.7, y: 18.9), control1: CGPoint(x: 17.1, y: 19.7), control2: CGPoint(x: 16.9, y: 19.3))
            head.addCurve(to: CGPoint(x: 12.0, y: 21.3), control1: CGPoint(x: 15.5, y: 20.4), control2: CGPoint(x: 13.9, y: 21.3))
            head.addCurve(to: CGPoint(x: 7.3, y: 18.9), control1: CGPoint(x: 10.1, y: 21.3), control2: CGPoint(x: 8.5, y: 20.4))
            head.addCurve(to: CGPoint(x: 6.5, y: 19.8), control1: CGPoint(x: 7.1, y: 19.3), control2: CGPoint(x: 6.9, y: 19.7))
            head.addCurve(to: CGPoint(x: 4.1, y: 17.0), control1: CGPoint(x: 5.2, y: 20.0), control2: CGPoint(x: 4.2, y: 18.7))
            head.addCurve(to: CGPoint(x: 5.2, y: 10.4), control1: CGPoint(x: 3.9, y: 14.5), control2: CGPoint(x: 4.8, y: 12.4))
            head.closeSubpath()
            cg.addPath(head)
            cg.fillPath()

            // Pass 2: Inner ears, chibi face with M-bangs, and 4-point Gemini star hairpin cutouts
            cg.setBlendMode(.clear)

            let leftInnerEar = CGMutablePath()
            leftInnerEar.move(to: CGPoint(x: 6.1, y: 8.1))
            leftInnerEar.addLine(to: CGPoint(x: 5.6, y: 4.4))
            leftInnerEar.addQuadCurve(to: CGPoint(x: 6.0, y: 4.2), control: CGPoint(x: 5.6, y: 4.0))
            leftInnerEar.addLine(to: CGPoint(x: 8.5, y: 5.9))
            leftInnerEar.addQuadCurve(to: CGPoint(x: 6.1, y: 8.1), control: CGPoint(x: 7.1, y: 6.8))
            leftInnerEar.closeSubpath()
            cg.addPath(leftInnerEar)
            cg.fillPath()

            let rightInnerEar = CGMutablePath()
            rightInnerEar.move(to: CGPoint(x: 17.8, y: 7.1))
            rightInnerEar.addLine(to: CGPoint(x: 18.4, y: 4.3))
            rightInnerEar.addQuadCurve(to: CGPoint(x: 18.0, y: 4.2), control: CGPoint(x: 18.4, y: 4.0))
            rightInnerEar.addLine(to: CGPoint(x: 15.8, y: 5.6))
            rightInnerEar.addQuadCurve(to: CGPoint(x: 17.8, y: 7.1), control: CGPoint(x: 16.9, y: 6.2))
            rightInnerEar.closeSubpath()
            cg.addPath(rightInnerEar)
            cg.fillPath()

            let face = CGMutablePath()
            face.move(to: CGPoint(x: 6.7, y: 14.1))
            face.addCurve(to: CGPoint(x: 7.3, y: 11.4), control1: CGPoint(x: 6.7, y: 12.9), control2: CGPoint(x: 6.9, y: 12.0))
            face.addCurve(to: CGPoint(x: 9.0, y: 12.4), control1: CGPoint(x: 8.0, y: 12.2), control2: CGPoint(x: 8.6, y: 12.6))
            face.addCurve(to: CGPoint(x: 10.2, y: 9.9), control1: CGPoint(x: 9.3, y: 11.3), control2: CGPoint(x: 9.7, y: 10.4))
            face.addCurve(to: CGPoint(x: 12.0, y: 12.9), control1: CGPoint(x: 10.8, y: 11.6), control2: CGPoint(x: 11.4, y: 12.6))
            face.addCurve(to: CGPoint(x: 13.5, y: 10.2), control1: CGPoint(x: 12.6, y: 12.6), control2: CGPoint(x: 13.1, y: 11.5))
            face.addCurve(to: CGPoint(x: 14.9, y: 12.5), control1: CGPoint(x: 13.9, y: 11.2), control2: CGPoint(x: 14.3, y: 12.1))
            face.addCurve(to: CGPoint(x: 16.8, y: 11.2), control1: CGPoint(x: 15.6, y: 12.1), control2: CGPoint(x: 16.3, y: 11.6))
            face.addCurve(to: CGPoint(x: 17.3, y: 14.1), control1: CGPoint(x: 17.1, y: 11.9), control2: CGPoint(x: 17.3, y: 12.9))
            face.addCurve(to: CGPoint(x: 12.0, y: 19.6), control1: CGPoint(x: 17.3, y: 17.5), control2: CGPoint(x: 15.0, y: 19.6))
            face.addCurve(to: CGPoint(x: 6.7, y: 14.1), control1: CGPoint(x: 9.0, y: 19.6), control2: CGPoint(x: 6.7, y: 17.5))
            face.closeSubpath()
            cg.addPath(face)
            cg.fillPath()

            let star = CGMutablePath()
            star.move(to: CGPoint(x: 16.4, y: 6.7))
            star.addQuadCurve(to: CGPoint(x: 18.95, y: 9.25), control: CGPoint(x: 16.9, y: 8.75))
            star.addQuadCurve(to: CGPoint(x: 16.4, y: 11.8), control: CGPoint(x: 16.9, y: 9.75))
            star.addQuadCurve(to: CGPoint(x: 13.85, y: 9.25), control: CGPoint(x: 15.9, y: 9.75))
            star.addQuadCurve(to: CGPoint(x: 16.4, y: 6.7), control: CGPoint(x: 15.9, y: 8.75))
            star.closeSubpath()
            cg.addPath(star)
            cg.fillPath()

            // Pass 3: Expressive eyes & sweet smile
            cg.setBlendMode(.normal)
            cg.setFillColor(NSColor.black.cgColor)
            cg.setStrokeColor(NSColor.black.cgColor)

            cg.fillEllipse(in: CGRect(x: 9.4 - 1.2, y: 14.9 - 1.58, width: 2.4, height: 3.16))
            cg.fillEllipse(in: CGRect(x: 14.6 - 1.2, y: 14.9 - 1.58, width: 2.4, height: 3.16))

            let smile = CGMutablePath()
            smile.move(to: CGPoint(x: 10.8, y: 17.3))
            smile.addQuadCurve(to: CGPoint(x: 13.2, y: 17.3), control: CGPoint(x: 12.0, y: 18.2))
            cg.addPath(smile)
            cg.setLineWidth(0.98)
            cg.setLineCap(.round)
            cg.strokePath()

            // Pass 4: Crisp eye highlight cutouts
            cg.setBlendMode(.clear)
            cg.fillEllipse(in: CGRect(x: 9.8 - 0.45, y: 14.3 - 0.45, width: 0.9, height: 0.9))
            cg.fillEllipse(in: CGRect(x: 15.0 - 0.45, y: 14.3 - 0.45, width: 0.9, height: 0.9))

            return true
        }
        img.isTemplate = true
        return img
    }

    private func setupStatusBar() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let btn = statusItem?.button {
            let icon = HajimiOverlayApp.makeStatusBarIcon()
            icon.accessibilityDescription = "Hajimi Starlight"
            btn.title = ""
            btn.image = icon
            btn.imagePosition = .imageOnly
            btn.toolTip = alwaysOnTop
                ? tr("Hajimi Starlight · Always on top", "哈基米星夜 · 全局置顶中")
                : tr("Hajimi Starlight · Smart companion", "哈基米星夜 · 智能跟随伴侣")
        }
        rebuildStatusBarMenu()
    }

    private func rebuildStatusBarMenu() {
        let menu = NSMenu()
        outfitMenuItems.removeAll()

        let toggleItem = NSMenuItem(title: tr("Show / Hide Hajimi", "显示 / 隐藏哈基米"), action: #selector(toggleVisible), keyEquivalent: "h")
        toggleItem.target = self
        menu.addItem(toggleItem)

        let collapseItem = NSMenuItem(title: tr("Collapse / Expand Star Orb", "收起 / 展开为星光图标"), action: #selector(toggleCollapse), keyEquivalent: "c")
        collapseItem.target = self
        menu.addItem(collapseItem)

        let bubbleItem = NSMenuItem(title: tr("Show Overhead Status Bubble", "显示头顶状态提示气泡"), action: #selector(toggleBubbleVisible), keyEquivalent: "")
        bubbleItem.target = self
        bubbleItem.state = showBubble ? .on : .off
        showBubbleItem = bubbleItem
        menu.addItem(bubbleItem)

        let themeItem = NSMenuItem(title: themeMenuTitle(), action: #selector(cycleThemeMode), keyEquivalent: "")
        themeItem.target = self
        themeMenuItem = themeItem
        menu.addItem(themeItem)

        let langItem = NSMenuItem(
            title: currentLang == "zh" ? "语言：中文（点击切换为 English）" : "Language: English (Switch to 中文)",
            action: #selector(toggleLanguage),
            keyEquivalent: ""
        )
        langItem.target = self
        langMenuItem = langItem
        menu.addItem(langItem)

        let outfitRoot = NSMenuItem(title: tr("Wardrobe (Commander / Festivals)", "星夜衣橱（统帅/节日）"), action: nil, keyEquivalent: "")
        let outfitSub = NSMenu()
        let outfitDefs: [(String, String, String)] = [
            ("auto", "Auto (Commander & Festivals)", "自动跟随（统帅/节日智能换装）"),
            ("normal", "✦ Daily Starlight", "✦ 日常常服"),
            ("commander", "🎖️ Star Commander", "🎖️ 星夜统帅装（指挥官）"),
            ("christmas", "🎄 Starlight Christmas", "🎄 圣诞星夜装"),
            ("spring", "🧧 Spring Koi Festival", "🧧 新春锦鲤装"),
            ("midautumn", "🌕 Moonlight Osmanthus", "🌕 月华桂影装"),
            ("halloween", "🎃 Starlight Witch", "🎃 星夜魔女装"),
        ]
        for (fid, enT, zhT) in outfitDefs {
            let item = NSMenuItem(title: tr(enT, zhT), action: #selector(selectOutfitMode(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = fid
            item.state = (fid == currentOutfitMode) ? .on : .off
            outfitSub.addItem(item)
            outfitMenuItems[fid] = item
        }
        outfitRoot.submenu = outfitSub
        menu.addItem(outfitRoot)

        menu.addItem(NSMenuItem.separator())

        let cornerPreset = NSMenuItem(title: tr("Dock: Bottom-Right Safe Corner", "停靠：右下角净空位（防挡队列）"), action: #selector(dockCornerSafe), keyEquivalent: "")
        cornerPreset.target = self
        menu.addItem(cornerPreset)

        let composerPreset = NSMenuItem(title: tr("Dock: Above Composer Edge", "停靠：输入框右上沿偏右"), action: #selector(dockComposerEdge), keyEquivalent: "")
        composerPreset.target = self
        menu.addItem(composerPreset)

        let activeItem = NSMenuItem(title: tr("📌 Always on Top (Outside Antigravity / CLI)", "📌 全局置顶（离开 Antigravity / CLI 仍显示）"), action: #selector(toggleAlwaysOnTop), keyEquivalent: "t")
        activeItem.target = self
        activeItem.state = alwaysOnTop ? .on : .off
        activeOnlyItem = activeItem
        menu.addItem(activeItem)

        menu.addItem(NSMenuItem.separator())

        let refreshItem = NSMenuItem(title: tr("Refresh Quotas Now", "立即刷新配额"), action: #selector(refreshNow), keyEquivalent: "r")
        refreshItem.target = self
        menu.addItem(refreshItem)

        let quitItem = NSMenuItem(title: tr("Quit Floating Companion", "退出悬浮挂件"), action: #selector(quitApp), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)
        statusItem?.menu = menu
    }

    private func persistLang(_ lang: String) {
        let clean = (lang == "zh") ? "zh" : "en"
        dispatchTelemetryPayload(withHostContext(["cmd": "set_lang", "value": clean]))
    }

    @objc private func toggleLanguage() {
        currentLang = (currentLang == "zh") ? "en" : "zh"
        rebuildStatusBarMenu()
        applyWindowLevelAndBehavior()
        webView.evaluateJavaScript("window.__HAJIMI_SET_LANG__ && window.__HAJIMI_SET_LANG__('\(currentLang)');", completionHandler: nil)
        persistLang(currentLang)
    }

    private func setWebViewPaused(_ paused: Bool) {
        let jsVal = paused ? "true" : "false"
        webView.evaluateJavaScript("window.__HAJIMI_SET_PAUSED__ && window.__HAJIMI_SET_PAUSED__(\(jsVal));", completionHandler: nil)
    }

    @objc private func toggleVisible() {
        userHidden.toggle()
        if userHidden {
            cancelUnifiedTelemetryDebounce()
            setWebViewPaused(true)
            window.orderOut(nil)
        } else {
            syncWithAntigravityWindow(force: true)
            window.orderFrontRegardless()
            setWebViewPaused(false)
            fetchTelemetry(forceRefresh: false)
        }
    }

    @objc private func toggleCollapse() {
        webView.evaluateJavaScript("window.__HAJIMI_TOGGLE_COLLAPSE__ && window.__HAJIMI_TOGGLE_COLLAPSE__();", completionHandler: nil)
    }

    private func currentThemeMode() -> String {
        let raw = anchor.themeMode ?? "auto"
        return (raw == "dark" || raw == "light") ? raw : "auto"
    }

    private func themeMenuTitle() -> String {
        switch currentThemeMode() {
        case "dark": return tr("Appearance: Force Dark (Click to cycle)", "外观：强制深色星夜（点击切换）")
        case "light": return tr("Appearance: Force Light (Click to cycle)", "外观：强制浅色晨雾（点击切换）")
        default:
            let cur = detectedAntigravityTheme == "light" ? tr("Light", "浅色") : tr("Dark", "深色")
            return tr("Appearance: Follow Antigravity (\(cur))", "外观：跟随 Antigravity 主题（当前：\(cur)）")
        }
    }

    private func pushThemeModeToWebView() {
        let mode = currentThemeMode()
        webView.evaluateJavaScript("window.__HAJIMI_SET_THEME__ && window.__HAJIMI_SET_THEME__('\(mode)');", completionHandler: nil)
    }

    @objc private func cycleThemeMode() {
        let cur = currentThemeMode()
        let next = cur == "auto" ? "dark" : (cur == "dark" ? "light" : "auto")
        anchor.themeMode = next
        themeMenuItem?.title = themeMenuTitle()
        saveAnchor()
        pushThemeModeToWebView()
    }

    private func syncOutfitMenuState(_ mode: String) {
        currentOutfitMode = mode
        for (k, item) in outfitMenuItems {
            item.state = (k == mode) ? .on : .off
        }
    }

    @objc private func selectOutfitMode(_ sender: NSMenuItem) {
        guard let fid = sender.representedObject as? String else { return }
        syncOutfitMenuState(fid)
        persistOutfitMode(fid)
    }

    @objc private func toggleBubbleVisible() {
        showBubble.toggle()
        showBubbleItem?.state = showBubble ? .on : .off
        let jsVal = showBubble ? "true" : "false"
        webView.evaluateJavaScript("window.__HAJIMI_SET_BUBBLE__ && window.__HAJIMI_SET_BUBBLE__(\(jsVal));", completionHandler: nil)
        persistShowBubble(showBubble)
    }

    private func applyDockPreset(dxFromRight: Double, dyFromBottom: Double) {
        anchor.dxFromRight = dxFromRight
        anchor.dyFromBottom = dyFromBottom
        let target = findActiveHostWindowFrame()
        lastAppliedTargetFrame = target
        let nextOrigin = desiredOrigin(targetFrame: target, size: window.frame.size)
        if alwaysOnTop {
            anchor.pinnedScreenX = Double(nextOrigin.x)
            anchor.pinnedScreenY = Double(nextOrigin.y)
        } else {
            anchor.pinnedScreenX = nil
            anchor.pinnedScreenY = nil
        }
        saveAnchor()
        if !userHidden {
            applyWindowOrigin(nextOrigin)
            syncWithAntigravityWindow(force: true)
        }
    }

    @objc private func dockCornerSafe() {
        let curCenter = NSPoint(x: window.frame.minX + 182, y: window.frame.minY + 450)
        let screen = screenForPoint(curCenter) ?? NSScreen.main ?? NSScreen.screens.first
        let vf = screen?.visibleFrame ?? allScreensUnion()
        let ins = petBodyInsets()
        let nextOrigin = clampWindowOrigin(
            NSPoint(x: vf.maxX - 10 - ins.right, y: vf.minY + 10 - ins.bottom),
            preferredScreen: screen
        )
        let target = findActiveHostWindowFrame()
        lastAppliedTargetFrame = target
        let base = target ?? vf
        anchor.dxFromRight = Double(base.maxX - (nextOrigin.x + window.frame.size.width))
        anchor.dyFromBottom = Double((nextOrigin.y + petBottomPadDelta) - base.minY)
        if alwaysOnTop {
            anchor.pinnedScreenX = Double(nextOrigin.x)
            anchor.pinnedScreenY = Double(nextOrigin.y)
        } else {
            anchor.pinnedScreenX = nil
            anchor.pinnedScreenY = nil
        }
        saveAnchor()
        if !userHidden {
            applyWindowOrigin(nextOrigin, preferredScreen: screen)
            syncWithAntigravityWindow(force: true)
        }
    }

    @objc private func dockComposerEdge() {
        applyDockPreset(dxFromRight: 78, dyFromBottom: 118)
    }

    @objc private func toggleAlwaysOnTop() {
        setAlwaysOnTop(!alwaysOnTop, persistProfile: true)
    }

    @objc private func refreshNow() {
        fetchTelemetry(forceRefresh: true)
    }

    @objc private func quitApp() {
        saveAnchor()
        NSApp.terminate(nil)
    }

    private func scheduleCoalescedWindowSync() {
        syncCoalesceWork?.cancel()
        let work = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            self.syncCoalesceWork = nil
            self.syncWithAntigravityWindow(force: false)
        }
        syncCoalesceWork = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.016, execute: work)
    }

    private func setupWorkspaceObserver() {
        let wsCenter = NSWorkspace.shared.notificationCenter
        let wsNames: [NSNotification.Name] = [
            NSWorkspace.didActivateApplicationNotification,
            NSWorkspace.didDeactivateApplicationNotification,
            NSWorkspace.didHideApplicationNotification,
            NSWorkspace.didUnhideApplicationNotification,
            NSWorkspace.activeSpaceDidChangeNotification,
        ]
        for name in wsNames {
            let obs = wsCenter.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                self?.scheduleCoalescedWindowSync()
            }
            workspaceObservers.append(obs)
        }
        let screenObs = NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            guard let self = self else { return }
            self.refreshScreenMetricsCache()
            self.syncWithAntigravityWindow(force: true)
        }
        appObservers.append(screenObs)
        let themeObs = DistributedNotificationCenter.default().addObserver(
            forName: NSNotification.Name("AppleInterfaceThemeChangedNotification"),
            object: nil,
            queue: .main
        ) { [weak self] _ in
            guard let self = self, !self.userHidden else { return }
            self.fetchTelemetry(forceRefresh: false)
        }
        distributedObservers.append(themeObs)
    }

    private func syncWithAntigravityWindow(force: Bool) {
        if force {
            syncCoalesceWork?.cancel()
            syncCoalesceWork = nil
        }
        if isDragging || mouseDownActive || userHidden { return }
        ensureDirectoryWatchersAttached()
        let host = resolveFrontmostHost()
        if let h = host {
            lastKnownHostSource = h.source
        }
        let nextSource = host?.source ?? (enableCliHost ? "auto" : "app")
        let nextOwner = host?.ownerPid
        let nextPids = host?.cliPids ?? []
        let hostChanged = (nextSource != activeHostSource) || (nextPids != activeCliPids)
        activeHostSource = nextSource
        activeHostOwnerPid = nextOwner
        activeCliPids = nextPids
        if enableCliHost {
            updateCliPidWatchers(nextPids)
        }

        // Fast short-circuit BEFORE expensive WindowServer CGWindowListCopyWindowInfo IPC when no host is frontmost
        if !alwaysOnTop && anchor.followActiveOnly && !runDragTest && !runTopmostTest && host == nil {
            if window.isVisible {
                cancelUnifiedTelemetryDebounce()
                setWebViewPaused(true)
                window.orderOut(nil)
            }
            return
        }

        let target: NSRect?
        if let h = host {
            target = findWindowFrame(forOwnerPid: h.ownerPid) ?? (h.source == "app" ? findAntigravityWindowFrame() : nil)
        } else {
            target = findAntigravityWindowFrame()
        }
        let targetChanged = rectsDiffer(target, lastAppliedTargetFrame)
        var becameVisible = false

        if alwaysOnTop {
            if !window.isVisible {
                window.orderFrontRegardless()
                setWebViewPaused(false)
                becameVisible = true
            }
            if force {
                if let px = anchor.pinnedScreenX, let py = anchor.pinnedScreenY {
                    applyWindowOrigin(NSPoint(x: px, y: py))
                } else {
                    applyWindowOrigin(window.frame.origin)
                }
            }
            if target != nil && targetChanged {
                lastAppliedTargetFrame = target
            }
            if (becameVisible || hostChanged || (target != nil && targetChanged)) && !runDragTest && !runTopmostTest {
                fetchTelemetry(forceRefresh: false)
            }
            return
        }

        if anchor.followActiveOnly && !runDragTest && !runTopmostTest {
            let show = (host != nil) && (target != nil)
            if show && !window.isVisible {
                window.orderFrontRegardless()
                setWebViewPaused(false)
                becameVisible = true
            } else if !show && window.isVisible {
                cancelUnifiedTelemetryDebounce()
                setWebViewPaused(true)
                window.orderOut(nil)
                return
            }
        } else if !window.isVisible {
            window.orderFrontRegardless()
            setWebViewPaused(false)
            becameVisible = true
        }

        if force || hostChanged || (target != nil && targetChanged) {
            lastAppliedTargetFrame = target
            let nextOrigin = desiredOrigin(targetFrame: target, size: window.frame.size)
            if abs(nextOrigin.x - window.frame.origin.x) > 1.0 || abs(nextOrigin.y - window.frame.origin.y) > 1.0 {
                window.setFrameOrigin(nextOrigin)
            }
            recomputeCachedHitGeometry()
            syncEdgeLayoutWithWebView()
        }

        if (becameVisible || hostChanged || (target != nil && targetChanged)) && !runDragTest && !runTopmostTest {
            fetchTelemetry(forceRefresh: false)
        }
    }

    private func updateRelativeAnchorFromWindow() {
        let target = findActiveHostWindowFrame()
        if alwaysOnTop {
            anchor.pinnedScreenX = Double(window.frame.origin.x)
            anchor.pinnedScreenY = Double(window.frame.origin.y)
            if let t = target {
                lastAppliedTargetFrame = t
                anchor.dxFromRight = Double(t.maxX - window.frame.maxX)
                anchor.dyFromBottom = Double((window.frame.minY + petBottomPadDelta) - t.minY)
            }
            saveAnchor()
            return
        }
        lastAppliedTargetFrame = target
        let base = target ?? NSScreen.main?.visibleFrame ?? allScreensUnion()
        anchor.dxFromRight = Double(base.maxX - window.frame.maxX)
        anchor.dyFromBottom = Double((window.frame.minY + petBottomPadDelta) - base.minY)
        saveAnchor()
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let type = body["type"] as? String else { return }

        if type == "hitRects", let rawRects = body["rects"] as? [[String: Any]] {
            var next: [HitRect] = []
            for r in rawRects {
                if let x = r["x"] as? Double,
                   let y = r["y"] as? Double,
                   let w = r["w"] as? Double,
                   let h = r["h"] as? Double {
                    let kind = (r["kind"] as? String) ?? "pet"
                    next.append(HitRect(x: CGFloat(x), y: CGFloat(y), w: CGFloat(w), h: CGFloat(h), kind: kind))
                }
            }
            self.hitRects = next
            if let rawCacheRects = body["cacheHoverRects"] as? [[String: Any]] {
                var nextCache: [HitRect] = []
                for r in rawCacheRects {
                    if let x = r["x"] as? Double,
                       let y = r["y"] as? Double,
                       let w = r["w"] as? Double,
                       let h = r["h"] as? Double,
                       let kind = r["kind"] as? String {
                        nextCache.append(HitRect(x: CGFloat(x), y: CGFloat(y), w: CGFloat(w), h: CGFloat(h), kind: kind))
                    }
                }
                self.cacheHoverRects = nextCache
            } else {
                self.cacheHoverRects = []
            }
            self.recomputeCachedHitGeometry()
            self.isCardOpen = next.contains { $0.kind == "card" }
            self.updateMousePassthrough(at: NSEvent.mouseLocation)
        } else if type == "setShowBubble", let val = body["showBubble"] as? Bool {
            self.showBubble = val
            self.showBubbleItem?.state = val ? .on : .off
            persistShowBubble(val)
        } else if type == "setLang", let rawLang = body["lang"] as? String {
            let next = (rawLang.lowercased() == "zh") ? "zh" : "en"
            if self.currentLang != next {
                self.currentLang = next
                self.rebuildStatusBarMenu()
                self.applyWindowLevelAndBehavior()
            }
            persistLang(next)
        } else if type == "setAlwaysOnTop", let val = body["alwaysOnTop"] as? Bool {
            setAlwaysOnTop(val, persistProfile: true)
        } else if type == "setOutfitMode", let mode = body["outfitMode"] as? String {
            syncOutfitMenuState(mode)
            persistOutfitMode(mode)
        } else if type == "interact", let action = body["action"] as? String {
            persistInteraction(action)
        } else if type == "closeOverlays" {
            self.isCardOpen = false
            self.setCacheHoverZone("")
            self.webView.evaluateJavaScript("window.__HAJIMI_CLOSE_OVERLAYS__ && window.__HAJIMI_CLOSE_OVERLAYS__();", completionHandler: nil)
        } else if type == "collapsedChanged" {
            self.isCollapsed = (body["collapsed"] as? Bool) ?? false
            self.applyWindowOrigin(self.window.frame.origin)
        } else if type == "visualInsets",
                  let l = body["left"] as? Double,
                  let r = body["right"] as? Double,
                  let b = body["bottom"] as? Double,
                  let t = body["top"] as? Double {
            let nextL = min(max(CGFloat(l), 4), 160)
            let nextR = min(max(CGFloat(r), 180), 360)
            let nextB = min(max(CGFloat(b), 380), 460)
            let nextT = min(max(CGFloat(t), 480), 760)
            self.dynamicVisualInsets = (left: nextL, right: nextR, bottom: nextB, top: nextT)
            if !self.isDragging && !self.mouseDownActive {
                if self.alwaysOnTop {
                    let px = self.anchor.pinnedScreenX ?? Double(self.window.frame.origin.x)
                    let py = self.anchor.pinnedScreenY ?? Double(self.window.frame.origin.y)
                    self.applyWindowOrigin(NSPoint(x: px, y: py))
                } else {
                    let target = self.findActiveHostWindowFrame()
                    let desired = self.desiredOrigin(targetFrame: target, size: self.window.frame.size)
                    self.applyWindowOrigin(desired)
                }
            }
        } else if type == "cardOpened" {
            self.isCardOpen = true
            syncEdgeLayoutWithWebView(force: true)
            fetchTelemetry(forceRefresh: false)
        } else if type == "cardClosed" {
            self.isCardOpen = false
        } else if type == "refreshQuota" {
            fetchTelemetry(forceRefresh: true)
        } else if type == "ready" {
            self.lastEdgeSig = ""
            pushThemeModeToWebView()
            pushAlwaysOnTopToWebView()
            webView.evaluateJavaScript("window.__HAJIMI_SET_LANG__ && window.__HAJIMI_SET_LANG__('\(currentLang)');", completionHandler: nil)
            syncEdgeLayoutWithWebView(force: true)
            fetchTelemetry(forceRefresh: false)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        fetchTelemetry(forceRefresh: false)
    }

    private func fileMtimeNs(_ url: URL) -> Int64 {
        var st: Darwin.stat = .init()
        guard stat(url.path, &st) == 0 else { return 0 }
        return Int64(st.st_mtimespec.tv_sec) &* 1_000_000_000 &+ Int64(st.st_mtimespec.tv_nsec)
    }

    private func fileSig(_ url: URL) -> String {
        var st: Darwin.stat = .init()
        guard stat(url.path, &st) == 0 else { return "" }
        return "\(st.st_mtimespec.tv_sec).\(st.st_mtimespec.tv_nsec):\(st.st_size):\(st.st_ino)"
    }

    private func startDataDirWatcher() {
        try? FileManager.default.createDirectory(at: dataDir, withIntermediateDirectories: true)
        let stateFile = dataDir.appendingPathComponent("state.json")
        lastStateSig = fileSig(stateFile)
        lastProfileSig = fileSig(profileFile)

        let fd = open(dataDir.path, O_EVTONLY)
        guard fd >= 0 else { return }
        dirFD = fd
        let source = DispatchSource.makeFileSystemObjectSource(
            fileDescriptor: fd,
            eventMask: [.write, .rename, .extend],
            queue: DispatchQueue.main
        )
        source.setEventHandler { [weak self] in
            guard let self = self else { return }
            let curState = self.fileSig(stateFile)
            let curProf = self.fileSig(self.profileFile)
            if curState == self.lastStateSig && curProf == self.lastProfileSig {
                return
            }
            self.lastStateSig = curState
            self.lastProfileSig = curProf
            self.scheduleTelemetryFetch(delay: 0.02, allowInvisibleSync: false)
        }
        source.setCancelHandler {
            close(fd)
        }
        dirWatcher = source
        source.resume()
    }

    private func startConfigDirWatcher() {
        let configDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".gemini/config")
        let configFile = configDir.appendingPathComponent("config.json")
        lastConfigMtimeNs = fileMtimeNs(configFile)

        let fd = open(configDir.path, O_EVTONLY)
        guard fd >= 0 else { return }
        configDirFD = fd
        let source = DispatchSource.makeFileSystemObjectSource(
            fileDescriptor: fd,
            eventMask: [.write, .rename, .extend],
            queue: DispatchQueue.main
        )
        source.setEventHandler { [weak self] in
            guard let self = self else { return }
            let cur = self.fileMtimeNs(configFile)
            if cur == self.lastConfigMtimeNs {
                return
            }
            self.lastConfigMtimeNs = cur
            self.scheduleTelemetryFetch(delay: 0.10, allowInvisibleSync: false)
        }
        source.setCancelHandler {
            close(fd)
        }
        configDirWatcher = source
        source.resume()
    }

    private func startAppStorageDirWatcher() {
        let appDir = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/Application Support/Antigravity")
        guard FileManager.default.fileExists(atPath: appDir.path) else { return }
        let storageFile = appDir.appendingPathComponent("app_storage.json")
        lastAppStorageSig = fileSig(storageFile)

        let fd = open(appDir.path, O_EVTONLY)
        guard fd >= 0 else { return }
        appStorageDirFD = fd
        let source = DispatchSource.makeFileSystemObjectSource(
            fileDescriptor: fd,
            eventMask: [.write, .rename, .extend],
            queue: DispatchQueue.main
        )
        source.setEventHandler { [weak self] in
            guard let self = self else { return }
            let cur = self.fileSig(storageFile)
            if cur == self.lastAppStorageSig {
                return
            }
            self.lastAppStorageSig = cur
            self.scheduleTelemetryFetch(delay: 0.12, allowInvisibleSync: false)
        }
        source.setCancelHandler {
            close(fd)
        }
        appStorageDirWatcher = source
        source.resume()
    }

    private func startAnnotationsDirWatcher() {
        guard annotationsDirWatcher == nil else { return }
        let annDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".gemini/antigravity/annotations")
        guard FileManager.default.fileExists(atPath: annDir.path) else { return }

        let fd = open(annDir.path, O_EVTONLY)
        guard fd >= 0 else { return }
        annotationsDirFD = fd
        let source = DispatchSource.makeFileSystemObjectSource(
            fileDescriptor: fd,
            eventMask: [.write, .rename, .extend],
            queue: DispatchQueue.main
        )
        source.setEventHandler { [weak self] in
            guard let self = self else { return }
            self.scheduleTelemetryFetch(delay: 0.04, allowInvisibleSync: false)
        }
        source.setCancelHandler {
            close(fd)
        }
        annotationsDirWatcher = source
        source.resume()
    }

    private func scheduleTranscriptRefresh(tp: URL, rebindIfNeeded: Bool) {
        guard self.window.isVisible && !self.userHidden else { return }
        let sig = fileSig(tp)
        if rebindIfNeeded {
            rebindTranscriptFileWatcher(tp: tp)
        }
        guard !sig.isEmpty, sig != lastTranscriptSig else { return }
        lastTranscriptSig = sig
        scheduleTelemetryFetch(delay: 0.04, allowInvisibleSync: false)
    }

    private func rebindTranscriptFileWatcher(tp: URL) {
        var st: Darwin.stat = .init()
        let curInode: UInt64 = (stat(tp.path, &st) == 0) ? UInt64(st.st_ino) : 0
        if transcriptWatcher != nil && curInode != 0 && curInode == watchedTranscriptInode {
            return
        }
        transcriptWatcher?.cancel()
        transcriptWatcher = nil
        transcriptFD = -1
        watchedTranscriptInode = 0
        let fd = open(tp.path, O_EVTONLY)
        guard fd >= 0 else { return }
        transcriptFD = fd
        watchedTranscriptInode = curInode
        let source = DispatchSource.makeFileSystemObjectSource(
            fileDescriptor: fd,
            eventMask: [.write, .extend, .rename, .delete, .attrib],
            queue: DispatchQueue.main
        )
        source.setEventHandler { [weak self] in
            guard let self = self else { return }
            let flags = source.data
            let replaced = flags.contains(.rename) || flags.contains(.delete)
            self.scheduleTranscriptRefresh(tp: tp, rebindIfNeeded: replaced)
        }
        source.setCancelHandler {
            close(fd)
        }
        transcriptWatcher = source
        source.resume()
    }

    private func scheduleCliRefresh() {
        scheduleTelemetryFetch(delay: 0.03, allowInvisibleSync: true)
    }

    private func stopMetadataFsEventStream() {
        guard let stream = fsEventStream else { return }
        FSEventStreamStop(stream)
        FSEventStreamInvalidate(stream)
        FSEventStreamRelease(stream)
        fsEventStream = nil
        watchedFsEventPaths.removeAll()
    }

    fileprivate func handleMetadataFsEvent(isCliHint: Bool = false) {
        guard !userHidden else { return }
        let allowSync = alwaysOnTop || isCliHint
        scheduleTelemetryFetch(delay: 0.04, allowInvisibleSync: allowSync)
    }

    private static func isRelevantMetadataFsPath(_ path: String) -> Bool {
        if path.hasSuffix(".pbtxt") { return true }
        if path.hasSuffix("/app_storage.json") || path.hasSuffix("/config.json") { return true }
        if path.hasSuffix("/annotations") || path.hasSuffix("/config") { return true }
        return false
    }

    private func startOrUpdateMetadataFsEventStream() {
        let fm = FileManager.default
        let home = fm.homeDirectoryForCurrentUser
        var candidates: [URL] = [
            home.appendingPathComponent(".gemini/antigravity/annotations"),
            home.appendingPathComponent(".gemini/config"),
            home.appendingPathComponent("Library/Application Support/Antigravity"),
        ]
        if enableCliHost {
            candidates.append(cliAnnotationsDir)
        }
        var resolvedSet: Set<String> = []
        for url in candidates where fm.fileExists(atPath: url.path) {
            resolvedSet.insert(url.resolvingSymlinksInPath().path)
        }
        guard !resolvedSet.isEmpty else { return }
        if resolvedSet == watchedFsEventPaths && fsEventStream != nil {
            return
        }
        stopMetadataFsEventStream()
        let pathsArray = Array(resolvedSet).sorted() as CFArray
        var ctx = FSEventStreamContext(
            version: 0,
            info: Unmanaged.passUnretained(self).toOpaque(),
            retain: nil,
            release: nil,
            copyDescription: nil
        )
        let cb: FSEventStreamCallback = { _, info, _, eventPaths, _, _ in
            guard let info = info else { return }
            let app = Unmanaged<HajimiOverlayApp>.fromOpaque(info).takeUnretainedValue()
            guard let cfPaths = Unmanaged<CFArray>.fromOpaque(eventPaths).takeUnretainedValue() as? [String],
                  !cfPaths.isEmpty else {
                app.handleMetadataFsEvent()
                return
            }
            var relevant = false
            var cliHint = false
            for p in cfPaths {
                if HajimiOverlayApp.isRelevantMetadataFsPath(p) {
                    relevant = true
                    if p.contains("antigravity-cli") {
                        cliHint = true
                    }
                }
            }
            if relevant {
                app.handleMetadataFsEvent(isCliHint: cliHint)
            }
        }
        let flags = FSEventStreamCreateFlags(
            kFSEventStreamCreateFlagFileEvents |
            kFSEventStreamCreateFlagNoDefer |
            kFSEventStreamCreateFlagUseCFTypes
        )
        if let stream = FSEventStreamCreate(
            nil,
            cb,
            &ctx,
            pathsArray,
            FSEventStreamEventId(kFSEventStreamEventIdSinceNow),
            0.04,
            flags
        ) {
            FSEventStreamSetDispatchQueue(stream, DispatchQueue.main)
            if FSEventStreamStart(stream) {
                fsEventStream = stream
                watchedFsEventPaths = resolvedSet
            } else {
                FSEventStreamInvalidate(stream)
                FSEventStreamRelease(stream)
            }
        }
    }

    private func ensureDirectoryWatchersAttached() {
        let now = CFAbsoluteTimeGetCurrent()
        let allAttached = annotationsDirWatcher != nil
            && fsEventStream != nil
            && (!enableCliHost || (cliDirWatcher != nil && cliAnnotationsDirWatcher != nil && cliPresenceDirWatcher != nil))
        if allAttached && (now - lastWatcherCheckAt) < 5.0 {
            return
        }
        lastWatcherCheckAt = now
        if annotationsDirWatcher == nil {
            startAnnotationsDirWatcher()
        }
        if enableCliHost && (cliDirWatcher == nil || cliAnnotationsDirWatcher == nil || cliPresenceDirWatcher == nil) {
            startCliWatchers()
        }
        startOrUpdateMetadataFsEventStream()
    }

    private func startCliWatchers() {
        let fm = FileManager.default
        if cliDirWatcher == nil && fm.fileExists(atPath: cliDataDir.path) {
            let cliStateFile = cliDataDir.appendingPathComponent("state.json")
            lastCliStateSig = fileSig(cliStateFile)
            let fd = open(cliDataDir.path, O_EVTONLY)
            if fd >= 0 {
                cliDirFD = fd
                let source = DispatchSource.makeFileSystemObjectSource(
                    fileDescriptor: fd,
                    eventMask: [.write, .rename, .extend],
                    queue: DispatchQueue.main
                )
                source.setEventHandler { [weak self] in
                    guard let self = self else { return }
                    let cur = self.fileSig(cliStateFile)
                    if cur == self.lastCliStateSig { return }
                    self.lastCliStateSig = cur
                    self.scheduleCliRefresh()
                }
                source.setCancelHandler { close(fd) }
                cliDirWatcher = source
                source.resume()
            }
        }
        if cliAnnotationsDirWatcher == nil && fm.fileExists(atPath: cliAnnotationsDir.path) {
            let fd = open(cliAnnotationsDir.path, O_EVTONLY)
            if fd >= 0 {
                cliAnnotationsDirFD = fd
                let source = DispatchSource.makeFileSystemObjectSource(
                    fileDescriptor: fd,
                    eventMask: [.write, .rename, .extend],
                    queue: DispatchQueue.main
                )
                source.setEventHandler { [weak self] in
                    self?.scheduleCliRefresh()
                }
                source.setCancelHandler { close(fd) }
                cliAnnotationsDirWatcher = source
                source.resume()
            }
        }
        if cliPresenceDirWatcher == nil && fm.fileExists(atPath: cliPresenceDir.path) {
            let fd = open(cliPresenceDir.path, O_EVTONLY)
            if fd >= 0 {
                cliPresenceDirFD = fd
                let source = DispatchSource.makeFileSystemObjectSource(
                    fileDescriptor: fd,
                    eventMask: [.write, .rename, .extend, .delete],
                    queue: DispatchQueue.main
                )
                source.setEventHandler { [weak self] in
                    self?.scheduleCliRefresh()
                }
                source.setCancelHandler { close(fd) }
                cliPresenceDirWatcher = source
                source.resume()
            }
        }
    }

    private func cancelTranscriptWatchers() {
        transcriptRetryWork?.cancel()
        transcriptRetryWork = nil
        transcriptWatcher?.cancel()
        transcriptWatcher = nil
        transcriptFD = -1
        watchedTranscriptInode = 0
        transcriptDirWatcher?.cancel()
        transcriptDirWatcher = nil
        transcriptDirFD = -1
        watchedTranscriptPath = ""
    }

    private func updateTranscriptWatcher(convId: String, source: String = "app") {
        guard !convId.isEmpty, convId.count >= 32 else {
            cancelTranscriptWatchers()
            transcriptRetryCount = 0
            return
        }
        let rootSub = (source == "cli") ? ".gemini/antigravity-cli" : ".gemini/antigravity"
        let tp = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("\(rootSub)/brain/\(convId)/.system_generated/logs/transcript.jsonl")
        if tp.path == watchedTranscriptPath && transcriptDirWatcher != nil {
            return
        }

        // Always detach the previous conversation's watchers before checking the new logs dir
        cancelTranscriptWatchers()
        let logsDir = tp.deletingLastPathComponent()
        guard FileManager.default.fileExists(atPath: logsDir.path) else {
            let delays: [Double] = [0.25, 0.8, 2.0]
            if transcriptRetryCount < delays.count {
                let delay = delays[transcriptRetryCount]
                transcriptRetryCount += 1
                let retry = DispatchWorkItem { [weak self] in
                    self?.updateTranscriptWatcher(convId: convId, source: source)
                }
                transcriptRetryWork = retry
                DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: retry)
            }
            return
        }

        transcriptRetryCount = 0
        watchedTranscriptPath = tp.path
        lastTranscriptSig = fileSig(tp)

        // Watch parent logs directory so atomic rename/replace of transcript.jsonl never goes stale
        let dfd = open(logsDir.path, O_EVTONLY)
        if dfd >= 0 {
            transcriptDirFD = dfd
            let dsrc = DispatchSource.makeFileSystemObjectSource(
                fileDescriptor: dfd,
                eventMask: [.write, .extend, .rename, .attrib],
                queue: DispatchQueue.main
            )
            dsrc.setEventHandler { [weak self] in
                self?.scheduleTranscriptRefresh(tp: tp, rebindIfNeeded: true)
            }
            dsrc.setCancelHandler {
                close(dfd)
            }
            transcriptDirWatcher = dsrc
            dsrc.resume()
        }

        if FileManager.default.fileExists(atPath: tp.path) {
            rebindTranscriptFileWatcher(tp: tp)
        }
    }

    private func fetchTelemetry(forceRefresh: Bool) {
        if isPolling {
            pollQueued = true
            return
        }
        isPolling = true
        dispatchTelemetryPayload(withHostContext(["cmd": "snapshot", "refresh": forceRefresh]), syncHostState: true) { [weak self] in
            guard let self = self else { return }
            self.isPolling = false
            if self.pollQueued {
                self.pollQueued = false
                if self.window.isVisible && !self.userHidden {
                    self.fetchTelemetry(forceRefresh: false)
                }
            }
        }
    }

    // Automated verification proving full-screen reach, strict 4-edge clamping, persistence, and zero snap-back
    private func executeAutomatedDragTest() {
        guard let screen = screenForPoint(NSPoint(x: window.frame.minX + 182, y: window.frame.minY + 450)) else {
            fputs("DRAG_TEST_FAIL no_screen\n", stderr)
            exit(1)
        }
        let sf = screen.frame
        let vf = screen.visibleFrame
        let ins = petBodyInsets()
        let baseOrigin = window.frame.origin
        let basePt = NSPoint(x: baseOrigin.x + 182, y: baseOrigin.y + 460)

        func dragDelta(_ dx: CGFloat, _ dy: CGFloat) -> NSPoint {
            let clampedStart = NSPoint(x: min(max(basePt.x, sf.minX + 10), sf.maxX - 10), y: min(max(basePt.y, sf.minY + 10), sf.maxY - 10))
            beginDrag(at: clampedStart)
            let moved = moveDrag(to: NSPoint(x: clampedStart.x + dx, y: clampedStart.y + dy))
            let ended = endDrag()
            guard moved && ended else {
                fputs("DRAG_TEST_FAIL drag_state moved=\(moved) ended=\(ended)\n", stderr)
                exit(1)
            }
            return window.frame.origin
        }

        func screenForOrigin(_ orig: NSPoint, _ insets: (left: CGFloat, right: CGFloat, bottom: CGFloat, top: CGFloat)) -> NSScreen {
            return self.screenForPoint(NSPoint(x: orig.x + 182, y: orig.y + (insets.bottom + insets.top) * 0.5)) ?? screen
        }

        // 1. Extreme UP drag (must reach right under menu bar, NOT stop ~400pt below)
        let upOrig = dragDelta(0, 5000)
        let upScreen = screenForOrigin(upOrig, ins)
        let petTop = upOrig.y + ins.top
        let expTop = round(upScreen.visibleFrame.maxY - 2)
        guard abs(petTop - expTop) <= 1.5 else {
            fputs("DRAG_TEST_FAIL top petTop=\(petTop) expected=\(expTop) vf=\(upScreen.visibleFrame)\n", stderr)
            exit(1)
        }

        // 2. Extreme RIGHT drag (must clamp strictly inside screen)
        let rightOrig = dragDelta(5000, 0)
        let rightScreen = screenForOrigin(rightOrig, ins)
        let petRight = rightOrig.x + ins.right
        let expRight = round(rightScreen.frame.maxX - 4)
        guard abs(petRight - expRight) <= 1.5 else {
            fputs("DRAG_TEST_FAIL right petRight=\(petRight) expected=\(expRight)\n", stderr)
            exit(1)
        }

        // 3. Extreme LEFT drag (must clamp strictly inside screen)
        let leftOrig = dragDelta(-5000, 0)
        let leftScreen = screenForOrigin(leftOrig, ins)
        let petLeft = leftOrig.x + ins.left
        let expLeft = round(leftScreen.frame.minX + 4)
        guard abs(petLeft - expLeft) <= 1.5 else {
            fputs("DRAG_TEST_FAIL left petLeft=\(petLeft) expected=\(expLeft)\n", stderr)
            exit(1)
        }

        // 4. Extreme DOWN drag (must clamp strictly inside screen)
        let downOrig = dragDelta(0, -5000)
        let downScreen = screenForOrigin(downOrig, ins)
        let petBottom = downOrig.y + ins.bottom
        let expBottom = round(downScreen.frame.minY + 4)
        guard abs(petBottom - expBottom) <= 1.5 else {
            fputs("DRAG_TEST_FAIL bottom petBottom=\(petBottom) expected=\(expBottom)\n", stderr)
            exit(1)
        }

        // 5. Valid custom mid-screen drag + persist + zero snap-back after 0.3s
        let targetOrigin = clampWindowOrigin(NSPoint(x: sf.midX - 182, y: sf.midY - 450), preferredScreen: screen)
        beginDrag(at: NSPoint(x: window.frame.minX + 182, y: window.frame.minY + 460))
        let movedMid = moveDrag(to: NSPoint(x: targetOrigin.x + 182, y: targetOrigin.y + 460))
        let endedMid = endDrag()
        guard movedMid && endedMid else {
            fputs("DRAG_TEST_FAIL mid drag_state\n", stderr)
            exit(1)
        }
        let expected = window.frame.origin

        syncWithAntigravityWindow(force: false)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in
            guard let self = self else { exit(1) }
            self.syncWithAntigravityWindow(force: false)
            let cur = self.window.frame.origin
            let errX = abs(cur.x - expected.x)
            let errY = abs(cur.y - expected.y)
            let savedData = try? Data(contentsOf: self.anchorFile)
            let hasSaved = savedData != nil
            if errX <= 1.5 && errY <= 1.5 && hasSaved {
                // 6. Verify expanded 8-clone + smoke visual insets never cross ANY of the 4 screen edges
                self.dynamicVisualInsets = (left: 12, right: 352, bottom: 390, top: 604)
                let cIns = self.petBodyInsets()
                let cTopOrig = dragDelta(0, 5000)
                let cRightOrig = dragDelta(5000, 0)
                let cLeftOrig = dragDelta(-5000, 0)
                let cBottomOrig = dragDelta(0, -5000)
                let cTop = cTopOrig.y + cIns.top
                let cRight = cRightOrig.x + cIns.right
                let cLeft = cLeftOrig.x + cIns.left
                let cBottom = cBottomOrig.y + cIns.bottom
                let cTopExp = round(screenForOrigin(cTopOrig, cIns).visibleFrame.maxY - 2)
                let cRightExp = round(screenForOrigin(cRightOrig, cIns).frame.maxX - 4)
                let cLeftExp = round(screenForOrigin(cLeftOrig, cIns).frame.minX + 4)
                let cBottomExp = round(screenForOrigin(cBottomOrig, cIns).frame.minY + 4)
                self.dynamicVisualInsets = nil
                guard abs(cTop - cTopExp) <= 1.5 && abs(cRight - cRightExp) <= 1.5 &&
                      abs(cLeft - cLeftExp) <= 1.5 && abs(cBottom - cBottomExp) <= 1.5 else {
                    fputs("DRAG_TEST_FAIL clone_bounds top=\(cTop)/\(cTopExp) right=\(cRight)/\(cRightExp) left=\(cLeft)/\(cLeftExp) bottom=\(cBottom)/\(cBottomExp)\n", stderr)
                    exit(1)
                }
                // 7. Verify hitRect priority & direct actor drag support
                let wf = self.window.frame
                self.hitRects = [
                    HitRect(x: 118, y: 400, w: 128, h: 128, kind: "actor"),
                    HitRect(x: 86, y: 520, w: 192, h: 32, kind: "perch"),
                    HitRect(x: 160, y: 410, w: 80, h: 60, kind: "card"),
                ]
                self.recomputeCachedHitGeometry()
                let actorOnlyPt = NSPoint(x: wf.origin.x + 124, y: wf.origin.y + (wf.height - 460))
                let actorJustAbovePerchPt = NSPoint(x: wf.origin.x + 182, y: wf.origin.y + (wf.height - 516))
                let perchUpperOverlapPt = NSPoint(x: wf.origin.x + 182, y: wf.origin.y + (wf.height - 524))
                let perchMidPt = NSPoint(x: wf.origin.x + 182, y: wf.origin.y + (wf.height - 532))
                let overlapCardPt = NSPoint(x: wf.origin.x + 180, y: wf.origin.y + (wf.height - 440))
                let kActor = self.hitRectKind(actorOnlyPt)
                let kActorAbove = self.hitRectKind(actorJustAbovePerchPt)
                let kPerchOverlap = self.hitRectKind(perchUpperOverlapPt)
                let kPerchMid = self.hitRectKind(perchMidPt)
                let kCard = self.hitRectKind(overlapCardPt)
                guard kActor == "actor",
                      kActorAbove == "actor",
                      kPerchOverlap == "perch",
                      kPerchMid == "perch",
                      self.isDraggableKind("actor"),
                      kCard == "card",
                      !self.isDraggableKind("card") else {
                    fputs("DRAG_TEST_FAIL hit_priority kActor=\(String(describing: kActor)) kActorAbove=\(String(describing: kActorAbove)) kPerchOverlap=\(String(describing: kPerchOverlap)) kPerchMid=\(String(describing: kPerchMid)) kCard=\(String(describing: kCard))\n", stderr)
                    exit(1)
                }
                print("DRAG_BOUNDS_TEST_OK top=\(Int(petTop))/\(Int(expTop)) right=\(Int(petRight))/\(Int(expRight)) left=\(Int(petLeft))/\(Int(expLeft)) bottom=\(Int(petBottom))/\(Int(expBottom)) mid=(\(Int(cur.x)),\(Int(cur.y))) CLONE_BOUNDS_OK ACTOR_DRAG_OK")
                exit(0)
            } else {
                fputs("DRAG_TEST_FAIL snapback cur=(\(cur.x),\(cur.y)) expected=(\(expected.x),\(expected.y)) saved=\(hasSaved)\n", stderr)
                exit(1)
            }
        }
    }

    private func executeAutomatedTopmostTest() {
        guard let screen = screenForPoint(NSPoint(x: window.frame.minX + 182, y: window.frame.minY + 450)) else {
            fputs("TOPMOST_TEST_FAIL no_screen\n", stderr)
            exit(1)
        }
        // 1. Default unpinned -> .floating
        setAlwaysOnTop(false, persistProfile: false)
        guard !alwaysOnTop, window.level == .floating, anchor.followActiveOnly == true else {
            fputs("TOPMOST_TEST_FAIL init level=\(window.level.rawValue) followActiveOnly=\(anchor.followActiveOnly)\n", stderr)
            exit(1)
        }

        // 2. Place window at test position & enable always-on-top -> .statusBar + all Spaces + fullScreenAuxiliary + visible
        let clampedPt = clampWindowOrigin(NSPoint(x: screen.frame.midX - 182, y: screen.frame.midY - 410), preferredScreen: screen)
        applyWindowOrigin(clampedPt, preferredScreen: screen)
        setAlwaysOnTop(true, persistProfile: false)
        guard alwaysOnTop,
              window.level == .statusBar,
              window.collectionBehavior.contains(.canJoinAllSpaces),
              window.collectionBehavior.contains(.fullScreenAuxiliary),
              window.isVisible else {
            fputs("TOPMOST_TEST_FAIL enable level=\(window.level.rawValue) visible=\(window.isVisible)\n", stderr)
            exit(1)
        }

        // 3. Re-sync must NOT jump position & anchorFile must persist followActiveOnly=false + pinnedScreenX
        syncWithAntigravityWindow(force: true)
        let cur = window.frame.origin
        guard abs(cur.x - clampedPt.x) <= 1.0 && abs(cur.y - clampedPt.y) <= 1.0 else {
            fputs("TOPMOST_TEST_FAIL jump cur=(\(cur.x),\(cur.y)) expected=(\(clampedPt.x),\(clampedPt.y))\n", stderr)
            exit(1)
        }
        guard let data = try? Data(contentsOf: anchorFile),
              let saved = try? JSONDecoder().decode(AnchorOffset.self, from: data),
              saved.followActiveOnly == false,
              saved.pinnedScreenX != nil else {
            fputs("TOPMOST_TEST_FAIL persist\n", stderr)
            exit(1)
        }

        // 3b. Both dock presets must move window & update pinnedScreenX/Y while always-on-top is enabled
        let vf = screen.visibleFrame
        let ins = petBodyInsets()
        dockCornerSafe()
        let cornerPos = window.frame.origin
        guard abs((cornerPos.x + ins.right) - (vf.maxX - 10)) <= 1.5,
              abs((cornerPos.y + ins.bottom) - (vf.minY + 10)) <= 1.5,
              anchor.pinnedScreenX == Double(cornerPos.x),
              anchor.pinnedScreenY == Double(cornerPos.y) else {
            fputs("TOPMOST_TEST_FAIL dock_corner_pin corner=(\(cornerPos.x),\(cornerPos.y)) right=\(cornerPos.x + ins.right)/\(vf.maxX - 10) bottom=\(cornerPos.y + ins.bottom)/\(vf.minY + 10)\n", stderr)
            exit(1)
        }
        syncWithAntigravityWindow(force: true)
        guard abs(window.frame.origin.x - cornerPos.x) <= 1.0 &&
              abs(window.frame.origin.y - cornerPos.y) <= 1.0 else {
            fputs("TOPMOST_TEST_FAIL dock_corner_snapback\n", stderr)
            exit(1)
        }

        dockComposerEdge()
        let composerPos = window.frame.origin
        guard abs(composerPos.x - cornerPos.x) > 10 || abs(composerPos.y - cornerPos.y) > 10,
              anchor.pinnedScreenX == Double(composerPos.x),
              anchor.pinnedScreenY == Double(composerPos.y) else {
            fputs("TOPMOST_TEST_FAIL dock_composer_move corner=(\(cornerPos.x),\(cornerPos.y)) composer=(\(composerPos.x),\(composerPos.y))\n", stderr)
            exit(1)
        }
        syncWithAntigravityWindow(force: true)
        guard abs(window.frame.origin.x - composerPos.x) <= 1.0 &&
              abs(window.frame.origin.y - composerPos.y) <= 1.0 else {
            fputs("TOPMOST_TEST_FAIL dock_composer_snapback\n", stderr)
            exit(1)
        }

        // 4. Disable always-on-top -> restores .floating & followActiveOnly=true
        setAlwaysOnTop(false, persistProfile: false)
        guard !alwaysOnTop, window.level == .floating, anchor.followActiveOnly == true else {
            fputs("TOPMOST_TEST_FAIL disable level=\(window.level.rawValue) followActiveOnly=\(anchor.followActiveOnly)\n", stderr)
            exit(1)
        }

        // 4b. Both dock presets must also work in follow-Antigravity mode & clear pinned coordinates
        dockCornerSafe()
        let cornerPosNormal = window.frame.origin
        guard abs((cornerPosNormal.x + ins.right) - (vf.maxX - 10)) <= 1.5,
              abs((cornerPosNormal.y + ins.bottom) - (vf.minY + 10)) <= 1.5 else {
            fputs("TOPMOST_TEST_FAIL dock_corner_normal corner=(\(cornerPosNormal.x),\(cornerPosNormal.y)) right=\(cornerPosNormal.x + ins.right)/\(vf.maxX - 10) bottom=\(cornerPosNormal.y + ins.bottom)/\(vf.minY + 10)\n", stderr)
            exit(1)
        }
        dockComposerEdge()
        let composerPosNormal = window.frame.origin
        guard abs(composerPosNormal.x - cornerPosNormal.x) > 10 ||
              abs(composerPosNormal.y - cornerPosNormal.y) > 10,
              anchor.pinnedScreenX == nil,
              anchor.pinnedScreenY == nil else {
            fputs("TOPMOST_TEST_FAIL dock_normal corner=(\(cornerPosNormal.x),\(cornerPosNormal.y)) composer=(\(composerPosNormal.x),\(composerPosNormal.y)) pin=\(String(describing: anchor.pinnedScreenX))\n", stderr)
            exit(1)
        }

        print("TOPMOST_TEST_OK levelPinned=\(NSWindow.Level.statusBar.rawValue) levelNormal=\(NSWindow.Level.floating.rawValue) pt=(\(Int(cur.x)),\(Int(cur.y)))")
        exit(0)
    }
}

@_silgen_name("flock")
private func posixFlock(_ fd: Int32, _ operation: Int32) -> Int32

private enum OverlayLockResult {
    case acquired(Int32)
    case alreadyRunning
    case unavailable
}

private func acquireOverlayInstanceLock(in dataDir: URL) -> OverlayLockResult {
    try? FileManager.default.createDirectory(at: dataDir, withIntermediateDirectories: true)
    let lockPath = dataDir.appendingPathComponent("overlay.lock").path
    let fd = Darwin.open(lockPath, O_CREAT | O_RDWR | O_CLOEXEC, 0o600)
    if fd < 0 { return .unavailable }
    _ = Darwin.fcntl(fd, F_SETFD, FD_CLOEXEC)
    if posixFlock(fd, LOCK_EX | LOCK_NB) != 0 {
        let err = errno
        Darwin.close(fd)
        if err == EWOULDBLOCK || err == EAGAIN {
            return .alreadyRunning
        }
        return .unavailable
    }
    _ = Darwin.ftruncate(fd, 0)
    _ = Darwin.lseek(fd, 0, SEEK_SET)
    let pidStr = "\(getpid())\n"
    _ = pidStr.withCString { ptr in
        Darwin.write(fd, ptr, strlen(ptr))
    }
    try? pidStr.write(to: dataDir.appendingPathComponent("overlay.pid"), atomically: true, encoding: .utf8)
    return .acquired(fd)
}

signal(SIGPIPE, SIG_IGN)

let args = CommandLine.arguments
let home = FileManager.default.homeDirectoryForCurrentUser
var pluginRoot = home.appendingPathComponent(".gemini/config/plugins/hajimi-starlight")
var dataDir = home.appendingPathComponent(".gemini/antigravity/plugin_data/hajimi-starlight")
var ownerPid: pid_t? = nil

for arg in args {
    if arg.hasPrefix("--plugin-root=") {
        let raw = String(arg.dropFirst("--plugin-root=".count)).trimmingCharacters(in: .whitespaces)
        if !raw.isEmpty { pluginRoot = URL(fileURLWithPath: raw) }
    } else if arg.hasPrefix("--data-dir=") {
        let raw = String(arg.dropFirst("--data-dir=".count)).trimmingCharacters(in: .whitespaces)
        if !raw.isEmpty { dataDir = URL(fileURLWithPath: raw) }
    } else if arg.hasPrefix("--owner-pid=") {
        let raw = String(arg.dropFirst("--owner-pid=".count)).trimmingCharacters(in: .whitespaces)
        if let parsed = Int32(raw), parsed > 1 { ownerPid = pid_t(parsed) }
    }
}

if args.contains("--self-test") {
    let fm = FileManager.default
    let htmlOk = fm.fileExists(atPath: pluginRoot.appendingPathComponent("ui/overlay.html").path)
    let pyOk = fm.fileExists(atPath: pluginRoot.appendingPathComponent("adapters/telemetry.py").path)
    let icon = HajimiOverlayApp.makeStatusBarIcon()
    let iconOk = icon.isTemplate && icon.size == NSSize(width: 18, height: 18)
    if htmlOk && pyOk && iconOk {
        print("OVERLAY_SELF_TEST_OK")
        exit(0)
    } else {
        fputs("OVERLAY_SELF_TEST_FAIL html=\(htmlOk) py=\(pyOk) icon=\(iconOk)\n", stderr)
        exit(1)
    }
}

if args.contains("--test-worker") {
    let pyCandidates = [
        ProcessInfo.processInfo.environment["HAJIMI_PYTHON"],
        pluginRoot.appendingPathComponent(".venv/bin/python3").path,
        "/opt/homebrew/bin/python3",
        "/usr/local/bin/python3",
        "/usr/bin/python3",
    ].compactMap { $0 }
    let pyBin = pyCandidates.first(where: { FileManager.default.isExecutableFile(atPath: $0) }) ?? "/usr/bin/python3"
    let worker = TelemetryWorker(
        pythonBin: pyBin,
        telemetryScript: pluginRoot.appendingPathComponent("adapters/telemetry.py"),
        dataDir: dataDir
    )
    defer { worker.stop() }
    guard let d1 = worker.request(["cmd": "snapshot", "refresh": false]),
          let j1 = try? JSONSerialization.jsonObject(with: d1) as? [String: Any],
          j1["mood"] != nil,
          let d2 = worker.request(["cmd": "set_lang", "value": "zh"]),
          let j2 = try? JSONSerialization.jsonObject(with: d2) as? [String: Any],
          (j2["profile"] as? [String: Any])?["lang"] as? String == "zh",
          let d3 = worker.request(["cmd": "interact", "value": "pat"]),
          let j3 = try? JSONSerialization.jsonObject(with: d3) as? [String: Any],
          ((j3["profile"] as? [String: Any])?["pats"] as? Int ?? 0) >= 1 else {
        fputs("WORKER_TEST_FAIL\n", stderr)
        exit(1)
    }
    print("WORKER_TEST_OK")
    exit(0)
}

let runDragTest = args.contains("--test-drag")
let runTopmostTest = args.contains("--test-topmost")
var instanceLockFd: Int32 = -1
if !runDragTest && !runTopmostTest {
    switch acquireOverlayInstanceLock(in: dataDir) {
    case .acquired(let fd):
        instanceLockFd = fd
    case .alreadyRunning:
        exit(0)
    case .unavailable:
        break
    }
}
let app = NSApplication.shared
let delegate = HajimiOverlayApp(pluginRoot: pluginRoot, dataDir: dataDir, runDragTest: runDragTest, runTopmostTest: runTopmostTest, ownerPid: ownerPid, instanceLockFd: instanceLockFd)
app.delegate = delegate
app.run()
