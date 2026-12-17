'use strict'
const {observe}=require('./activity.cjs')
const {display}=require('./keyboard.cjs')
const fs=require('node:fs')
const path=require('node:path')
const statusFile=path.join(__dirname,'status.json')
let source, lastState, nextSend=0, previousTime=0
const once=process.argv.includes('--once')

function tick() {
  const now=Date.now()
  let state, connection
  try {
    source ??= observe()
    state=source.read(Math.floor(now/1000))
  } catch {
    source?.close()
    source=undefined
    connection='metadata unavailable'
  }
  if (state===lastState && now<nextSend && now>=previousTime) return
  previousTime=now
  if(state) {
    try { connection=display(state) } catch (error) { connection=/not permitted/i.test(error.message) ? 'HID access denied' : 'HID unavailable' }
  }
  lastState=state
  nextSend=now+(connection==='sent' ? 10000 : 4000)
  const status=JSON.stringify({at:new Date(now).toISOString(),state:state??null,connection})
  if (once) { console.log(status); return }
  // One private snapshot, replaced in place. No event history.
  fs.writeFileSync(statusFile+'.tmp',status+'\n',{mode:0o600})
  fs.renameSync(statusFile+'.tmp',statusFile)
}
tick()
if(once) source?.close()
else setInterval(tick,1000)
