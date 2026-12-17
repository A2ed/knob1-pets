# /// script
# dependencies = ["pillow>=11"]
# ///
import runpy,sys
from types import SimpleNamespace
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from unittest.mock import Mock

class Tile:
    def __init__(self,parent): self.w=self.h=0
    def remove_style_all(self): pass
    def set_size(self,w,h): self.w,self.h=w,h
    def set_style_bg_opa(self,a,selector): assert a==255
    def set_style_bg_color(self,c,selector): self.c='#%06x'%c
    def align(self,alignment,x,y):
        self.x,self.y=50+x-self.w//2,155+y-self.h//2

folder=Path(__file__).parent
clock=0
handlers={}
lv=Mock()
lv.obj=Tile
lv.color_hex=lambda c:c
sys.modules['lvgl']=lv
sys.modules['wlsdk']=SimpleNamespace(time=SimpleNamespace(get_elapsed=lambda:clock),rpc=SimpleNamespace(register=handlers.__setitem__))
mod=runpy.run_path(str(folder/'app.py'),{'lv_root':Mock()})
mod['start']()
data=mod['paint'].__globals__
assert 'zuzu.ready' in handlers
sheets=[]
for i in range(24):
    clock=i/5
    sheet=Image.new('RGB',(656,326),'#19233A')
    for j,s in enumerate(['working','waiting','done','idle','error','offline']):
        handlers['codex.status'](None,{'state':s})
        mod['update']()
        assert not data['fault'],data['fault']
        frame=Image.new('RGB',(100,310),'#080f21')
        pen=ImageDraw.Draw(frame)
        for o in data['pool']:
            if o.w and o.h:
                assert 0<=o.x<=100-o.w and 0<=o.y<=310-o.h
                pen.rectangle((o.x,o.y,o.x+o.w-1,o.y+o.h-1),fill=o.c)
        label=lv.label.return_value
        title=label.set_text.call_args.args[0]
        pen.text((50,244),title,anchor='mm',fill='#%06x'%label.set_style_text_color.call_args.args[0],font=ImageFont.load_default(size=16))
        sheet.paste(frame,(8+108*j,8))
    sheets.append(sheet.resize((1312,652),Image.Resampling.NEAREST))
handlers['codex.status'](None,{'state':'working'})
clock+=31
mod['update']()
lv.label.return_value.set_text.assert_called_with('Offline')
for j in range(6):
    assert len({im.crop((16+216*j,16,216+216*j,636)).tobytes() for im in sheets})>2
print('PASS: 144 frames, bounds, timeout, max tiles',len(data['pool']))
sheets[3].save(folder/'poses.png')
sheets[0].save(folder/'Zuzu.gif',save_all=True,append_images=sheets[1:],duration=200,loop=0,disposal=1)
# Exercise the exact path that previously contained a slice, including clipping.
for message in ('draw method unavailable', ''):
    data['fault']=''
    data['paint']=Mock(side_effect=RuntimeError(message))
    handlers['codex.status'](None,{'state':'idle'})
    mod['update']()
    label.set_text.assert_called_with('(o.o)\nIdle\n'+(message or 'Draw error')[:12])
print('PASS: fallback status and bounded error string')
