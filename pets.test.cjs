const test = require('node:test')
const assert = require('node:assert/strict')
const {configure} = require('./pets.cjs')
function keyboard() {
  const home = 'cc.worklouder.home'
  const slots = [{bundle:home,name:'Home'},{bundle:'cc.worklouder.timer',name:'Timer'}]
  const files = {'applist.json':Buffer.from(JSON.stringify({slots}))}
  const pending = {}
  const mock = { files, screen:home, version:'0.6.0', writes:0, backups:[],
    read: file => files[file],
    rpc(method, p) {
      switch (method) {
        case 'device.status': return {version:mock.version}
        case 'ui.active_screen': return {bundle:mock.screen}
        case 'appmgr.list_active': return mock.reject ? slots : JSON.parse(files['applist.json']).slots
        case 'appmgr.list_installed': return Object.keys(files).filter(k=>k.endsWith('manifest.json')).map(k=>JSON.parse(files[k]))
        case 'fs.list': return Object.keys(files).map(name=>({name}))
        case 'fs.txbegin': return {tx:1}
        case 'fs.writebin':
          mock.writes++
          pending[p.file] = Buffer.from(p.data,'base64')
          return {offset:0,bytes_written:pending[p.file].length}
        case 'fs.txcommit': return Object.assign(files,pending)
        default: throw Error(method)
      }
    },
    run: (action,pet) => configure(mock, action, pet, bytes=>mock.backups.push(bytes), ()=>{})
  }
  return mock
}
test('both pets, repeated install, disable and re-enable',()=>{
  const k=keyboard()
  assert.match(k.run('install','pip'), /Home, Timer, Codex$/)
  assert.match(k.run('install','zuzu'), /Home, Timer, Codex, Zuzu$/)
  k.run('install','pip')
  assert.equal(k.writes,6)
  assert.match(k.run('disable','pip'), /Home, Timer, Zuzu$/)
  assert.match(k.run('install','pip'), /Home, Timer, Zuzu, Codex$/)
  assert.equal(k.writes,8)
})
test('guard firmware, active screen and unknown files',()=>{
  for(const change of [k=>k.version='0.4.1', k=>k.screen='other', k=>k.files['apps/local.codex.status/app.py']=Buffer.from('other')]){
    const k=keyboard()
    change(k)
    assert.throws(()=>k.run('install','pip'))
    assert.equal(k.writes,0)
  }
})
test('restore original dial list on failed activation',()=>{
  const k=keyboard()
  k.reject=true
  assert.throws(()=>k.run('install','zuzu'))
  assert.deepEqual(k.files['applist.json'],k.backups[0])
})
