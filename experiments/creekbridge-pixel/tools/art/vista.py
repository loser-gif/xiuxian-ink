"""Original painted-in-pixels mountain scenery for the fixed northward view.

The three transparent scenic flats are independent assets. The playable village,
water, sky, flowing fall and drifting fog are composed separately at runtime.
"""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parents[2] / "assets"
W, H = 1792, 330

# Height, left extent, right extent. Coordinates start at a summit's own crown.
PROFILES = {
    "needle": [(0,-.020,.010),(.040,-.06,.030),(.10,-.075,.092),(.19,-.065,.11),
               (.23,-.15,.12),(.35,-.145,.14),(.40,-.22,.18),(.52,-.20,.21),
               (.61,-.38,.24),(.66,-.40,.33),(.78,-.49,.36),(1,-.68,.64)],
    "shoulder": [(0,-.045,.018),(.02,-.090,.070),(.08,-.10,.08),(.11,-.22,.10),
                 (.19,-.24,.16),(.23,-.29,.23),(.32,-.27,.27),(.41,-.44,.28),
                 (.48,-.39,.35),(.59,-.45,.37),(.64,-.52,.44),(.82,-.57,.5),(1,-.70,.66)],
    "blade": [(0,-.012,.015),(.07,-.045,.125),(.085,-.13,.13),(.16,-.12,.19),
              (.29,-.17,.18),(.36,-.20,.28),(.44,-.18,.26),(.55,-.28,.34),
              (.61,-.30,.32),(.72,-.48,.43),(.83,-.46,.45),(1,-.68,.74)],
    "altar": [(0,-.264,.13),(.019,-.30,.18),(.045,-.295,.20),(.065,-.31,.178),
              (.16,-.27,.17),(.21,-.24,.22),(.31,-.20,.20),(.38,-.275,.27),
              (.43,-.29,.29),(.54,-.265,.30),(.60,-.38,.36),(.74,-.43,.36),
              (.80,-.49,.45),(1,-.68,.64)],
    "escarpment":[(0,-.035,.025),(.033,-.14,.04),(.052,-.17,.075),(.11,-.16,.07),
                  (.13,-.29,.12),(.23,-.30,.11),(.26,-.42,.14),(.38,-.425,.15),
                  (.41,-.54,.21),(.48,-.53,.20),(.50,-.65,.26),(.62,-.66,.28),
                  (.64,-.77,.34),(.73,-.73,.34),(.80,-.93,.37),(1,-1.12,.52)],
    "ridge":[(0,-.032,.01),(.046,-.10,.07),(.09,-.14,.11),(.12,-.19,.14),
             (.24,-.30,.21),(.28,-.33,.28),(.36,-.47,.32),(.40,-.46,.36),
             (.49,-.58,.39),(.62,-.68,.52),(.71,-.75,.63),(.8,-.87,.67),(1,-1,.86)]
}
PALETTES = [
    # crevice, granite shade, half-light, sunlit stone, pale atmospheric foot
    ["#75939e","#8aa3a8","#a0b4b1","#c5cbbb","#b7ccbf"],
    ["#365968","#577780","#81978e","#c1c6a6","#9db5a8"],
    ["#264c52","#47716b","#829482","#bac0a0","#829e89"],
]

def rgb(h):
    return np.frombuffer(bytes.fromhex(h[1:]),dtype=np.uint8).astype(float)

def pine(d,x,y,s,rng,depth):
    """Twisted trunk and broad, tapering horizontal foliage shelves."""
    ink,mid,tip=[("#527d7c","#719189","#92a999"),("#345f64","#577b72","#82967b"),
                 ("#224f52","#3c6d61","#739077")][depth]
    h=max(3,round(s*10))
    side=rng.choice([-1,1])
    trunk=[(x,y),(x+side*s,y-h*.46),(x-side*s,y-h*.77),(x+side*s,y-h)]
    d.line(trunk,fill=ink,width=max(1,round(s*.75)))
    for j in range(3):
        yy=y-h*(.42+j*.23)
        extent=s*(6.0-j*1.1)
        xx=x+side*(2.1-j)*s
        outline=[(xx-extent,yy+1),(xx-extent*.77,yy-1),(xx-extent*.15,yy-1.3*s),
                 (xx+extent*.34,yy-2.0*s),(xx+extent,yy-.2*s),(xx+extent*.65,yy+.8*s)]
        d.polygon(outline,fill=ink)
        d.line([outline[1],outline[2],outline[3]],fill=mid,width=max(1,round(s)))
        if s>.8:d.line([outline[2],outline[3]],fill=tip)

