'use strict'
const pets = new Set(['local.codex.status','local.codex.zuzu'])
const states = new Set(['idle','working','waiting','done','error'])
const binding = '/Applications/input.app/Contents/Resources/app.asar.unpacked/node_modules/node-hid/prebuilds/HID-darwin-arm64/node-napi-v4.node'

// Reopen nonexclusively for each check. BLE shares a path with typing. Ignore all reports except vendor channel 6/2.
function display(state, hid=require(binding)) {
  if (!states.has(state)) throw Error('Invalid state')
  const devices=hid.devices(0x303a,0x8296).filter(d =>
    d.usagePage===0xff00 && d.usage===1 && /^knob1(?: #[1-9][0-9]*)?$/.test(d.product))
  if (devices.length!==1) return devices.length ? 'multiple devices' : 'disconnected'
  const dev=new hid.HID(devices[0].path,{nonExclusive:true})
  let id=10000+Math.floor(Math.random()*40000)
  function send(method, params=null) {
    const bytes=Buffer.from(JSON.stringify({method,params,id:++id}))
    for(let i=0;i<bytes.length;i+=61) {
      const part=bytes.subarray(i,i+61)
      const packet=Buffer.alloc(64)
      packet.set([6,2,part.length])
      packet.set(part,3)
      if (dev.write([...packet])<0) throw Error('HID write failed')
    }
  }
  function query(method) {
    send(method)
    const deadline=Date.now()+(devices[0].product==='knob1' ? 800 : 2000)
    let pending=''
    while (Date.now()<deadline) {
      const packet=dev.readTimeout(80)
      if (packet[0]!==6 || packet[1]!==2 || packet[2]>61 || packet.length<3+packet[2]) continue
      pending+=Buffer.from(packet.slice(3,3+packet[2])).toString()
      const lines=pending.split('\n')
      pending=lines.pop()
      for(const line of lines) {
        let response
        try { response=JSON.parse(line) } catch { continue }
        if(response.id!==id || response.method!==method) continue
        if(response.error) throw Error('HID query failed')
        return response.result
      }
    }
    throw Error('HID timeout')
  }
  try {
    const bundle=query('ui.active_screen')?.bundle
    if (!pets.has(bundle)) return 'other screen'
    const pid=query('appmgr.proclist')?.processes?.find(p=>p.bundle===bundle)?.id
    if (!Number.isSafeInteger(pid) || pid<0) return 'loading'
    // The installed callback is one-way. Do not wait for a reply.
    send('wlsdk.'+pid+'.codex.status',{state})
    return 'sent'
  } finally { dev.close() }
}
module.exports={display}
