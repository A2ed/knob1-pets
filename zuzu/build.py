"""Make Zuzu's compact sprites. Each rectangle is ink, left, top, width, height."""
from pathlib import Path
folder = Path(__file__).parent
art = {
 'head': 'a8 0 10 2;a5 1 16 3;a3 2 20 3;a1 4 24 10;a0 7 26 5;a3 14 20 2;a6 16 14 1;g3 4 20 10;g5 2 16 13;g8 1 10 15;g2 6 22 5;m7 2 6 1;m5 3 2 1;p2 12 4 1;p20 12 4 1;k11 12 1 1;k14 12 1 1;k12 13 2 1',
 'eye': 'k2 0 4 9;k1 1 6 7;k0 2 8 5;v2 7 4 1;i4 6 2 1;w1 2 3 2;w2 1 1 4;w6 5 1 1',
 'wink': 'k1 4 6 1;k2 5 4 1',
 'happy': 'k1 4 2 2;k3 3 2 1;k5 4 2 2',
 'worry': 'k1 3 2 2;k3 5 2 1;k5 3 2 2',
 'stalk': 'a1 1 1 5;g0 0 3 2;m1 0 1 1',
 'suit': 'v1 0 14 6;h2 0 12 5;i6 2 4 2',
 'ship': 'v4 1 22 5;v7 5 16 2;l1 1 28 3;h3 0 24 2;l0 2 30 1;k4 3 22 2;i6 3 3 1;i21 3 3 1',
 'hand': 'a1 1 4 2;g0 0 5 2;m1 0 2 1',
 'wave': 'a0 3 3 5;g1 0 3 4;g0 1 5 2;m1 0 2 1',
 'offline': 'u3 0 5 1;u7 1 2 2;u5 3 3 1;u5 4 1 1;u5 6 1 1',
 'work': 'i1 0 1 1;i2 1 1 1;i3 2 1 1;i2 3 1 1;i1 4 1 1;i6 4 5 1',
 'review': 'y0 0 11 7;w1 1 9 5;y1 2 2 1;y3 3 2 1;y5 4 1 1;y6 3 2 1;y8 2 2 1;r10 0 2 2',
 'done': 'r2 0 3 5;r6 0 3 5;r1 1 9 4;r3 5 5 1;r4 6 3 1;r5 7 1 1;p2 1 2 1',
 'planet': 'v4 0 5 8;l3 1 7 5;h5 1 2 1;y0 5 4 1;y3 4 5 1;y7 3 4 1;y10 2 3 1',
 'error': 'r5 0 1 8;r4 1 3 7;r3 3 5 5;r2 5 7 3;r1 7 9 1;w5 2 1 3;w5 6 1 1',
 'light': 'y0 0 2 1',
 'spark': 'h1 0 1 3;h0 1 3 1',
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
