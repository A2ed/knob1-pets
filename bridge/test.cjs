'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {observe,summarize}=require('./activity.cjs')
const {display}=require('./keyboard.cjs')

test('read-only watcher tracks new turns, completion and unread replies without reading messages', t=>{
  const root=mkdtempSync(join(tmpdir(),'knob-test-'))
  const db=new DatabaseSync(join(root,'state_5.sqlite'))
  const h=new DatabaseSync(join(root,'thread_history_1.sqlite'))
  db.exec(`CREATE TABLE threads(id,thread_source,originator,archived,updated_at);
    CREATE TABLE thread_read_receipts(thread_id,first_unread_turn,last_published_turn);
    INSERT INTO threads VALUES ('a','user','Codex Desktop',0,9999),
      ('b','guardian_review','Codex Desktop',0,9999),('c','user','Codex Desktop',1,9999);`)
  h.exec(`CREATE TABLE thread_turns(thread_id,turn_id,rollout_ordinal,status,started_at,completed_at);
    INSERT INTO thread_turns VALUES ('b','2',1,'inProgress',9999,null),('c','3',1,'inProgress',9999,null);`)
  const x=observe(root)
  t.after(()=>{x.close();db.close();h.close();rmSync(root,{recursive:true})})
  assert.equal(x.read(10000),'idle')
  h.exec("INSERT INTO thread_turns VALUES ('a','1',1,'inProgress',9999,null)")
  assert.equal(x.read(10000),'working')
  h.exec("UPDATE thread_turns SET status='completed',completed_at=10001 WHERE turn_id='1'")
  assert.equal(x.read(10010),'done')
  assert.equal(x.read(10021),'idle')
  db.exec("INSERT INTO thread_read_receipts VALUES ('a','1','1')")
  assert.equal(x.read(10022),'waiting')
  assert.equal(x.read(10601),'idle')
  h.exec("INSERT INTO thread_turns VALUES ('a','4',2,'failed',10023,10024)")
  assert.equal(x.read(10025),'error')
  assert.equal(x.read(10084),'idle')
})
test('concurrency, stale work and cancellations',()=>{
  const running={status:'inProgress',updated:4999,at:4900}
  assert.equal(summarize([running,{status:'completed',at:5000}],5001),'working')
  assert.equal(summarize([running],7000),'idle')
  assert.equal(summarize([{status:'interrupted',at:4999}],5000),'idle')
})

function device(screen='local.codex.status',pid=22,others=[]){
  const messages=[],rx=[]
  let text='', closed=false
  const hid={
    devices:()=>[{usage:1,usagePage:65280,product:'knob1',path:'vendor'},
                 {usage:6,usagePage:1,product:'knob1',path:'typing'}],
    HID:class {
      constructor(path,opts){assert.equal(path,'vendor');assert.ok(opts.nonExclusive)}
      close(){closed=true}
      readTimeout(){return rx.shift()??[]}
      write(p){
        assert.equal(p.length,64)
        assert.deepEqual(p.slice(0,2),[6,2])
        text+=Buffer.from(p.slice(3,3+p[2])).toString()
        let msg
        try{msg=JSON.parse(text)}catch{return 64}
        text=''
        messages.push(msg)
        if(msg.method.startsWith('wlsdk.'))return 64
        const result=msg.method==='ui.active_screen'?{bundle:screen}:{processes:[...others,{bundle:screen,id:pid}]}
        const bytes=Buffer.from(JSON.stringify({...msg,result})+'\n')
        for(let i=0;i<bytes.length;i+=61){
          const part=bytes.subarray(i,i+61)
          rx.push([6,2,part.length,...part])
        }
        return 64
      }
    }
  }
  return {hid,messages,closed:()=>closed}
}
test('each update addresses the current process and sends only an allowed state',()=>{
  for (const [pid,state] of ['working','waiting','done','error','idle'].entries()){
    const d=device(undefined,pid+2)
    assert.equal(display(state,d.hid),'sent')
    assert.deepEqual(d.messages.map(m=>m.method),['ui.active_screen','appmgr.proclist','wlsdk.'+(pid+2)+'.codex.status'])
    assert.deepEqual(d.messages[2].params,{state})
    assert.ok(d.closed())
  }
})
test('no status sent to Home, missing app, ambiguous devices or invalid state',()=>{
  const home=device('cc.worklouder.home')
  assert.equal(display('done',home.hid),'other screen')
  assert.equal(home.messages.length,1)
  assert.equal(display('idle',device(undefined,null).hid),'loading')
  assert.equal(display('idle',{devices:()=>[]}),'disconnected')
  assert.equal(display('idle',{devices:()=>[...home.hid.devices(),...home.hid.devices()]}),'multiple devices')
  assert.throws(()=>display('task text',home.hid))
})
test('switching pets routes only to the selected process, even if both are loaded',()=>{
  const pets=['local.codex.status','local.codex.zuzu']
  for(const [i,pet] of pets.entries()){
    const d=device(pet,i+3,[{bundle:pets[1-i],id:44}])
    assert.equal(display('working',d.hid),'sent')
    assert.deepEqual(d.messages.map(m=>m.method),['ui.active_screen','appmgr.proclist','wlsdk.'+(i+3)+'.codex.status'])
  }
  const unknown=device('local.codex.other')
  assert.equal(display('idle',unknown.hid),'other screen')
  assert.equal(unknown.messages.length,1)
})
test('Bluetooth vendor reports tolerate interleaved non-vendor traffic and reconnects',()=>{
  const d=device('local.codex.zuzu',14)
  const usb=d.hid.devices()[0]
  const ble={...usb,product:'knob1 #1'}
  const keys={...ble,usagePage:1,usage:6}
  let reports=[keys]
  d.hid.devices=()=>reports
  const original=d.hid.HID
  d.hid.HID=class extends original {
    skip=true
    readTimeout(){
      this.skip=!this.skip
      return this.skip ? super.readTimeout() : [1,0,0]
    }
  }
  assert.equal(display('working',d.hid),'disconnected')
  reports=[keys,ble]
  assert.equal(display('working',d.hid),'sent')
  assert.equal(d.messages[2].method,'wlsdk.14.codex.status')
  reports=[usb,ble]
  assert.equal(display('idle',d.hid),'multiple devices')
  reports=[{...ble,product:'knob1 #2'}]
  assert.equal(display('idle',d.hid),'sent')
  reports=[usb]
  assert.equal(display('done',d.hid),'sent')
})
