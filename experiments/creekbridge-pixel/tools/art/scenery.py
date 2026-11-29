"""Original native-resolution pixel cutouts for Creekbridge Village."""
from pathlib import Path
from PIL import Image, ImageDraw
import math, random
OUT = Path(__file__).resolve().parents[2] / "assets"
OUT.mkdir(parents=True, exist_ok=True)

def new(w,h):
    global im,d,r
    im=Image.new("RGBA",(w,h)); d=ImageDraw.Draw(im); r=random.Random(2927+w+h)
def poly(p,c): d.polygon(p,fill=c)
def line(p,c,w=1): d.line(p,fill=c,width=w)
def rect(x,y,x2,y2,c): d.rectangle((x,y,x2,y2),fill=c)
def dot(x,y,c): d.point((round(x),round(y)),fill=c)
def oval(x,y,x2,y2,c): d.ellipse((x,y,x2,y2),fill=c)
def save(n): im.save(OUT / (n+".png"),optimize=True)
def pts(p): return [(round(x),round(y)) for x,y in p]
def stroke(p,c,w=1): line(pts(p),c,w)
def blend(a,b,k): return (a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1]))
def sample(xs,t):
    t=max(0,min(len(xs)-1.00001,t*(len(xs)-1)))
    j=int(t);return blend(xs[j],xs[j+1],t-j)
ink='#2b3836'; timber='#574636'; wood='#806143'; sunwood='#b08b59'
tiles=['#2b4045','#374e50','#4a6060','#5b7070','#6f8580','#82958b']
def roof(top,bottom):
    """Swept eaves and diminishing rows of overlapping pan-and-cover tiles."""
    poly(pts(top+bottom[::-1]), tiles[1])
    # Vary the tile tone inside each course. Ribs share one projection.
    for k in range(7):
        a=k/7;b=(k+1)/7
        for j in range(25):
            u=j/25;v=(j+1)/25
            A=blend(sample(top,u),sample(bottom,u),a);B=blend(sample(top,v),sample(bottom,v),a)
            C=blend(sample(top,v),sample(bottom,v),b);D=blend(sample(top,u),sample(bottom,u),b)
            tint=r.choice([2,2,2,3,3,4])
            poly(pts([A,B,C,D]),tiles[tint]); stroke([A,B],tiles[1])
            stroke([A,D],tiles[tint+1]); stroke([D,C],tiles[tint-1])
        for j in range(0,26):
            u=j/25
            A=blend(sample(top,u),sample(bottom,u),a);D=blend(sample(top,u),sample(bottom,u),b-.018)
            stroke([A,D],tiles[4 if j%3 else 5])
    stroke(top,'#344a4b',4);stroke([(x,y-1) for x,y in top],'#a4aba0',2)
    stroke(bottom,ink,4);stroke([(x,y-2) for x,y in bottom],'#94a194',1)
    for k in range(48):
        x,y=sample(bottom,k/48);rect(round(x),round(y+1),round(x+1),round(y+2),'#617270')
def lantern_bulb(x,y,s=1):
    rect(x-1,y-5*s,x,y+1,'#59442e')
    oval(x-5*s,y,x+5*s,y+11*s,'#843f32')
    oval(x-4*s,y+1*s,x+4*s,y+9*s,'#d97f47')
    rect(x-1*s,y+2*s,x+1*s,y+8*s,'#f4bc6f')
    for i in (-3,3): line([(x+i*s,y+2*s),(x+i*s,y+8*s)],'#bd6440')
    rect(x-3*s,y,x+3*s,y,'#604d35');rect(x-3*s,y+10*s,x+3*s,y+11*s,'#6e5138')
    line([(x,y+12*s),(x,y+15*s)],'#dd9556');dot(x+1,y+15*s,'#ac6542')
