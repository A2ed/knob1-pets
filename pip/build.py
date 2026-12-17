"""Compile layered pixel rectangles to a single small Knob1 script."""
from pathlib import Path
folder=Path(__file__).parent
# Color, x, y, width, height in logical pixels, back to front.
art={
 'tail': 'a4 0 3 9;d4 0 3 2;b4 4 3 1;b4 7 3 2;b0 8 6 2',
 'body': 'b1 0 15 10;a0 2 17 6;m3 1 11 8;t2 1 13 2;g3 1 11 1;y7 2 3 2;m2 8 4 2;m11 8 4 2',
 'head': 'd2 0 2 6;d19 0 2 6;a2 1 3 5;a18 1 3 5;a2 2 4 4;a17 2 4 4;p3 3 2 3;p18 3 2 3;d6 3 11 2;a2 5 19 11;a1 7 21 8;a0 10 23 4;a4 16 15 1;b8 4 1 3;b11 4 1 4;b14 4 1 3;b1 9 2 1;b20 9 2 1;p3 12 2 1;p18 12 2 1;m8 12 7 6;m6 14 11 3;m4 14 15 2;c11 12 1 1;k11 13 1 1;k9 14 2 1;k12 14 2 1;m0 13 3 1;m20 13 3 1',
 'awake': 'k0 0 3 3;k1 3 1 1;w0 0 1 1',
 'shut': 'k0 1 3 1',
 'joy': 'k0 1 1 1;k1 0 1 1;k2 1 1 1',
 'cross': 'k0 0 1 1;k2 0 1 1;k1 1 1 1;k0 2 1 1;k2 2 1 1',
 'paw': 'm1 0 2 3;m0 1 4 2;d1 2 2 1',
 'arm': 'a1 2 3 6;m0 0 4 3;p1 1 2 1',
 'pc': 'h1 0 17 10;s2 1 15 8;u0 9 19 1;i6 3 1 1;i7 4 1 1;i6 5 1 1;i9 5 4 1',
 'offline': 'u2 3 7 1;u1 4 1 3;u9 4 1 3;u3 4 1 3;u7 4 1 3',
 'work': 'i2 1 1 1;i1 2 1 1;i0 3 1 1;i1 4 1 1;i2 5 1 1;i6 0 1 2;i5 2 1 3;i4 5 1 2;i8 1 1 1;i9 2 1 1;i10 3 1 1;i9 4 1 1;i8 5 1 1',
 'review': 'y0 0 11 7;m1 1 9 5;y1 2 2 1;y3 3 2 1;y5 4 1 1;y6 3 2 1;y8 2 2 1;r10 0 2 2',
 'done': 'r2 0 3 5;r6 0 3 5;r1 1 9 4;r3 5 5 1;r4 6 3 1;r5 7 1 1;p2 1 2 1',
 'idle': 'y4 0 4 1;y3 1 2 5;y2 2 2 3;y4 5 4 2;y7 4 2 2',
 'error': 'r5 0 1 8;r4 1 3 7;r3 3 5 5;r2 5 7 3;r1 7 9 1;w5 2 1 3;w5 6 1 1',
}
def pack(description):
    encoded=''
    for rect in description.split(';'):
        x,y,w,h=map(int,rect[1:].split())
        encoded+=rect[0]+''.join(chr(65+n) for n in (x,y,w,h))
    return repr(encoded)
sprites='\n'.join(k+'='+pack(v) for k,v in art.items())
source=(folder/'runtime.txt').read_text().replace('# SPRITES',sprites)
(folder/'app.py').write_text(source)