def monolith(im,x,top,width,shape,seed,depth,base=H+2):
    rng=random.Random(seed)
    p=np.asarray(PROFILES[shape]).copy()
    if shape!="altar":
        p[1:-1,0]+=np.array([rng.uniform(-.009,.009) for _ in p[1:-1]])
        p[:,1]*=rng.uniform(.9,1.33);p[:,2]*=rng.uniform(.85,1.35)
    yy=np.arange(top,base)
    height=base-top
    v=(yy-top)/height
    slant=(np.sin(v*3.7+seed*.42)-math.sin(seed*.42))*width*.066
    erosion=(np.sin(yy*.24+seed)*1.0+np.sin(yy*.62+seed*.37)*.5+
             np.sin(np.floor(yy/4)*2+seed)*.85)*np.minimum(1,v*18)
    left=x+np.interp(v,p[:,0],p[:,1])*width+slant+erosion
    right=x+np.interp(v,p[:,0],p[:,2])*width+slant+np.roll(erosion,3)
    bx=int(np.floor(left.min()))-1
    ex=int(np.ceil(right.max()))+2
    grid=np.arange(bx,ex)[None,:]
    mask=(grid>=left[:,None]) & (grid<=right[:,None])
    u=(grid-x-slant[:,None])/width
    vv=v[:,None]
    # Angular joints give each outcrop long planes that terminate on separate
    # strata. Short transverse shelves cut across the tall structural fractures.
    anchors=np.linspace(-.85,.85,20)+np.array([rng.uniform(-.026,.026) for _ in range(20)])
    shifts=np.interp(v,[0,.18,.25,.43,.49,.67,.84,1],
                     [rng.uniform(-.018,.018) for _ in range(8)])[:,None]
    vein=u+shifts+.08*vv
    idx=np.clip(np.searchsorted(anchors,vein)-1,0,len(anchors)-2)
    f=(vein-anchors[idx])/(anchors[idx+1]-anchors[idx])
    panel=np.array([rng.uniform(-.19,.19) for _ in anchors])[idx]
    face=.59-u*.83+panel+.09*(1-f)
    ledge=(vv+.045*np.abs(u*2)+shifts*.35)*12.5
    chunks=np.floor(ledge)
    seam=ledge-chunks
    phase=idx*1.78+chunks*2.46+seed
    face+=.08*np.sin(phase)*(seam>.42)+.05*(np.sin(phase)>.1)*(seam<.09)
    face-=.055*(seam>.91)*(np.sin(phase)>.14)
    face=np.floor(np.clip(face,0,.999)*11)/10
    palette=list(map(rgb,PALETTES[depth]))
    stops=[0,.37,.72,1]
    out=np.stack([np.interp(face,stops,[c[k] for c in palette[:4]]) for k in range(3)],axis=-1)
    mist=np.minimum(.64,np.maximum(0,(vv-.39)*.78))[:,:,None]
    out=out*(1-mist)+palette[4]*mist
    data=np.dstack([np.uint8(out),np.uint8(mask)*255])
    layer=Image.fromarray(data,"RGBA")
    details=ImageDraw.Draw(layer)
    for i in range(round(width*1.6)):
        sy=rng.randrange(6,height-2)
        if not right[sy]-left[sy]>4: continue
        sx=rng.uniform(left[sy]+1,right[sy]-1)
        if rng.random()<.59:
            length=rng.choice([2,3,4,7,11,16]) if depth else rng.choice([2,3,5])
            drift=math.sin(seed+int(sx/30))*length*.24
            details.line([(sx-bx,sy),(sx-bx+drift*.4,sy+length*.6),
                          (sx-bx+drift,sy+length)],fill=tuple((out[sy,int(sx)-bx]*.89).astype(int)))
        else:
            col=out[sy,int(sx)-bx]
            l=rng.choice([2,3,5,9]);sx-=bx
            details.line([(sx,sy),(sx+l*.55,sy-1),(sx+l,sy-2)],fill=tuple(np.minimum(255,col*1.08).astype(int)))
    # Clip carved cracks at the edge of stone.
    layer.putalpha(Image.fromarray(np.uint8(mask)*255))
    im.alpha_composite(layer,(bx,top))
    d=ImageDraw.Draw(im)
    for vi in [.065,.20,.39,.62,.75]:
        j=min(len(v)-1,int(vi*height))
        for side in (left,right):
            if rng.random()>.9:continue
            px=int(side[j]); py=top+j
            pine(d,px,py,.31+rng.random()*(.55 if depth==2 else .34),rng,depth)
    if depth and shape in ("escarpment","altar","ridge","shoulder"):
        levels=[.15,.32,.49,.63,.78]
        for vi in sorted(rng.sample(levels,3 if shape=="altar" else 2)):
            j=min(height-1,int((vi+rng.uniform(-.025,.025))*height))
            px=int(left[j])+2;py=top+j
            length=max(6,round((right[j]-left[j])*rng.uniform(.13,.34)))
            pts=[(px-3,py+1),(px+length*.33,py-1),(px+length*.65,py-3),(px+length,py-8)]
            d.line([(a,b+2) for a,b in pts],fill="#7e9384" if depth==1 else "#657f70",width=2)
            d.line(pts,fill="#6a897e" if depth==1 else "#4c7569",width=2)
            for k in range(1+length//12):
                xx=px+int(length*rng.random()**1.8)
                yy=py-int((xx-px)/length*5)
                pine(d,xx,yy,rng.uniform(.45,1.3),rng,depth)
    if depth and shape!="altar":
        for i in range(rng.randint(1,4)):
            xx=x+rng.uniform(-.02,.02)*width
            pine(d,int(xx),top+2,.42+rng.random()*.53,rng,depth)

def temple(im,x,y,scale=1):
    """An eastern gate, a tiered hall and a belfry on the same granite shelf."""
    d=ImageDraw.Draw(im)
    def points(seq):return [(round(x+u*scale),round(y+v*scale)) for u,v in seq]
    def polygon(seq,col):d.polygon(points(seq),fill=col)
    def stroke(seq,col,w=1):d.line(points(seq),fill=col,width=w)
    def roof(cx,yy,w,h):
        polygon([(cx-w,yy-4),(cx-w+2,yy),(cx-w*.48,yy-.6),(cx-2,yy-h),
                 (cx+2,yy-h),(cx+w*.6,yy-1),(cx+w,yy-4),(cx+w-1,yy+1),
                 (cx+w*.55,yy+2),(cx-w*.65,yy+2)],"#35545b")
        stroke([(cx-w,yy-4),(cx-w+2,yy-1),(cx-w*.48,yy-1.5),(cx-2,yy-h-1),(cx+1,yy-h-1)],"#c4c5a5")
        stroke([(cx-w*.65,yy+2),(cx+w*.55,yy+2)],"#8a9d91")
    def building(cx,base,width,levels):
        for level in range(levels):
            yy=base-level*7
            w=width*(1-level*.15)
            polygon([(cx-w*.63,yy),(cx+w*.68,yy),(cx+w*.67,yy-6),(cx-w*.65,yy-6)],"#b3b09a")
            for q in [-.55,-.19,.17,.51]:
                stroke([(cx+w*q,yy-6),(cx+w*q,yy)],"#5c5650")
                if q<.5:stroke([(cx+w*q+1.3,yy-4),(cx+w*q+1.3,yy-2)],"#d5b17b")
            roof(cx,yy-6,w,5)
        stroke([(cx,base-7*levels-4),(cx,base-7*levels-9)],"#617d79")
    polygon([(-44,1),(-41,-1),(43,-1),(47,2),(33,3),(-40,3)],"#98a48e")
    building(-14,-1,21,3);building(18,-1,13,2);building(-37,0,8,1)
    stroke([(-3,-4),(9,-4)],"#a5aa90")
    for sx in [-2,3,8]:stroke([(sx,-4),(sx,-.5)],"#6c7e71")
    pine(d,x+37*scale,y,1.22*scale,random.Random(4),2)
    # Covered stair from the main gate to the lower cliff gate. Its posts
    # descend into rock at either end; the center spans the cut in the cliff.
    stair=[(-42,1),(-48,2),(-52,6),(-59,6),(-61,11),(-66,13),(-75,15),(-83,22),(-92,25)]
    stroke(stair,"#4e6767",2)
    stroke([(a,b-2) for a,b in stair],"#c3c2a1")
    for i in range(2,8):
        xx,yy=stair[i];stroke([(xx,yy-2),(xx,yy+4)],"#687b70")
    building(-88,25,8,1)

def valley_forest(im):
    d=ImageDraw.Draw(im); rng=random.Random(47)
    for row,col in enumerate(["#56847c","#4e7a71","#4b7465"]):
        points=[(x,257+row*17+8*math.sin(x*.019+row)+12*math.sin(x*.005+2)) for x in range(0,W+4,4)]
        d.polygon(points+[(W,H),(0,H)],fill=col)
        for i in range(760):
            x=rng.randrange(W);y=257+row*17+8*math.sin(x*.019+row)+12*math.sin(x*.005+2)
            h=rng.uniform(2,7)
            d.polygon([(x-2,y+2),(x,y-h),(x+2,y+2)],fill=col)

def lower_ridge(im,depth):
    d=ImageDraw.Draw(im)
    start=[228,251,260][depth]
    col=["#a5bcb2","#89a69c","#729384"][depth]
    points=[(x,start+17*math.sin(x*.009+depth)+6*math.sin(x*.037+depth*3)) for x in range(0,W+6,4)]
    d.polygon(points+[(W,H),(0,H)],fill=col)

RANGES=[
    [(8,108,336,"ridge"),(229,111,245,"escarpment"),(316,87,197,"blade"),
     (476,140,330,"ridge"),(558,160,260,"escarpment"),(752,210,350,"ridge"),
     (948,204,345,"ridge"),(996,184,125,"ridge"),(1175,152,310,"escarpment"),
     (1438,82,230,"blade"),(1484,108,139,"needle"),(1702,153,480,"ridge")],
    [(-5,132,349,"ridge"),(254,151,307,"shoulder"),(450,128,285,"escarpment"),
     (499,104,136,"blade"),(639,216,335,"ridge"),(884,257,296,"ridge"),
     (1026,134,132,"altar"),(1131,104,310,"altar"),(1277,173,226,"escarpment"),
     (1510,149,302,"ridge"),(1697,124,218,"escarpment")],
    [(-20,120,328,"escarpment"),(267,194,303,"ridge"),(456,220,283,"ridge"),
     (604,195,219,"escarpment"),(796,279,251,"ridge"),(1024,274,232,"ridge"),
     (1241,223,317,"ridge"),(1374,169,189,"escarpment"),(1632,232,280,"ridge"),(1796,144,230,"escarpment")],
]

if __name__=="__main__":
    for depth,peaks in enumerate(RANGES):
        im=Image.new("RGBA",(W,H))
        lower_ridge(im,depth)
        for i,(x,y,w,p) in enumerate(peaks):
            monolith(im,x,y,w,p,109+depth*41+i*5,depth)
        if depth==1:temple(im,1112,104,1.17)
        if depth==2:valley_forest(im)
        im.save(ASSETS/("vista-"+["haze","gate","valley"][depth]+".png"),optimize=True)
