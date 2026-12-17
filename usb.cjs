const hid = require('/Applications/input.app/Contents/Resources/app.asar.unpacked/node_modules/node-hid/prebuilds/HID-darwin-arm64/node-napi-v4.node')
const targets = hid.devices(0x303a,0x8296).filter(x=>x.usagePage===65280 && x.usage===1 && x.product==='knob1')
if(targets.length!==1) throw Error('Expected one Knob1')
const dev = new hid.HID(targets[0].path,{nonExclusive:true})
let id=7300+Math.floor(Math.random()*1500)
function rpc(method,params=null){
 const data=Buffer.from(JSON.stringify({method,params,id:++id}))
 for(let pos=0;pos<data.length;pos+=61){
  const p=Buffer.alloc(64),part=data.subarray(pos,pos+61)
  p.set([6,2,part.length]);p.set(part,3);dev.write([...p])
 }
 let rx='', end=Date.now()+2100
 while(Date.now()<end){
  const b=Buffer.from(dev.readTimeout(150))
  if(b[0]!==6||b[1]!==2)continue
  rx+=b.subarray(3,3+b[2]).toString()
  while(rx.includes('\n')){
   const i=rx.indexOf('\n'),line=rx.slice(0,i);rx=rx.slice(i+1)
   let msg;try{msg=JSON.parse(line)}catch{continue}
   if(msg.id!==id)continue
   if(msg.error)throw Error(method+' '+JSON.stringify(msg.error))
   return msg.result
  }
 }
 throw Error('Timeout '+method)
}
function read(file){
 const chunks=[]
 let offset=0
 do{
  const {data,total_size}=rpc('fs.readbin',{file,offset,len:3072})
  const bytes=Buffer.from(data,'base64')
  if(!bytes.length||offset+bytes.length>total_size||total_size>32768)throw Error('Incomplete read '+file)
  chunks.push(bytes)
  offset+=bytes.length
  if(offset===total_size)return Buffer.concat(chunks)
 }while(offset<32768)
 throw Error('Read limit exceeded')
}
module.exports={rpc,read,close:()=>dev.close()}