def lattice(x,y,w,h):
    rect(x,y,x+w,y+h,'#513e32');rect(x+2,y+2,x+w-2,y+h-2,'#d3c39a')
    rect(x+3,y+3,x+w-3,y+h//2,'#a9aa8b')
    for i in range(x+4,x+w-2,5):line([(i,y+1),(i,y+h-1)],'#73563e')
    for j in [y+5,y+8,y+h-6]:line([(x+1,j),(x+w-1,j)],'#796043')
    line([(x,y+h+1),(x+w+1,y+h+1)],'#b49564',2)
def vessel(x,y,s=1,ceramic=False):
    colors=('#414d46','#5b756c','#91a297') if ceramic else ('#694c37','#a67b4d','#c39a63')
    poly([(x-4*s,y-9*s),(x+3*s,y-9*s),(x+3*s,y-7*s),(x+6*s,y-5*s),(x+5*s,y-1*s),(x+3*s,y),(x-3*s,y),(x-6*s,y-2*s),(x-6*s,y-5*s),(x-3*s,y-7*s)],colors[0])
    oval(x-5*s,y-7*s,x+4*s,y-1*s,colors[1]);line([(x-4*s,y-4*s),(x-3*s,y-6*s),(x-1*s,y-6*s)],colors[2]);rect(x-3*s,y-9*s,x+3*s,y-8*s,colors[2]);rect(x-2*s,y-9*s,x+2*s,y-9*s,colors[0])
def house(kind):
    shop=kind=='shop'; small=kind=='cottage'
    new(190,145)
    # Plinth with fieldstone footings, gutter and worn courtyard steps.
    poly([(17,119),(39,102),(165,100),(179,115),(153,134),(34,134)],'#4b5951')
    poly([(18,119),(43,103),(165,103),(175,114),(152,129),(34,129)],'#a7a795')
    for i in range(29):
        x=r.randint(36,149);y=r.randint(128,133);line([(x,y),(x+r.randint(2,7),y)],r.choice(['#777f70','#8b8f7b']))
    # Pale limewashed infill with secondary gable plane.
    poly([(26,64),(43,48),(155,54),(153,123),(36,127),(26,117)],'#696c57')
    poly([(35,71),(153,69),(153,125),(35,125)],'#d3c8a5' if not small else '#c3b58f')
    poly([(151,67),(174,53),(174,111),(151,126)],'#8f9379')
    poly([(36,71),(152,69),(152,83),(111,88),(83,79),(36,86)],'#a8a686')
    for i in range(90):
        x=r.randint(36,149);y=r.randint(91,123)
        line([(x,y),(min(149,x+r.choice([0,1,2,3])),y)],r.choice(['#bfb79a','#c7bea1','#d9cfae']))
    for x in [35,69,114,150]:
        rect(x-2,74,x+2,125,timber);rect(x-2,77,x-1,122,sunwood);rect(x-4,121,x+3,126,'#767966')
    for y in [78,85,119]: rect(34,y,151,y+2,timber)
    for x in (156,170): line([(x,71-(x-151)//2),(x,122-(x-151)//2)],timber,3)
    for y in (80,90,118):line([(151,y),(172,y-12)],timber,2)
    lattice(42,92,21,22); lattice(121,91,21,22)
    rect(77,87,106,125,'#5e4835');rect(80,90,103,123,'#353e36')
    rect(82,91,91,122,'#805e43'); lattice(83,92,8,14)
    for x in [84,90]:line([(x,109),(x,120)],'#a27f52')
    dot(90,110,'#e3bc77');line([(75,125),(108,125)],'#b2b19b',3)
    for x,y,w in [(73,127,37),(70,130,43),(67,133,48)]:
        rect(x,y,x+w,y+2,'#737d70');rect(x,y,x+w,y,'#bfc0a8')
    # Wooden brackets under the eaves.
    for x in [32,50,69,91,112,134,153]:
        rect(x-3,75,x+3,78,timber);rect(x-2,77,x+2,81,wood);dot(x-2,79,'#c09667')
    # Roof: the narrow return plane and roof ridge establish an oblique viewpoint.
    top=[(28,24),(40,28),(74,28),(108,27),(145,24)]
    bottom=[(5,58),(19,67),(47,73),(79,75),(111,75),(140,72),(163,64)]
    if small:
        top=[(35,32),(45,34),(77,33),(102,32),(136,29)]
        bottom=[(7,65),(28,72),(56,78),(82,79),(112,78),(141,74),(161,69)]
    poly([(top[-1][0],top[-1][1]),(176,41),(186,51),(168,68),(155,76),(146,67)],'#475951')
    for i in range(9):
        x,y=blend(top[-1],(160,68),(i+1)/10)
        stroke([(x,y),(178+i*.5,44+i*1.4)],'#697b70')
    roof(top,bottom)
    # Upturned tile cap and ceramic ridge thumbprints.
    for x,y,side in [(top[0][0],top[0][1],-1),(top[-1][0],top[-1][1],1),(6,bottom[0][1],-1),(161,bottom[-1][1],1)]:
        stroke([(x-2*side,y),(x+4*side,y-3),(x+6*side,y-8)],'#3b504e',3)
        stroke([(x-2*side,y-1),(x+3*side,y-4),(x+5*side,y-8)],'#a4aca0')
    if shop:
        # Side-facing saffron market awning, textile valance, tea bowls and under-shelf.
        for x in [16,117]:
            rect(x,102,x+2,138,timber);line([(x,105),(x,135)],sunwood)
        poly([(23,85),(124,85),(114,106),(13,108)],'#66563b')
        for i in range(8):
            a=23+12*i;b=a+12
            poly([(a,85),(b,85),(b-10,105),(a-10,105)],['#cab079','#e1c58c','#d8ba7d','#b79968'][i%4])
            rect(a-10,105,b-10,108+(i%2),'#b09060' if i%2 else '#c4a56b')
        rect(14,119,115,122,'#ae8253');rect(14,123,115,125,timber)
        for x in [19,47,80,109]:rect(x,125,x+2,134,timber)
        for x in [27,38,96,105]:vessel(x,119,1,True)
        rect(52,114,79,119,'#79573c');rect(54,114,76,115,'#bd9b69')
        for x in range(56,77,5):oval(x,111,x+4,114,'#a99a64')
        # A banner painted with the character 茶 in a fixed pixel hand.
        rect(144,78,154,113,'#7d3e32');rect(145,78,153,109,'#a85039')
        for px,py in [(2,2),(5,2),(1,4),(2,4),(3,4),(4,4),(5,4),(6,4),(3,6),(4,6),(2,7),(5,7),(1,8),(6,8),(1,10),(2,10),(3,10),(4,10),(5,10),(6,10),(3,9),(3,11),(3,12),(1,12),(5,12)]:dot(145+px,83+py,'#e8cd98')
        lantern_bulb(163,68)
    else:
        lantern_bulb(70,84)
        vessel(41,131,1,True); vessel(29,127)
        line([(128,122),(141,94)],'#796044',2)
        for i in range(4):line([(134+i,102),(141+i,95)],'#b7a065')
        if small:
            line([(110,91),(149,85)],'#645c48')
            for x in [119,127,138]:
                y=90-(x-110)//7
                poly([(x,y),(x+5,y-1),(x+6,y+8),(x+2,y+10)],r.choice(['#b5b5a0','#b88062','#839787']))
    if not small:
        # Stacked barrel tiles on the ridge; warm unglazed ends at the cornice.
        for j in range(24):
            x,y=sample(top,(j+.4)/24);stroke([(x,y-2),(x+1,y),(x+3,y)],'#798e85')
        for j in range(44):
            x,y=sample(bottom,(j+.3)/44);dot(x,y,'#abafa0');dot(x+1,y+1,'#48605a')
    bounds=im.getbbox();im.crop(bounds).save(OUT/(kind+'.png'),optimize=True)
for name in ['house','cottage','shop']:house(name)

def hillside_cottage():
    new(170,135)
    # Smoke-blackened chimney behind a foreshortened roof and stepped white gable.
    poly([(22,119),(52,93),(140,91),(162,112),(136,128),(31,128)],'#758174')
    poly([(26,117),(52,95),(140,94),(156,112),(135,122),(30,124)],'#b0ae93')
    rect(109,16,119,48,'#92967e');rect(108,12,121,17,'#778879')
    for y in range(20,43,4):stroke([(110,y),(117,y)],'#b6b39b')
    # Gable-end wall, traditional fire wall protruding in three steps above the roof.
    poly([(22,119),(22,61),(34,57),(34,44),(46,41),(46,28),(61,21),(72,28),(72,41),(83,48),(83,112),(59,125)],'#aaa990')
    poly([(24,116),(24,61),(36,58),(36,45),(48,42),(48,29),(61,24),(64,28),(64,117),(57,123)],'#d2c8a8')
    for a,b in [((20,61),(35,56)),((33,44),(47,39)),((45,28),(61,21)),((61,21),(74,27))]:
        stroke([a,b],'#53685f',4);stroke([(a[0],a[1]-1),(b[0],b[1]-1)],'#8e9c8d')
    line([(25,102),(60,110)],'#b9b69a')
    oval(40,63,52,76,'#959984');oval(41,65,51,74,'#637469')
    for x in [44,47,50]:stroke([(x,65),(x,73)],'#9c9e82')
    for y in [67,71]:stroke([(42,y),(51,y)],'#a2a28a')
    poly([(62,64),(148,63),(148,111),(63,121)],'#c8bea0')
    poly([(63,64),(148,63),(148,81),(107,88),(63,86)],'#999d83')
    for x in [64,103,144]:
        y=120-(x-63)//9;rect(x-1,69,x+2,y,timber);rect(x-1,78,x,y-1,'#a38358')
    stroke([(63,84),(147,76)],timber,3);stroke([(63,116),(148,107)],wood,3)
    lattice(70,88,22,19);rect(107,83,132,115,'#514d3f')
    rect(109,85,118,115,'#8f7554');lattice(110,87,7,15)
    for j in range(3):stroke([(102-j*2,115+j*3),(136+j,111+j*3)],['#929a87','#b0b19a','#949e89'][j],2)
    # Long tiled side elevation; ridge and eaves taper in perspective.
    top=[(62,24),(71,25),(95,23),(117,20),(134,17)]
    bottom=[(56,71),(72,78),(97,77),(123,72),(145,66),(157,59)]
    poly([(134,17),(153,44),(158,59),(140,65)],'#496257')
    roof(top,bottom)
    # Small cobbled wood shelter against the high gable.
    poly([(3,97),(22,84),(51,91),(39,102),(14,106)],'#536c60')
    for k in range(8):stroke([(7+k*4,96+k*.5),(19+k*4,86+k*.7)],'#839386')
    for x,y in [(7,97),(40,99)]:rect(x,y,x+2,122,timber)
    for iy in range(3):
        for ix in range(5-iy%2):
            x=11+ix*5+(iy%2)*2;y=120-iy*4
            oval(x,y-4,x+6,y+1,'#68513c');oval(x+1,y-3,x+5,y,'#af8a5b');dot(x+3,y-2,'#876a47')
    vessel(146,116,1,True);vessel(139,120)
    stroke([(83,108),(143,91)],'#6d6c52');ls=['#a67b63','#a9ad98','#98a394']
    for k,(x,y) in enumerate([(92,105),(101,101),(137,92)]):
        poly([(x,y),(x+6,y-1),(x+7,y+7),(x+3,y+10),(x+1,y+6)],ls[k])
    im.crop(im.getbbox()).save(OUT/'cottage.png',optimize=True)
hillside_cottage()

def family_hall():
    """Principal residence. A taller, stepped gable anchors a lower kitchen wing."""
    base=Image.open(OUT/'house.png').convert('RGBA')
    new(230,159)
    # White horse-head fire wall behind a pitched side wing.
    poly([(10,126),(10,71),(18,68),(18,54),(30,50),(30,36),(43,31),(43,18),(54,14),(62,18),(64,51),(83,60),(85,126)],'#8c9782')
    poly([(11,124),(11,72),(20,69),(20,55),(32,51),(32,38),(45,32),(45,20),(54,17),(55,113)],'#d9ccaa')
    for a,b in [((8,71),(21,66)),((16,54),(32,48)),((28,36),(45,29)),((41,18),(55,13)),((55,13),(64,17))]:
        stroke([a,b],'#4a6058',4);stroke([(a[0],a[1]-1),(b[0],b[1]-1)],'#96a396')
    # A small dark wood-and-plaster wing recedes from the front court.
    poly([(7,99),(29,81),(73,88),(73,131),(46,145),(8,137)],'#a6aa8e')
    poly([(10,102),(48,109),(48,139),(10,135)],'#c1b899')
    for x in [12,31,46]:
        stroke([(x,102+(x-12)*.15),(x,136+(x-12)*.12)],timber,3)
    for k in [0,1]:
        stroke([(10,111+k*17),(46,116+k*17)],wood,2)
    # Rough black roof over the firewood bay, with staggered tile ends.
    sideTop=[(18,65),(30,69),(53,71),(73,69)]
    sideLow=[(2,91),(12,97),(28,102),(47,105),(69,101)]
    roof(sideTop,sideLow)
    for x in range(16,40,6):
        y=125+int(.1*x)
        for j in [0,4]:
            oval(x-3,y-j-2,x+2,y-j+2,'#67583d');oval(x-2,y-j-1,x+1,y-j+1,'#bd9a65')
    # Original house is a larger offset volume, sharing a corner with the lower bay.
    im.alpha_composite(base,(41,25))
    # Sun-warmed bracket shadows and projecting vestibule. Doors are edged in couplets.
    for x in [78,93,145,181]:
        rect(x,91,x+5,92,'#6b543d');rect(x+1,93,x+4,94,'#9a7251')
    poly([(116,105),(146,104),(146,143),(116,143)],'#5b4637')
    rect(119,109,144,141,'#383c34');rect(120,111,132,142,'#856549')
    lattice(121,111,11,16)
    for x in [121,126,131]:stroke([(x,130),(x,138)],'#ac8459')
    dot(129,133,'#d7be75')
    for x in [113,147]:
        rect(x,104,x+3,141,'#8d4538');rect(x,104,x,139,'#b5664b')
        for y in [109,115,121,127,134]:
            dot(x+1,y,'#d29d73');dot(x+2,y+2,'#c58d69')
    # Small entrance awning with pitched sides over a carved lintel.
    poly([(106,100),(121,86),(145,85),(156,95),(154,102),(113,106)],'#3f5550')
    roof([(116,88),(126,89),(141,87)],[(103,98),(115,103),(136,103),(157,98)])
    rect(120,103,143,107,'#5e4a37');stroke([(122,103),(141,103)],'#b29964')
    for x in [124,128,133,138]:
        rect(x,105,x+1,105,'#bcab79')
    # Sidewall lattice is foreshortened to match the gable return.
    poly([(195,99),(213,89),(213,113),(195,122)],'#665441')
    poly([(197,99),(211,92),(211,112),(197,118)],'#a3a48a')
    for x in [199,203,207,210]:stroke([(x,99-(x-197)*.5),(x,117-(x-197)*.5)],'#79694b')
    for y in [104,109,114]:stroke([(197,y),(211,y-7)],'#746349')
    # Worn paving touches both building plinths.
    for x,y in [(108,143),(102,147),(97,151)]:
        stroke([(x,y),(146+(108-x)*.4,y-1)],'#818c7d',3)
        stroke([(x-1,y-1),(147+(108-x)*.4,y-2)],'#b9b69a')
    vessel(75,145,1,True);vessel(82,147)
    im.crop(im.getbbox()).save(OUT/'house.png',optimize=True)

def teashop():
    base=Image.open(OUT/'shop.png').convert('RGBA')
    new(224,149)
    # A low rear kitchen and a square flue make the tea room's silhouette asymmetric.
    rect(163,17,175,57,'#8a8971')
    poly([(163,18),(171,18),(171,52),(163,55)],'#b6ad8f')
    for y in [21,26,31,36]:
        stroke([(163,y),(171,y)],'#92917b');dot(168+(y%2),y+2,'#96947d')
    rect(161,14,177,17,'#62746a');rect(162,13,177,14,'#979e8b')
    poly([(138,70),(157,46),(199,58),(204,103),(169,115),(143,100)],'#94967c')
    poly([(153,73),(189,79),(188,114),(155,120)],'#b8ae8d')
    for x in [156,173,187]:rect(x,75,x+2,115,'#68563d')
    poly([(137,66),(160,44),(196,47),(212,65),(203,79),(165,87)],'#4a5f56')
    roof([(153,45),(170,49),(192,47)],[(138,67),(154,76),(176,81),(202,75)])
    # Panelling below the kitchen window consists of angled boards and a raised sill.
    for j in range(7):stroke([(155+j*5,89-j%2),(155+j*5,116-j//3)],'#8c7858')
    im.alpha_composite(base,(0,16))
    # Separate flat shelf tucked against the side of the house.
    poly([(164,115),(189,103),(208,108),(182,122)],'#ba9965')
    poly([(164,115),(182,122),(182,125),(164,118)],'#856545')
    poly([(182,122),(208,108),(208,111),(182,125)],'#6c5940')
    for x,y in [(167,118),(181,124),(205,111)]:
        rect(x,y,x+2,y+11,timber);rect(x,y,x,y+10,'#a68558')
    for x,y in [(176,114),(183,112),(191,109),(196,109)]:vessel(x,y,1,True)
    # Brewing stove, kettle and overhead tea shingle at the end of the awning.
    poly([(191,126),(205,120),(216,125),(216,134),(203,139),(191,136)],'#7b7967')
    poly([(192,125),(204,120),(215,124),(204,130)],'#b1a98a')
    rect(198,131,203,136,'#4a483d');dot(200,134,'#c17245')
    oval(196,118,208,126,'#59675a');oval(196,118,204,124,'#778776')
    stroke([(198,119),(199,115),(203,114),(206,119)],'#47584f')
    poly([(205,122),(209,118),(211,118),(208,123)],'#65786a')
    stroke([(133,84),(139,81),(153,80)],timber,2)
    stroke([(140,81),(140,86)],'#8e7954');stroke([(151,81),(151,86)],'#8e7954')
    rect(138,86,154,94,'#675138');rect(139,87,153,93,'#b39767')
    for x,y in [(142,90),(144,88),(144,91),(146,89),(149,90),(151,88),(151,91)]:dot(x,y,'#655a43')
    # Warm weathered patches soften the cloth, following the taut folds.
    for i in range(27):
        x=r.randint(24,103);y=r.randint(95,102)
        if x%12<3:stroke([(x,y),(x-1,y+2)],'#c4a56e')
    im.crop(im.getbbox()).save(OUT/'shop.png',optimize=True)
family_hall();teashop()

def limb(path,widths):
    for k,(a,b) in enumerate(zip(path,path[1:])):
        dx=b[0]-a[0];dy=b[1]-a[1];dist=math.hypot(dx,dy);nx=-dy/dist;ny=dx/dist
        w=widths[k]/2;v=widths[k+1]/2
        poly(pts([(a[0]+nx*w,a[1]+ny*w),(b[0]+nx*v,b[1]+ny*v),(b[0]-nx*v,b[1]-ny*v),(a[0]-nx*w,a[1]-ny*w)]),'#42483a')
        stroke([(a[0]-w*.45,a[1]),(b[0]-v*.45,b[1])],'#776a4b',max(1,int(w*.7)))
        stroke([(a[0]-w*.9,a[1]),(b[0]-v*.9,b[1])],'#9b8860',1)
        if w>3:stroke([(a[0]+w*.25,a[1]),(b[0]+v*.6,b[1])],'#595941',2)

def needles(x,y,w,h,pal):
    """Broken fan-shaped layers allow air and branch silhouettes between boughs."""
    # Vary silhouettes at either tip and paint the underside cool.
    m=37
    top=[];bottom=[]
    for k in range(m+1):
        u=k/m*2-1;xx=round(x+u*w/2)
        a=max(0,1-abs(u)**1.5)**.7
        top.append((xx,round(y-h*.64*a+r.choice([0,0,-1,-2,1]))))
        bottom.append((xx,round(y+h*.38*a+r.choice([0,0,1,2]))))
    poly(top+bottom[::-1],pal[0])
    for k in range(80):
        u=r.uniform(-.96,.96); a=max(0,1-abs(u)**1.5)**.7
        xx=round(x+u*w/2); yy=round(y+r.uniform(-.62,.27)*h*a)
        length=max(2,round(r.uniform(.04,.115)*w))
        shade=pal[1 if yy>y-.05*h else r.choice([2,2,3])]
        poly([(xx-length,yy+1),(xx-length//2,yy-1),(xx,yy-2),(xx+length,yy),(xx+length-3,yy+1),(xx,yy+1)],shade)
        if yy<y-.22*h and k%3==0:stroke([(xx-length+1,yy),(xx-1,yy-2),(xx+3,yy-2)],pal[4])
        if k%4==0:stroke([(xx,yy),(xx-2,yy-3)],shade)
    for k in range(14):
        xx,yy=r.choice(top[2:-2]);dot(xx,yy-1,pal[3]);dot(xx+1,yy-2,pal[3])

def pine():
    new(141,139)
    dark=['#263f3c','#345449','#456451','#586e53','#758363']
    light=['#305148','#43624e','#557657','#6f895f','#8fa571']
    limb([(68,134),(62,114),(66,94),(78,78),(75,63),(84,49),(82,30),(90,16)],[17,14,12,10,8,6,4,1])
    limb([(66,102),(48,90),(43,76),(31,70),(24,65)],[9,7,5,3,1])
    limb([(73,83),(90,78),(98,64),(115,59),(123,50)],[8,7,5,3,1])
    limb([(76,64),(61,54),(56,44),(38,39)],[6,5,3,1])
    limb([(65,111),(48,106),(35,94),(18,92)],[8,6,4,1])
    limb([(83,48),(98,40),(109,31)],[6,3,1])
    for x,y,w,h in [(20,89,35,14),(36,84,41,15),(31,68,52,18),(47,63,38,16),(116,60,45,14),(101,68,37,17),(118,52,35,17),(45,42,43,18),(62,47,46,16),(106,37,43,15),(88,29,35,17)]:
        needles(x,y,w,h,dark if x<40 or y>75 else light)
    for x,y,w,h in [(20,62,32,11),(37,58,41,16),(114,48,40,15),(42,35,41,15),(57,34,37,18),(100,27,54,17),(82,21,36,16),(87,13,38,18)]:
        needles(x,y,w,h,light)
    for a,b in [((61,122),(53,133)),((65,125),(76,135)),((68,118),(71,130)),((59,131),(47,135))]:stroke([a,b],'#645c45',3)
    for i in range(30):
        x=r.randint(42,80);y=r.randint(131,137)
        line([(x,y),(x+r.randint(1,4),y-1)],r.choice(['#626d48','#748155','#89935f']))
    save('pine')
def bamboo():
    new(78,127)
    stalks=[(48,5,40),(41,1,30),(32,12,17),(54,17,65),(27,25,31),(59,29,74),(37,23,52),(26,14,5),(53,5,58),(21,37,12),(61,41,57),(43,19,40)]
    for idx,(bx,ty,tx) in enumerate(stalks):
        c=['#506e4a','#748457','#7d905e','#95a66e'][idx%4];by=124-r.randrange(4)
        line([(bx,by),(tx,ty)],'#496548',3);line([(bx-1,by),(tx-1,ty)],c)
        for j in range(8):
            k=j/8;xx,yy=blend((bx,by),(tx,ty),k)
            rect(round(xx)-2,round(yy),round(xx)+1,round(yy), '#a3ad77')
        for j in range(5):
            yy=r.randint(ty+4,min(ty+63,106)); xx=round(bx+(tx-bx)*(by-yy)/(by-ty));dx=r.choice([-1,1])*r.randint(8,17);dy=-r.randint(6,13)
            stroke([(xx,yy),(xx+dx,yy+dy),(xx+dx*1.2,yy+dy)],'#5b7452')
            for k in range(4):
                ux,uy=blend((xx,yy),(xx+dx,yy+dy),k/4+.17)
                for side in [-1,1]:
                    h=r.randint(5,11);a=r.randint(3,6)*side
                    poly(pts([(ux,uy),(ux+a,uy+1),(ux+a*1.8,uy+h),(ux+a*.3,uy+3)]),r.choice(['#385845','#4b6950','#5c7a55','#749060','#8ba16b']))
    save('bamboo')
def blossom():
    new(116,119)
    limb([(54,115),(61,93),(57,76),(69,57),(72,35),(84,18)],[13,12,10,7,4,1])
    limb([(57,82),(43,66),(26,59),(21,47)],[8,7,4,1])
    limb([(66,59),(90,54),(99,38)],[7,4,1])
    limb([(59,75),(62,56),(42,43),(35,28)],[7,5,3,1])
    for x,y,w,h in [(16,53,27,19),(29,45,40,24),(41,53,32,20),(47,32,40,23),(38,24,30,22),(61,31,42,26),(83,26,43,24),(87,16,32,22),(97,45,31,24),(81,44,42,22),(56,18,33,20)]:
        pal=['#6c695b','#978076','#bb9487','#d4af9c','#ead4b4']
        needles(x,y,w,h,pal)
        for k in range(26):
            dx=r.uniform(-.88,.88);dy=r.uniform(-.8,.58)
            if dx*dx+dy*dy>.9:continue
            xx=round(x+dx*w/2);yy=round(y+dy*h/2)
            col=r.choice(['#c39b8d','#d6ada0','#e4c2ac','#edcdb6','#f6e0bd'])
            rect(xx,yy,xx+1,yy,col)
            if k%4==0:dot(xx+1,yy+1,col)
    save('blossom')
pine();bamboo();blossom()

def bridge():
    new(156,61)
    def crown(x):return round(19+17*(abs((x-78)/76)**1.8))
    def arch(x):return round(60-25*max(0,1-((x-78)/51)**2)**.6)
    xs=list(range(3,153))
    # Substantial masonry arch side and the dark curved intrados.
    face=[(x,crown(x)+7) for x in xs]+[(x,arch(x)) for x in xs[::-1]]
    poly(face,'#777f72')
    for i in range(530):
        x=r.choice(xs);lo=crown(x)+10;hi=arch(x)-1
        if hi<=lo:continue
        y=r.randint(lo,hi);line([(x,y),(min(x+r.randint(1,4),152),y)],r.choice(['#818875','#929480','#6a766b']))
    stroke([(x,arch(x)-1) for x in xs],'#425952',3)
    for k in range(17):
        x=round(29+k*98/16);yy=arch(x)
        stroke([(x,yy-1),(x+round((x-78)*.045),yy-7)],'#65746a')
        dot(x+1,yy-6,'#c0bba0')
    stroke([(x,arch(x)-7) for x in xs if 27<=x<=129],'#a6a993',2)
    # Footway top; alternating paving stones follow the crown.
    poly([(x,crown(x)-8) for x in xs]+[(x,crown(x)+9) for x in xs[::-1]],'#b5b29b')
    for i in range(3):
        for j in range(16):
            x=3+j*10+(i%2)*5
            if x>=152:continue
            y=crown(x)-8+i*5
            stroke([(x,y),(x-2,y+3)],'#8d9989');stroke([(x+1,y+3),(min(152,x+8),crown(min(152,x+8))-5+i*5)],'#a2a58e')
    for shift in [-9,8]:
        stroke([(x,crown(x)+shift) for x in xs],'#64796f',3)
        stroke([(x,crown(x)+shift-1) for x in xs],'#d2cbb0')
    # Thin parapets, leaving an open view of people on the deck.
    for offset in [-9,8]:
        for x in range(5,153,18):
            y=crown(x)+offset
            rect(x-2,y-8,x+2,y,'#798a7d');rect(x-2,y-8,x,y-1,'#c4c5ae')
            rect(x-3,y-9,x+2,y-8,'#d3cfb6')
            if x+16<=152:
                stroke([(x+2,y-5),(x+16,crown(x+16)+offset-5)],'#8d9b8c',2)
                stroke([(x+2,y-6),(x+16,crown(x+16)+offset-6)],'#c7c7af')
    save('bridge')
def platform():
    new(93,43)
    for y,col in [(14,'#52665e'),(11,'#829183'),(9,'#a1ab94'),(6,'#738878'),(4,'#adb49b'),(2,'#c0c0a5')]:
        oval(2+(14-y)//3,y,90-(14-y)//3,y+26,col)
    for i in range(19):
        an=i*math.tau/19;x=round(46+39*math.cos(an));y=round(16+12*math.sin(an))
        stroke([(x,y),(x+round(2*math.cos(an)),y+round(math.sin(an)))],'#8e9d86')
    d.ellipse((17,6,76,26),outline='#899e88'); d.ellipse((22,8,71,24),outline='#a7ae8d')
    for k in range(8):
        a=math.tau*k/8
        ux=math.cos(a);uy=math.sin(a)
        for j in [0,2]:
            cx=46+(19+j)*ux;cy=16+(7+j*.3)*uy
            stroke([(cx+2*uy,cy-1.2*ux),(cx-2*uy,cy+1.2*ux)],'#7f9681')
    # Cloud carved in the centre. Moss is concentrated against damp stone joints.
    stroke([(37,17),(41,15),(43,15),(45,12),(49,13),(48,15),(52,15),(55,18),(49,19),(45,18),(42,19)],'#90a48c')
    for i in range(55):
        x=r.randint(7,85);y=round(26+10*(1-((x-46)/42)**2)**.5)+r.choice([-1,0,1])
        if (x//9)%3==0:line([(x,y),(x+2,y)],r.choice(['#708260','#92a074']))
    save('platform')
def stele():
    new(30,47)
    poly([(1,42),(6,38),(23,37),(28,42),(26,45),(4,46)],'#607066')
    poly([(4,40),(7,37),(22,36),(26,40),(22,42),(4,42)],'#a1a58b')
    poly([(6,37),(6,9),(9,4),(16,1),(22,4),(25,12),(24,36),(20,39)],'#778979')
    poly([(6,36),(7,10),(11,5),(16,3),(19,6),(20,36),(15,38)],'#b1b39a')
    line([(6,33),(8,10),(11,6),(16,4)],'#d3cbae')
    # Carved vertically in seal-like strokes.
    for j,glyph in enumerate([['10101','00110','10100','01111','10110','01011'],['01011','11001','01111','11101','01011','01011'],['01010','11111','01001','11011','01101','01001']]):
        for y,row in enumerate(glyph):
            for x,v in enumerate(row):
                if v=='1':dot(10+x,10+j*8+y,'#687569')
    line([(7,37),(11,37),(13,35)],'#8e9e6c',2);save('stele')
def lantern():
    new(29,51)
    oval(10,45,24,49,'#69786a');rect(13,43,21,46,'#9e9f84')
    rect(15,9,18,43,timber);rect(15,9,16,43,'#aa865a')
    line([(6,5),(22,6),(25,3)],timber,3);line([(6,4),(22,5)],sunwood)
    line([(8,6),(16,14)],wood,2);lantern_bulb(7,13)
    save('lantern')
def rock():
    new(40,25)
    poly([(1,18),(5,11),(11,8),(16,3),(25,2),(34,8),(36,14),(39,17),(37,21),(24,23),(7,22)],'#616f66')
    poly([(2,17),(6,10),(13,8),(17,4),(24,4),(28,8),(26,11),(14,13),(9,18)],'#acb19b')
    poly([(14,13),(22,12),(26,10),(28,8),(33,9),(35,14),(30,18),(20,20),(11,20)],'#8d9a86')
    for i in range(42):
        x=r.randint(7,28);y=r.randint(7,18)
        if (x+y)%4==0:line([(x,y),(x+2,y-1)],'#b5b49c')
    for i in range(32):
        x=r.randint(5,30);y=round(11-(x-5)*.29+r.uniform(-1,1))
        rect(x,y,x+r.randint(1,3),y,r.choice(['#8b985f','#9fab74','#758a62']))
    save('rock')
def basket():
    new(38,25);vessel(11,21,2);vessel(29,24,1,True)
    for y in range(9,19,2):stroke([(1,y),(8,y+2),(20,y)],'#a17d50')
    for x in range(4,21,3):stroke([(x,11),(x+1,18)],'#b08a57')
    save('basket')
def fence():
    new(49,20)
    for x in [2,13,24,35,46]:
        poly([(x-1,18),(x-1,4),(x+1,1),(x+2,3),(x+2,18)],'#8c8057')
        line([(x,4),(x,16)],'#b7a472');dot(x+1,8,'#6e7155')
    for y in [7,14]:
        line([(0,y),(48,y-2)],'#776744',3);line([(0,y-1),(48,y-3)],'#ba9e69')
        for x in [2,24,46]:stroke([(x-2,y-2),(x+2,y+1)],'#655f44')
    save('fence')
bridge();platform();stele();lantern();rock();basket();fence()

def willow():
    new(128,137)
    dark=('#375c4f','#4a7158','#5d805d','#719268')
    sunny=('#517852','#73935b','#93a96e','#abbd7b')
    def frond(x,y,dx,length,palette,width=1):
        bend=r.uniform(-6,5)
        old=(x,y)
        for i in range(1,length+1,2):
            t=i/length
            xx=x+dx*(1-(1-t)**2)+bend*t*t; yy=y+i
            stroke([old,(xx,yy)],palette[0],width)
            if i%4==1:
                a=r.choice([-1,1]);n=r.choice([2,3,4]);cc=palette[2 if t<.72 else 1]
                stroke([(xx,yy),(xx+a*2,yy+1),(xx+a*n,yy+3)],cc)
                if i%8==1:dot(xx+a,yy+1,palette[3])
            old=(xx,yy)
    # Dark curtains hang behind the exposed heartwood at the centre.
    for i in range(78):
        x=r.uniform(12,111);base=45-22*(1-((x-61)/55)**2)
        frond(x,base+r.uniform(3,9),r.uniform(-9,8),r.randint(23,54),dark)
    limb([(50,131),(56,118),(64,111),(62,95),(60,86),(65,74),(59,59),(61,36)],[19,17,14,13,13,12,9,5])
    limb([(51,129),(45,132),(35,134)],[10,6,1]);limb([(58,121),(61,129),(72,134)],[9,6,1])
    limb([(61,100),(49,90),(43,77),(38,66),(32,58),(25,50)],[11,8,6,5,4,1])
    limb([(63,82),(74,71),(81,63),(91,58),(99,44)],[10,8,6,4,1])
    limb([(59,59),(47,51),(41,39),(26,32)],[8,6,4,1])
    limb([(62,70),(74,59),(79,43),(91,36)],[7,6,3,1])
    # Longitudinal cracks and a cavity in the river-worn trunk.
    stroke([(56,121),(60,109),(56,101),(57,94)],'#8e8762')
    stroke([(63,111),(64,103),(61,96)],'#4e5949',2)
    stroke([(60,89),(63,82),(65,82),(64,87),(61,91)],'#4c5746',2)
    for i in range(43):
        x=r.randrange(35,72);y=round(134+r.uniform(-2,1))
        rect(x,y,x+r.randint(0,3),y,r.choice(['#748257','#819362','#9aa16b']))
    # Paint loose masses rather than a solid outline: daylight filters through gaps.
    masses=[(21,38,34,19),(36,31,40,24),(49,22,38,22),(69,18,39,23),
            (85,24,40,21),(101,30,35,20),(110,40,28,18),(84,39,38,20),
            (56,35,35,22),(33,43,35,16),(66,28,39,21)]
    for x,y,w,h in masses:
        needles(x,y,w,h,['#416d53','#577e57','#708e5b','#86a062','#a1b073'])
        for j in range(10):
            x0=x+r.uniform(-.40,.40)*w
            yy=y+r.uniform(-.15,.2)*h;dx=(x0-65)*.11+r.uniform(-4,4)
            # Short glints towards the crown, long downward strokes on the far edge.
            frond(x0,yy,dx,r.randint(10,29) if j%3 else r.randint(26,45),sunny if j%4 else dark)
    for j in range(17):
        x=r.choice([r.randint(6,28),r.randint(91,115)])
        frond(x,r.randint(37,46),(-3 if x<40 else 3),r.randint(30,52),sunny)
    save('willow')

def skiff():
    new(64,39)
    # The lee-side band is a reflection drawn in the same jade as the stream.
    poly([(2,24),(10,26),(22,27),(43,22),(57,15),(60,15),(55,22),(40,29),(22,34),(11,33)],'#4e7872')
    hull=[(1,18),(5,22),(13,23),(33,20),(51,14),(63,7),(61,14),(53,20),(40,25),(21,30),(9,30),(4,26)]
    poly(hull,'#63543b');poly([(3,20),(9,23),(20,23),(39,18),(54,13),(60,9),(53,16),(38,22),(18,27),(8,26)],'#b49660')
    poly([(8,23),(18,23),(39,18),(54,13),(49,17),(32,22),(17,25)],'#595a46')
    stroke([(4,24),(12,28),(22,27),(40,22),(56,15)],'#c6a672')
    for a,b in [((12,22),(17,25)),((41,17),(46,20)),((48,15),(53,17))]:stroke([a,b],'#b79c70',2)
    # Curved woven bamboo canopy on the aft half of the boat.
    poly([(17,22),(16,16),(18,10),(23,7),(37,4),(41,5),(45,10),(46,17),(39,20),(29,21)],'#6d6549')
    poly([(18,19),(18,15),(20,11),(23,9),(36,6),(39,7),(41,10),(43,16),(30,19)],'#b79e69')
    poly([(18,19),(19,14),(21,11),(24,11),(27,14),(28,20),(23,21)],'#565946')
    stroke([(17,22),(17,16),(19,11),(23,8),(25,9),(28,13),(29,20)],'#d2b780',2)
    for i in [0,1,2]:
        stroke([(26+4*i,8-i),(29+4*i,9-i),(32+4*i,15-i),(33+4*i,19-i)],'#8d8059')
    stroke([(24,8),(38,5)],'#dbbe86')
    # A long bladed oar and mooring line on the bow.
    stroke([(38,18),(49,24),(58,30)],'#796247',2)
    poly([(54,26),(58,27),(63,32),(61,33),(55,30)],'#aa925f')
    stroke([(56,28),(61,31)],'#c1a775')
    stroke([(4,24),(1,32),(3,35)],'#8e8461')
    save('skiff')

def handcart():
    new(52,37)
    # Perspective bed and iron-shod wheel; handles extend from the axle.
    poly([(4,21),(13,13),(40,15),(37,23),(18,30),(5,26)],'#795e41')
    poly([(5,19),(14,11),(39,13),(31,21),(16,25)],'#b49763')
    for i in range(4):stroke([(8+i*6,18),(14+i*6,13)],'#8b7551')
    for x,y in [(28,24),(10,25)]:
        d.ellipse((x-5,y-6,x+5,y+6),outline='#4c5142',width=2)
        stroke([(x-4,y),(x+4,y)],'#a78b5b');stroke([(x,y-5),(x,y+5)],'#a78b5b')
        dot(x,y,'#524b38')
    for y in [18,23]:
        stroke([(29,y),(47,y-9)],'#806948',2);stroke([(36,y-4),(49,y-10)],'#bc9a66')
    # Two different loads, a tea chest tied with hemp and a tall woven tea pannier.
    poly([(5,11),(10,7),(23,8),(25,17),(17,20),(6,17)],'#98774e')
    poly([(5,11),(11,7),(23,8),(17,12)],'#c4aa78')
    for x in [9,16]:stroke([(x,11),(x+1,17)],'#d2bb85')
    for x,y in [(19,13),(28,15)]:
        poly([(x-5,y-7),(x+5,y-7),(x+4,y+2),(x,y+4),(x-4,y+2)],'#8c704b')
        d.ellipse((x-5,y-9,x+5,y-5),fill='#be9b64')
        for yy in [-4,-2,0]:stroke([(x-4,y+yy),(x,y+yy+1),(x+4,y+yy)],'#bc9962')
        for xx in [-2,1,3]:dot(x+xx,y-7,'#687852')
    stroke([(3,18),(16,23),(36,16)],'#bd9d69',2)
    save('handcart')

def drying_rack():
    new(56,33)
    for x,y in [(6,6),(46,2)]:
        stroke([(x,y),(x-4,y+25)],'#806c4b',2)
        stroke([(x,y),(x+5,y+25)],'#a38656',2)
        stroke([(x,y),(x+1,y+2)],'#c6a76d')
    stroke([(1,7),(52,1)],'#9f855b',2);stroke([(1,6),(52,0)],'#c2a773')
    for x,y,c,hi,b in [(9,6,'#526e78','#819294',14),(21,5,'#6e8583','#a3aba0',11),(32,4,'#a46f55','#bf9472',13)]:
        p=[(x,y),(x+8,y-1),(x+9,y+b),(x+7,y+b+1),(x+5,y+b),(x+2,y+b+2),(x,y+b+1)]
        poly(p,c);stroke([(x+1,y),(x+1,y+6),(x+2,y+b-1)],hi)
        stroke([(x+2,y),(x+5,y-1)],'#d4c49a')
    save('dryingRack')

def reed():
    new(35,34)
    for i in range(33):
        bx=r.randint(8,26);by=r.randint(28,32);dx=r.randint(-10,10);h=r.randint(9,21)
        cx=bx+dx*.4;cy=by-h*.68
        poly(pts([(bx-1,by),(cx-1,cy),(bx+dx,by-h),(cx+1,cy),(bx+1,by)]),
             r.choice(['#53785b','#64825a','#849663','#99a56a']))
    for x,y,dx in [(10,3,4),(19,1,0),(25,5,-3)]:
        stroke([(x+dx,29),(x+dx,17),(x,y+3)],'#8c9060')
        stroke([(x,y+4),(x+1,y)],'#887d53',2);dot(x,y,'#bcad77')
    for x,y in [(4,31),(17,33),(24,32)]:stroke([(x,y),(x+6,y)],'#89aa8a')
    save('reed')
def lotus():
    new(44,20)
    for x,y,w in [(3,13,10),(11,14,14),(22,9,14),(28,15,12),(8,6,9)]:
        d.ellipse((x,y,x+w,y+max(3,w//3)),fill='#597e68')
        d.ellipse((x,y-1,x+w-1,y+max(2,w//4)),fill='#859b71')
        stroke([(x+1,y),(x+w*.6,y-1)],'#a1ae7c')
        stroke([(x+w,y+1),(x+w*.6,y+1)],'#688971')
    stroke([(23,13),(23,7)],'#7c936c')
    poly([(20,7),(20,4),(23,6),(23,3),(25,5),(27,4),(26,7),(24,8),(22,8)],'#cba292')
    stroke([(21,6),(23,7),(26,5)],'#ecd0b4');dot(24,7,'#c6ac72')
    save('lotus')
willow();skiff();handcart();drying_rack();reed();lotus()

