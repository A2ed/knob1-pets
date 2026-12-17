import lvgl as lv
import wlsdk
head='aIAKCaFBQDaDCUDaBEYKaAH[FaDOUCaGQOBgDEUKgFCQNgIBKPgCGWFmHCGBmFDCBpCMEBpUMEBkLMBBkOMBBkMNCB'
eye='kCAEJkBBGHkACIFvCHEBiEGCBwBCDCwCBBEwGFBB'
wink='kBEGBkCFEB'
happy='kBECCkDDCBkFECC'
worry='kBDCCkDFCBkFDCC'
stalk='aBBBFgAADCmBABB'
suit='vBAOGhCAMFiGCEC'
ship='vEBWFvHFQClBB]DhDAYClAC_BkEDWCiGDDBiVDDB'
hand='aBBECgAAFCmBACB'
wave='aADDFgBADEgABFCmBACB'
offline='uDAFBuHBCCuFDDBuFEBBuFGBB'
work='iBABBiCBBBiDCBBiCDBBiBEBBiGEFB'
review='yAALHwBBJFyBCCByDDCByFEBByGDCByICCBrKACC'
done='rCADFrGADFrBBJErDFFBrEGDBrFHBBpCBCB'
planet='vEAFIlDBHFhFBCByAFEByDEFByHDEByKCDB'
error='rFABIrEBDHrDDFFrCFHDrBHJBwFCBDwFGBB'
light='yAACB'
spark='hBABDhABDB'
names='offline working waiting done idle error'.split()
words='Offline Working Review Done Idle Error'.split()
icons=(offline,work,review,done,planet,error)
colors=(0x90A8C9,0x67D9FF,0xFFD556,0x4FF0CB,0xAE9CFF,0xFF536C)
inks=dict(zip('agmpkivwlhyru',(0x50C766,0x9BF657,0xE0FFA4,0xFF92A9,0x10102D,0x53E7FA,0x6752BF,0xFFFFFF,0xAA93FF,0xE2DBFF,0xFFDE66,0xFF517C,0x90A8C9)))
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
 b=44+t//3%2
 if s==3:
  b-=(0,2,4,5,4,2,0,0)[t%8]
 x=3
 if s==5:
  x+=t%3-1
 y=b-20+t//4%2
 face=eye
 if s==0 or t%23==18:
  face=wink
 elif s==3 and t%8<4:
  face=happy
 elif s==5:
  face=worry
 put(spark,2+t//5%2*24,14-t//5%2*10)
 put(suit,8,b-5)
 put(stalk,x+4,y-4)
 put(stalk,x+19,y-4)
 put(head,x,y)
 put(face,x+3,y+4)
 put(face,x+15,y+4)
 put(ship,1,b)
 put(light,11+t%5*2,b+3)
 if s==2 or s==3:
  put(wave,26,b-6-t%3)
 else:
  put(hand,21,b-2+s%2*t%2)
 if s==3:
  put(wave,1,b-7)
 else:
  put(hand,6,b-1-s%2*t%2)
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
  wlsdk.rpc.register('zuzu.ready',receive)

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
  title='(o.o)\n'+title+'\n'+fault
 label.set_text(title)
 label.set_style_text_color(lv.color_hex(colors[s]),0)
 label.align(lv.ALIGN.CENTER,0,89)

def end():
 global seen
 seen=-60

wlsdk.rpc.register('codex.status',receive)
