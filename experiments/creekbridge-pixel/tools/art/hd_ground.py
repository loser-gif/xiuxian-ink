"""Paint the village ground albedo in world coordinates (Pillow and NumPy)."""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
X0, Z0, W, H = -256, -180, 1536, 1000
rng = random.Random(92061)
nr = np.random.default_rng(6805)
x, z = np.meshgrid(np.arange(X0, X0 + W), np.arange(Z0, Z0 + H))
rows = [(0,630,15),(90,630,19),(138,652,24),(186,681,32),(236,663,45),
        (278,629,55),(320,620,53),(365,619,49),(401,624,52),(449,599,60),
        (492,565,62),(536,571,65),(582,588,73),(640,575,86)]


def banks(y):
    yy = min(640, max(0, y))
    i = 1
    while i < len(rows)-1 and yy > rows[i][0]:
        i += 1
    a,b = rows[i-1],rows[i]
    t=(yy-a[0])/(b[0]-a[0]); t=t*t*(3-2*t)
    center = a[1]+(b[1]-a[1])*t
    half = (a[2]+(b[2]-a[2])*t)*(.06+.94*max(0,min(1,(yy-123)/59)))
    return center-half+1.8*math.sin(yy*.13)+math.sin(yy*.28), center+half+2*math.sin(yy*.09+.4)


def noise(cols, rows):
    seeds = nr.integers(0, 256, (rows,cols), dtype=np.uint8)
    return np.asarray(Image.fromarray(seeds).resize((W,H),Image.Resampling.BICUBIC), dtype=np.float32)/255.


def mask(c, d):
    return np.clip((c-d[0])/(d[1]-d[0]),0,1)

macro, local, grain = noise(33,23), noise(132,83), noise(570,330)
b=np.array([banks(yy) for yy in range(Z0,Z0+H)])
shore=np.maximum(b[:,0,None]-x,x-b[:,1,None])
moist=1-mask(shore,(-6,53))
drift=.45*np.sin(x*.004+z*.008)+.25*np.sin(z*.018-x*.013)
green = np.clip(.46*macro+.22*local+.18*grain+.13*drift+.10,.02,1)
under=1-mask(shore,(-21,0))
colour=np.array([52,82,63])[None,None,:]+green[:,:,None]*np.array([99,88,32])
colour+=moist[:,:,None]*np.array([-15,-10,5])
# Stones visible through the translucent margins and beneath the clear central flow.
bed=np.array([64,100,91])+(.53*local+.32*macro+.15*grain)[:,:,None]*np.array([57,48,25])
colour=colour*(1-under[:,:,None])+bed*under[:,:,None]
colour+=(grain[:,:,None]-.5)*7
im=Image.fromarray(np.uint8(np.clip(colour,0,255)))
d=ImageDraw.Draw(im)
def p(x,z): return int(round(x-X0)),int(round(z-Z0))
def poly(points,fill): d.polygon([p(*a) for a in points],fill=fill)
def line(points,fill,width=1): d.line([p(*a) for a in points],fill=fill,width=width)
def oval(x,z,rx,rz,fill):
    ax,ay=p(x-rx,z-rz); bx,by=p(x+rx,z+rz); d.ellipse((ax,ay,bx,by),fill=fill)
def tone(rgb,a): return tuple(int(max(0,min(255,v+a))) for v in rgb)
def randompoint():
    return rng.uniform(X0+3,X0+W-4),rng.uniform(Z0+3,Z0+H-4)
def sample(x,z): return im.getpixel(p(x,z))
def path_distance(x,z,points):
    best=1e5
    for a,b in zip(points,points[1:]):
        dx=b[0]-a[0]; dz=b[1]-a[1]
        t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
        best=min(best,math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))
    return best

