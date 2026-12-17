import Foundation
import SQLite3

let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
try FileManager.default.createDirectory(at:root,withIntermediateDirectories:true)
defer { try? FileManager.default.removeItem(at:root) }
func sql(_ name:String,_ text:String) {
    var db:OpaquePointer?
    precondition(sqlite3_open(root.appendingPathComponent(name+".sqlite").path,&db)==SQLITE_OK)
    defer { sqlite3_close(db) }
    precondition(sqlite3_exec(db,text,nil,nil,nil)==SQLITE_OK)
}
sql("state_5","""
CREATE TABLE threads(id,updated_at,thread_source,originator,archived);
CREATE TABLE thread_read_receipts(thread_id,first_unread_turn,last_published_turn);
INSERT INTO threads VALUES(1,10000,'user','Codex Desktop',0);
INSERT INTO thread_read_receipts VALUES(1,'t','t');
""")
precondition(activity(root:root,now:10000)==nil)
sql("thread_history_1","""
CREATE TABLE thread_turns(thread_id,turn_id,rollout_ordinal,status,started_at,completed_at);
INSERT INTO thread_turns VALUES(1,'t',1,'inProgress',9999,NULL);
""")
precondition(activity(root:root,now:10000) == .working)
sql("thread_history_1","UPDATE thread_turns SET status='completed',completed_at=10000")
precondition(activity(root:root,now:10010) == .done)
precondition(activity(root:root,now:10020) == .waiting)
precondition(activity(root:root,now:10600) == .idle)
sql("thread_history_1","UPDATE thread_turns SET status='failed'")
precondition(activity(root:root,now:10010) == .error)
let box = Inbox()
var unrelated:[UInt8] = [1,2,1,9]
box.accept(&unrelated,4)
precondition(box.bytes.isEmpty)
for part in ["{\"id\":42,", "\"method\":\"test\",\"result\":{\"ok\":true}}\n"] {
    var report:[UInt8] = [6,2,UInt8(part.utf8.count)] + Array(part.utf8)
    let n = report.count
    box.accept(&report,n)
}
precondition(box.result(42,"test")?["ok"] as? Bool == true)
print("Passed activity, timeout, report filtering and reassembly checks")
