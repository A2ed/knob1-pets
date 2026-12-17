import Foundation
import SQLite3
import IOKit.hid

enum State: String {
    case working, waiting, done, idle, error
    var title: String { self == .waiting ? "Review" : rawValue.capitalized }
}

func activity(root: URL = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".codex"),
              now: Int = Int(Date().timeIntervalSince1970)) -> State? {
    var db: OpaquePointer?
    defer { sqlite3_close(db) }
    guard sqlite3_open_v2(root.appendingPathComponent("state_5.sqlite").path, &db,
                          SQLITE_OPEN_READONLY | SQLITE_OPEN_URI, nil) == SQLITE_OK else { return nil }
    sqlite3_busy_timeout(db, 250)
    var attach: OpaquePointer?
    defer { sqlite3_finalize(attach) }
    let history = root.appendingPathComponent("thread_history_1.sqlite").absoluteString + "?mode=ro"
    guard sqlite3_prepare_v2(db, "ATTACH DATABASE ? AS hist", -1, &attach, nil) == SQLITE_OK,
          sqlite3_bind_text(attach, 1, history, -1, unsafeBitCast(-1, to: sqlite3_destructor_type.self)) == SQLITE_OK,
          sqlite3_step(attach) == SQLITE_DONE,
          sqlite3_exec(db,"PRAGMA query_only=ON",nil,nil,nil) == SQLITE_OK else { return nil }
    let sql = """
    SELECT u.status, coalesce(u.completed_at,u.started_at),
           r.first_unread_turn IS NOT NULL AND r.last_published_turn=u.turn_id, t.updated_at
    FROM main.threads t LEFT JOIN main.thread_read_receipts r ON t.id=r.thread_id
    JOIN hist.thread_turns u ON u.thread_id=t.id AND u.rollout_ordinal=(
        SELECT max(v.rollout_ordinal) FROM hist.thread_turns v WHERE v.thread_id=t.id)
    WHERE t.thread_source='user' AND t.originator='Codex Desktop'
          AND t.archived=0 AND t.updated_at>=?
    """
    var stmt: OpaquePointer?
    defer { sqlite3_finalize(stmt) }
    guard sqlite3_prepare_v2(db,sql,-1,&stmt,nil) == SQLITE_OK else { return nil }
    sqlite3_bind_int64(stmt,1,Int64(now-1800))
    var latest = "", at = 0, unread = false
    while true {
        let rc = sqlite3_step(stmt)
        if rc == SQLITE_DONE { break }
        guard rc == SQLITE_ROW, let value = sqlite3_column_text(stmt,0) else { return nil }
        let status = String(cString:value)
        if status == "inProgress" && Int(sqlite3_column_int64(stmt,3)) > now-1800 { return .working }
        let time = Int(sqlite3_column_int64(stmt,1))
        if time > at && time <= now+5 { at = time; latest = status }
        if status == "completed" && sqlite3_column_int(stmt,2) != 0 && now-time < 600 { unread = true }
    }
    if latest == "failed" && now-at < 60 { return .error }
    if latest == "completed" && now-at < 20 { return .done }
    return unread ? .waiting : .idle
}

typealias Message = [String:Any]
final class Inbox {
    var bytes = Data()
    func accept(_ report: UnsafeMutablePointer<UInt8>, _ n: Int) {
        guard n >= 3, report[0] == 6, report[1] == 2, report[2] <= 61,
              Int(report[2])+3 <= n else { return }
        if bytes.count > 8192 { bytes.removeAll() }
        bytes.append(report+3,count:Int(report[2]))
    }
    func result(_ id: Int, _ method: String) -> Message? {
        while let end = bytes.firstIndex(of:10) {
            let line = bytes.prefix(upTo:end)
            bytes.removeSubrange(...end)
            if let obj = try? JSONSerialization.jsonObject(with:line) as? Message,
               obj["id"] as? Int == id, obj["method"] as? String == method {
                return obj["result"] as? Message
            }
        }
        return nil
    }
}

struct Status {
    var text: String
    var sent = false
    var denied = false
    init(_ text:String, sent:Bool = false, denied:Bool = false) {
        self.text=text; self.sent=sent; self.denied=denied
    }
}