# Each plant has a clump centre, a cool foot and a sun-facing leaf edge.
for i in range(36500):
    xx,zz=randompoint()
    q=shore[p(xx,zz)[1],p(xx,zz)[0]]
    if q < -8:
        if rng.random()<.38:
            rx=rng.uniform(.6,3.3);rz=rng.uniform(.6,1.7)
            c=rng.choice([(61,92,83),(138,150,119),(98,130,112),(126,146,126)])
            oval(xx,zz,rx,rz,c)
            if rx>1.6:line([(xx-rx+.5,zz),(xx,zz-rz)],tone(c,15))
        continue
    rgb=sample(xx,zz)
    if rng.random()<.19:
        a=rng.uniform(1,4)
        line([(xx-a,zz+1),(xx,zz),(xx+1.7*a,zz-2)],tone(rgb,-12))
        if rng.random()<.6: line([(xx-a*.4,zz),(xx+a*.8,zz-2)],tone(rgb,14))
    else:
        rgb=tone(rgb,rng.uniform(-9,8))
        for j in range(rng.randint(2,5)):
            a=rng.uniform(-2.7,2.7);h=rng.uniform(1.1,3.8)
            line([(xx+1,zz+1),(xx+a,zz-h)],tone(rgb,rng.uniform(-15,15)))
        if rng.random()<.35: d.point(p(xx-1,zz-2),tone(rgb,30))

# Larger wildflower colonies follow gravel clearings, field edges and the shady banks.
flowers=[(465,345,23,7),(537,326,24,11),(745,346,16,11),(842,302,20,8),
         (500,416,31,12),(333,354,17,8),(396,398,19,11),(865,382,34,16),
         (255,405,25,12),(579,302,13,7),(705,424,21,10),(369,468,25,10)]
for cx,cz,rx,rz in flowers:
    colourset=rng.choice([[(203,190,102),(224,206,134)],[(189,193,163),(231,219,176)],
                           [(150,161,181),(183,174,196)],[(205,176,147),(218,189,157)]])
    for k in range(int(rx*rz*.49)):
        a=rng.random()*math.tau;rr=math.sqrt(rng.random())
        xx,zz=cx+math.cos(a)*rr*rx,cz+math.sin(a)*rr*rz
        h=rng.uniform(1.1,3.4)
        line([(xx,zz),(xx+1,zz-h)],rng.choice([(89,117,73),(90,108,62),(100,126,72)]))
        if rng.random()<.51:
            d.point(p(xx+1,zz-h),rng.choice(colourset))

lanes=[
(16,[(0,435),(100,421),(173,397),(238,397),(297,382),(351,382),(418,363),(474,362),(520,371),(566,365),(674,365),(729,357),(772,340),(819,326),(868,331),(940,352),(1040,343)]),
(11,[(433,362),(416,341),(389,318),(372,292),(362,275),(329,267),(270,277),(213,276),(167,292),(120,316),(73,322)]),
(8,[(371,294),(399,288),(434,281),(476,286),(510,301),(544,301)]),
(11,[(474,362),(459,396),(443,417),(426,435),(403,457),(365,478),(345,504),(326,541),(300,579),(269,626)]),
(8,[(238,396),(254,374),(277,360),(312,357)]),
(8,[(733,356),(730,385),(746,415),(775,439),(787,470),(812,500),(853,522),(865,551),(888,575),(908,614)]),
(7,[(830,329),(846,307),(860,279),(853,260),(828,238),(822,203),(798,181)]),
(6,[(172,397),(166,369),(154,350),(137,328),(128,311),(115,290)])]
# Distance field for all lanes blends at forks; a staggered joint pattern covers junctions once.
distance=np.full((H,W),999,dtype=np.float32)
for width,pts in lanes:
    for a,b in zip(pts,pts[1:]):
        dx=b[0]-a[0]; dz=b[1]-a[1]
        xa=max(X0,int(min(a[0],b[0])-width-8)); xb=min(X0+W,int(max(a[0],b[0])+width+9))
        za=max(Z0,int(min(a[1],b[1])-width-8)); zb=min(Z0+H,int(max(a[1],b[1])+width+9))
        sub=np.s_[za-Z0:zb-Z0,xa-X0:xb-X0]; xx,zz=x[sub],z[sub]
        t=np.clip(((xx-a[0])*dx+(zz-a[1])*dz)/(dx*dx+dz*dz),0,1)
        dis=np.hypot(xx-a[0]-t*dx,zz-a[1]-t*dz)-width
        distance[sub]=np.minimum(distance[sub],dis)
