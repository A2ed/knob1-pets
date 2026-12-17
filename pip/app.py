import lvgl as lv
import wlsdk
tail='aEADJdEADCbEEDBbEHDCbAIGC'
body='bBAPKaACRGmDBLItCBNCgDBLByHCDCmCIECmLIEC'
head='dCACGdTACGaCBDFaSBDFaCCEEaRCEEpDDCDpSDCDdGDLCaCFTLaBHVIaAKXEaEQPBbIEBDbLEBEbOEBDbBJCBbUJCBpDMCBpSMCBmIMHGmGOLDmEOPCcLMBBkLNBBkJOCBkMOCBmANDBmUNDB'
awake='kAADDkBDBBwAABB'
shut='kABDB'
joy='kABBBkBABBkCBBB'
cross='kAABBkCABBkBBBBkACBBkCCBB'
paw='mBACDmABECdBCCB'
arm='aBCDGmAAEDpBBCB'
pc='hBARKsCBPIuAJTBiGDBBiHEBBiGFBBiJFEB'
offline='uCDHBuBEBDuJEBDuDEBDuHEBD'
work='iCBBBiBCBBiADBBiBEBBiCFBBiGABCiFCBDiEFBCiIBBBiJCBBiKDBBiJEBBiIFBB'
review='yAALHmBBJFyBCCByDDCByFEBByGDCByICCBrKACC'
done='rCADFrGADFrBBJErDFFBrEGDBrFHBBpCBCB'
idle='yEAEByDBCFyCCCDyEFECyHECC'
error='rFABIrEBDHrDDFFrCFHDrBHJBwFCBDwFGBB'
names='offline working waiting done idle error'.split()
words='Offline Working Review Done Idle Error'.split()
icons=(offline,work,review,done,idle,error)
colors=(0x90A8C9,0x67D9FF,0xFFD556,0x4FF0CB,0xAE9CFF,0xFF536C)
inks=dict(zip('abdmptgykwhisurc',(0xFFAB48,0xFF762E,0xFFE090,0xFFF3D3,0xFF8381,0x188F9C,0x4FF0CB,0xFFD556,0x161732,0xFFFFFF,0xD2EDFF,0x67D9FF,0x416084,0x90A8C9,0xFF536C,0xC34327)))
seen=-60
state=0
frame=-1
pool=[]
fault=''

def put(pic,x,y):
 global n
 for j in range(0,len(pic),5):
  if n==len(pool):
   o=lv.obj(lv_root)
   o.remove_style_all()
   o.set_style_bg_opa(255,0)
   pool.append(o)
  o=pool[n]
  n+=1
  w=(ord(pic[j+3])-65)*3
  h=(ord(pic[j+4])-65)*3
  a=(x+ord(pic[j+1])-81)*3
  b=(y+ord(pic[j+2])-93)*3
  o.set_size(w,h)
  o.set_style_bg_color(lv.color_hex(inks[pic[j]]),0)
  o.align(lv.ALIGN.CENTER,a+w//2,b+h//2-20)

def paint(s,t):
 global n
 n=0
 put(icons[s],10,6+t//3%2)
 b=41
 if s==3:
  b-=(0,2,5,6,5,2,0,0)[t%8]
 x=4
 if s==5:
  x+=t%3-1
 y=b-16+t//4%2
 eye=awake
 if s==3:
  eye=joy
 elif s==5:
  eye=cross
 elif s==4 or s==0:
  eye=shut
  y+=2
 elif t%22==18:
  eye=shut
 put(tail,22,b-1+t//3%2)
 put(body,7,b)
 put(head,x,y)
 put(eye,x+5,y+9)
 put(eye,x+15,y+9)
 if s==1:
  put(pc,6,43)
  put(paw,5,42+t%2*2)
  put(paw,22,44-t%2*2)
 elif s==2 or s==3:
  put(arm,24,b-3-t%3)
  if s==3:
   put(arm,3,b-4)
 while n<len(pool):
  pool[n].set_size(0,0)
  n+=1

def receive(ctx,p):
 global seen,state,frame
 if isinstance(p,dict) and p.get('state') in names:
  state=names.index(p['state'])
  seen=wlsdk.time.get_elapsed()
  frame=-1

def start():
 global label,frame,pool,fault
 pool=[]
 fault=''
 frame=-1
 lv_root.set_style_bg_color(lv.color_hex(0x080F21),0)
 label=lv.label(lv_root)
 update()
 if not fault:
  wlsdk.rpc.register('pip.ready',receive)

def update():
 global frame,fault
 now=wlsdk.time.get_elapsed()
 t=int(now*5)
 if frame==t:
  return
 frame=t
 s=state
 if now-seen>=30:
  s=0
 if not fault:
  try:
   paint(s,t)
  except Exception as e:
   for c in str(e) or 'Draw error':
    fault+=c
    if len(fault)>=12:
     break
 title=words[s]
 if fault:
  title='=^.^=\n'+title+'\n'+fault
 label.set_text(title)
 label.set_style_text_color(lv.color_hex(colors[s]),0)
 label.align(lv.ALIGN.CENTER,0,89)

def end():
 global seen
 seen=-60

wlsdk.rpc.register('codex.status',receive)
