'use strict'
const { DatabaseSync } = require('node:sqlite')
const { join } = require('node:path')
const { homedir } = require('node:os')

// Read only lifecycle metadata. Do not query messages, titles, paths or tool content.
function observe(root = join(homedir(), '.codex')) {
  const dbs = []
  function open(name) {
    const db = new DatabaseSync(join(root, name), {readOnly:true, timeout:250})
    dbs.push(db)
    db.exec('PRAGMA query_only=ON')
    return db
  }
  function close() { for (const db of dbs) if (db.isOpen) db.close() }
  try {
    const state = open('state_5.sqlite')
    const history = open('thread_history_1.sqlite')
    const threads = state.prepare(`
      SELECT t.id, t.updated_at, r.first_unread_turn, r.last_published_turn
      FROM threads t LEFT JOIN thread_read_receipts r ON t.id=r.thread_id
      WHERE t.thread_source='user' AND t.originator='Codex Desktop'
        AND t.archived=0 AND t.updated_at >= ?`)
    const latest = history.prepare(`
      SELECT turn_id, status, started_at, completed_at FROM thread_turns
      WHERE thread_id=? ORDER BY rollout_ordinal DESC LIMIT 1`)
    return {
      read(now) {
        const rows = []
        for (const t of threads.all(now-1800)) {
          const turn = latest.get(t.id)
          if (!turn) continue
          rows.push({status:turn.status, at:turn.completed_at ?? turn.started_at,
            updated:t.updated_at, unread:!!t.first_unread_turn && t.last_published_turn===turn.turn_id})
        }
        return summarize(rows, now)
      }, close
    }
  } catch(e) { close(); throw e }
}

function summarize(rows, now) {
  // Ignore abandoned inProgress rows. One completed chat cannot mask another running chat.
  if (rows.some(t => t.status==='inProgress' && now-t.updated < 1800)) return 'working'
  const last = rows.filter(t=>t.at && t.at<=now+5).sort((a,b)=>b.at-a.at)[0]
  if (last?.status==='failed' && now-last.at<60) return 'error'
  if (last?.status==='completed' && now-last.at<20) return 'done'
  if (rows.some(t=>t.status==='completed' && t.unread && now-t.at<600)) return 'waiting'
  return 'idle'
}
module.exports={observe,summarize}