# Weathered buff mortar transitions through compacted earth to the meadow.
dust=np.array([114,108,76]) + (macro*.36+local*.22+grain*.42)[:,:,None]*[66,62,47]
scuffed=np.clip(.92-(distance+local*3-1)/4,0,1)*np.clip((shore-1)/3,0,1)
im=Image.fromarray(np.uint8(np.asarray(im)*(1-scuffed[:,:,None])+dust*scuffed[:,:,None]))
d=ImageDraw.Draw(im)
def road(x,z):
    u,v=p(x,z)
    return 0<=u<W and 0<=v<H and distance[v,u]<2 and shore[v,u]>1
for rowz in range(165,677,7):
    xx=-19+rng.uniform(0,13)
    while xx<1060:
        sw=rng.uniform(8,19);zz=rowz+rng.uniform(-1.1,1.2); sh=rng.uniform(4.8,7.6)
        if road(xx+sw*.46,zz+sh*.47):
            shade = rng.choice([(150,151,135),(169,165,144),(158,159,141),(176,170,144),(153,156,141),(182,176,147),(149,151,134)])
            wet=max(0,1-abs(zz-365)/16)*max(0,1-abs(xx-617)/110)
            shade=tone(shade,rng.uniform(-9,7)-12*wet)
            q=[(xx+2,zz+.3),(xx+sw-2.4,zz-.3),(xx+sw,zz+1.7),(xx+sw-1.4,zz+sh-1),
               (xx+sw*.45,zz+sh),(xx+1.7,zz+sh-.6),(xx,zz+sh-2),(xx+.6,zz+1.5)]
            poly(q,tone(shade,-35)); poly([(a,b-.85) for a,b in q],shade)
            line([(xx+.8,zz+1.4),(xx+2.4,zz),(xx+sw*.57,zz-.4)],tone(shade,17))
            if rng.random()<.48:line([(xx+sw*.15,zz+sh*.69),(xx+sw*.45,zz+sh*.58)],tone(shade,rng.uniform(-14,10)))
            if rng.random()<.13:line([(xx+sw*.74,zz),(xx+sw*.60,zz+2),(xx+sw*.66,zz+3.4)],tone(shade,-23))
        xx+=sw+rng.uniform(.4,2)
for i in range(22800):
    xx=rng.random()*1040;zz=159+rng.random()*495;u,v=p(xx,zz)
    delta=distance[v,u]
    if delta<-.4 or delta>8 or shore[v,u]<2:continue
    cr=rng.choice([(137,133,105),(152,147,118),(162,153,128),(113,133,91)])
    oval(xx,zz,rng.uniform(.3,1.6),rng.uniform(.3,.9),cr)
# Doorsteps, herb beds, and courtyards share the road's old slate; plant rows are local.
for cx,cz,w,depth in [(444,277,63,14),(302,350,51,12),(229,259,41,11),(108,424,39,11)]:
    for row in range(3):
        xx=cx-w/2-rng.random()*4
        while xx<cx+w/2:
            sw=rng.uniform(9,17); yy=cz+2+row*depth/3
            base=rng.choice([(147,150,130),(162,161,139),(157,153,132)])
            poly([(xx+1,yy),(xx+sw-1,yy),(xx+sw,yy+depth/3-1),(xx,yy+depth/3)],base)
            line([(xx+1,yy),(xx+sw*.58,yy)],tone(base,18))
            xx+=sw+.9
for cx,cz,w,depth in [(278,469,53,22),(207,292,32,14),(859,408,32,12),(360,225,33,17)]:
    poly([(cx-w/2-1,cz),(cx+w/2,cz-2),(cx+w/2+2,cz+depth),(cx-w/2,cz+depth+2)],(112,105,69))
    for rr in range(0,depth,4):
        line([(cx-w/2+1,cz+rr+2),(cx+w/2-1,cz+rr)],(86,90,57))
        for j in range(0,w-2,3):
            xx=cx-w/2+1+j+rng.random();zz=cz+rr+1-j*.037
            line([(xx-1,zz-1),(xx,zz+1),(xx+2,zz-2)],rng.choice([(119,144,80),(140,151,85),(107,135,68)]))
im.save(ROOT/'assets/hd-ground.webp',quality=90,method=6)
