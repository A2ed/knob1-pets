import AppKit
import ServiceManagement
import IOKit.hid

final class Pets: NSObject, NSApplicationDelegate {
    private let item = NSStatusBar.system.statusItem(withLength:NSStatusItem.squareLength)
    private let menu = NSMenu()
    private let connection = NSMenuItem()
    private let stateLine = NSMenuItem()
    private let last = NSMenuItem()
    private let login = NSMenuItem()
    private let access = NSMenuItem()
    private let pause = NSMenuItem()
    private let worker = DispatchQueue(label:"Knob1Pets.device",qos:.utility)
    private var running = false
    private var paused = false
    private var previous: State?
    private var next = Date.distantPast
    private var revision = 0

    func applicationDidFinishLaunching(_ notification: Notification) {
        item.menu = menu
        menu.autoenablesItems = false
        func row(_ entry:NSMenuItem,_ title:String,_ action:Selector? = nil) {
            entry.title = title
            entry.target = self
            entry.action = action
            entry.isEnabled = action != nil
            menu.addItem(entry)
        }
        row(connection,"Knob1 Pets")
        connection.image = NSImage(systemSymbolName:"keyboard",accessibilityDescription:nil)
        row(stateLine,"Checking Codex…")
        row(last,"No updates sent yet")
        menu.addItem(.separator())
        row(access,"Open Input Monitoring…",#selector(settings))
        access.isHidden = true
        row(NSMenuItem(),"Refresh Now",#selector(refresh))
        row(pause,"Pause Updates",#selector(toggle))
        row(login,"Launch at Login",#selector(toggleLogin))
        menu.addItem(.separator())
        row(NSMenuItem(),"Quit Knob1 Pets",#selector(quit))
        menu.items.last?.keyEquivalent = "q"
        if CommandLine.arguments.contains("--enable-login") && SMAppService.mainApp.status == .notRegistered {
            toggleLogin()
        }
        syncLogin()
        icon("pawprint")
        NSWorkspace.shared.notificationCenter.addObserver(self,selector:#selector(refresh),
            name:NSWorkspace.didWakeNotification,object:nil)
        Timer.scheduledTimer(withTimeInterval:1,repeats:true) { [weak self] _ in self?.tick() }
        tick()
    }

    func icon(_ symbol:String) {
        item.button?.image = NSImage(systemSymbolName:symbol,accessibilityDescription:"Knob1 Pets")
        item.button?.toolTip = connection.title+" · "+stateLine.title
    }
    func syncLogin() {
        let status = SMAppService.mainApp.status
        login.state = status == .enabled ? .on : .off
        login.title = status == .requiresApproval ? "Approve in Login Items…" : "Launch at Login"
        UserDefaults.standard.set(status == .enabled,forKey:"LoginEnabled")
    }
    @objc func toggleLogin() {
        do {
            switch SMAppService.mainApp.status {
            case .enabled: try SMAppService.mainApp.unregister()
            case .requiresApproval: SMAppService.openSystemSettingsLoginItems()
            default: try SMAppService.mainApp.register()
            }
        } catch {
            NSAlert(error:error).runModal()
        }
        syncLogin()
    }
    @objc func settings() {
        NSWorkspace.shared.open(URL(string:"x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent")!)
    }
    @objc func quit() { NSApp.terminate(nil) }
    @objc func refresh() { next = .distantPast; tick() }
    @objc func toggle() {
        paused.toggle()
        revision += 1
        pause.title = paused ? "Resume Updates" : "Pause Updates"
        if paused {
            stateLine.title = "Updates paused"
            icon("pause.circle")
        } else { refresh() }
    }
    func tick() {
        guard !paused && !running else { return }
        running = true
        let old = previous, due = next, generation = revision
        worker.async {
            let state = activity()
            var result:Status?
            if state != old || Date() >= due {
                result = state.map(deliver) ?? Status("Codex data unavailable")
            }
            let status = result
            DispatchQueue.main.async {
                self.running = false
                guard generation == self.revision, let status else { return }
                self.previous = state
                self.next = Date().addingTimeInterval(status.sent ? 9.5 : 3.5)
                self.connection.title = status.text
                self.stateLine.title = "Codex · " + (state?.title ?? "Unavailable")
                self.access.isHidden = !status.denied
                if status.sent {
                    self.last.title = "Last sent " + Date().formatted(date:.omitted,time:.standard)
                }
                self.icon(status.sent ? "pawprint.fill" : "pawprint")
                self.syncLogin()
                UserDefaults.standard.set(status.text,forKey:"Connection")
                UserDefaults.standard.set(status.sent,forKey:"Sent")
                UserDefaults.standard.set(Date(),forKey:"LastCheck")
            }
        }
    }
}
let app = NSApplication.shared
let delegate = Pets()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