func deliver(_ state:State) -> Status {
    let manager = IOHIDManagerCreate(kCFAllocatorDefault,0)
    let match = ["VendorID":0x303a,"ProductID":0x8296,"DeviceUsagePage":0xff00,"DeviceUsage":1]
    IOHIDManagerSetDeviceMatching(manager,match as CFDictionary)
    let set = IOHIDManagerCopyDevices(manager) as? Set<IOHIDDevice> ?? []
    let found = set.filter { device in
        let name = IOHIDDeviceGetProperty(device,"Product" as CFString) as? String ?? ""
        return name.range(of:"^knob1( #[1-9][0-9]*)?$",options:.regularExpression) != nil
    }
    guard found.count == 1, let device = found.first else {
        return Status(found.isEmpty ? "Waiting for Knob1" : "Connect just one Knob1")
    }
    let transport = IOHIDDeviceGetProperty(device,"Transport" as CFString) as? String ?? ""
    let link = transport.contains("Bluetooth") ? "Bluetooth" : "USB"
    let rc = IOHIDDeviceOpen(device,0)
    guard rc == kIOReturnSuccess else {
        if rc == kIOReturnNotPermitted || rc == kIOReturnNotPrivileged {
            return Status(link+" · Access denied",denied:true)
        }
        return Status(link+" · Cannot open keyboard")
    }
    let inbox = Inbox()
    let buffer = UnsafeMutablePointer<UInt8>.allocate(capacity:64)
    let loop = CFRunLoopGetCurrent()!
    defer {
        IOHIDDeviceUnscheduleFromRunLoop(device,loop,CFRunLoopMode.defaultMode.rawValue)
        IOHIDDeviceRegisterInputReportCallback(device,buffer,64,nil,nil)
        IOHIDDeviceClose(device,0)
        buffer.deallocate()
        withExtendedLifetime(inbox) {}
    }
    IOHIDDeviceRegisterInputReportCallback(device,buffer,64,{ ctx,code,_,_,id,data,n in
        guard code == 0, id == 6, let ctx else { return }
        Unmanaged<Inbox>.fromOpaque(ctx).takeUnretainedValue().accept(data,n)
    },Unmanaged.passUnretained(inbox).toOpaque())
    IOHIDDeviceScheduleWithRunLoop(device,loop,CFRunLoopMode.defaultMode.rawValue)
    var id = Int.random(in:10000...50000)
    func send(_ method:String, _ params:Any = NSNull()) -> Bool {
        id += 1
        let msg:Message = ["id":id,"method":method,"params":params]
        guard let bytes = try? JSONSerialization.data(withJSONObject:msg) else { return false }
        for i in stride(from:0,to:bytes.count,by:61) {
            let chunk = bytes[i..<min(i+61,bytes.count)]
            var packet = [UInt8](repeating:0,count:64)
            packet[0]=6; packet[1]=2; packet[2]=UInt8(chunk.count)
            packet.replaceSubrange(3..<(3+chunk.count),with:chunk)
            if IOHIDDeviceSetReport(device,kIOHIDReportTypeOutput,6,packet,64) != 0 { return false }
        }
        return true
    }
    func query(_ method:String) -> Message? {
        guard send(method) else { return nil }
        let end = ProcessInfo.processInfo.systemUptime + 2
        repeat {
            CFRunLoopRunInMode(.defaultMode,0.04,true)
            if let result = inbox.result(id,method) { return result }
        } while ProcessInfo.processInfo.systemUptime < end
        return nil
    }
    guard let bundle = query("ui.active_screen")?["bundle"] as? String else { return Status(link+" · No reply") }
    guard let name = ["local.codex.status":"Pip","local.codex.zuzu":"Zuzu"][bundle] else {
        return Status(link+" · Select a pet")
    }
    guard let list = query("appmgr.proclist")?["processes"] as? [Message],
          let pid = list.first(where:{$0["bundle"] as? String == bundle})?["id"] as? Int, pid >= 0,
          send("wlsdk.\(pid).codex.status",["state":state.rawValue]) else { return Status(link+" · Retrying") }
    return Status(name+" · "+link,sent:true)
}
