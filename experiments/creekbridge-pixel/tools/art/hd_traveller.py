"""Draw the HD village traveller at 48 x 64 native pixels per animation cell."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

dest = Path(__file__).resolve().parents[2] / "assets" / "actor-hero.png"
ink, hair, hairlight = "#192831", "#23313c", "#4c5961"
deep, cloth, jade, pale = "#213a4c", "#365a68", "#679393", "#a8bdb0"
ivory, white, gold = "#dbd2b5", "#f3e9c9", "#cc9f64"
red, redlight, skin = "#a0423e", "#d17054", "#e1b697"

def figure(direction, step):
    img = Image.new("RGBA", (48,64))
    d = ImageDraw.Draw(img)
    sitting = step == 5
    side = direction in ("left","right") and not sitting
    back = direction == "up" and not sitting
    stride = [0,-2,0,2,0,0][step]
    bob = (step in (2,4)) + (14 if sitting else 0)
    def poly(points,color):
        d.polygon([(x,y+bob) for x,y in points],fill=color)
    def line(points,color,width=1):
        d.line([(x,y+bob) for x,y in points],fill=color,width=width)
    def dot(x,y,color): d.point((x,y+bob),fill=color)
    # Hair streams behind the neck, separate from the sash and outer sleeve.
    if not sitting:
        poly([(24,11),(29,11),(31,17),(30,24),(32,31),(35+stride,35),(31,34),(27,29),(25,22)],hair)
        line([(29,15),(29,23),(31,30)],hairlight)
        for sx,dy in [(19,stride),(26,-stride)]:
            poly([(sx-1,50),(sx+3,50),(sx+3,59+dy),(sx+1,61+dy),(sx-4,61+dy),(sx-4,60+dy),(sx-1,58+dy)],ink)
            line([(sx-3,60+dy),(sx+1,60+dy)],"#8f8b78")
    # The wrap crosses over a split, darker inner skirt.
    tail = stride + (2 if step in (2,3) else 0)
    if sitting:
        poly([(16,29),(32,29),(37,36),(40,40),(38,44),(12,44),(7,41),(8,38)],deep)
        poly([(15,32),(23,35),(30,32),(35,37),(29,39),(17,40),(11,38)],jade)
        line([(12,40),(18,42),(32,42),(37,40)],ivory)
    else:
        poly([(17,25),(30,25),(30,37),(33,45),(38+tail,52),(34+tail,54),(29,52),(29,57),(22,57),(17,54),(11-stride,56),(10-stride,53),(15,42)],deep)
        poly([(18,31),(26,32),(25,43),(23,52),(18,55),(13-stride,53),(16,45)],jade)
        poly([(15,28),(19,28),(21,34),(18,47),(14-stride,53),(10-stride,54),(14,42)],ivory)
        poly([(24,30),(29,28),(29,37),(32,45),(36+tail,51),(33+tail,52),(27,47),(23,52),(22,51)],cloth)
        for x in [15,18,26]: line([(x+3,37),(x+1,46),(x-1,51)],pale if x<20 else jade)
        line([(11-stride,54),(15,53),(19,51)],gold)
    poly([(20,17),(26,17),(30,19),(32,26),(30,31),(27,32),(17,31),(15,27),(16,21)],cloth)
    poly([(20,17),(23,19),(27,17),(28,19),(25,23),(21,27),(18,27),(22,21),(18,19)],ivory)
    line([(20,18),(23,21),(19,26)],white)
    # Opposite arms swing, or fold over the knees when seated.
    if sitting:
        for pts in [[(16,20),(19,21),(19,27),(24,30),(21,33),(14,29),(13,26)],
                    [(28,20),(31,21),(33,28),(27,33),(23,31),(27,28)]]:
            poly(pts,pale)
        line([(19,29),(23,31),(26,30)],skin,2)
    else:
        for x,sign in [(15,-1),(29,1)]:
            dx=(stride*sign if side else sign)
            poly([(x,19),(x+3,20),(x+3+dx,28),(x+4+dx,33),(x+2+dx,36),(x-3+dx,34),(x-2,27)],pale if sign==-1 else cloth)
            line([(x-3+dx,32),(x+2+dx,34),(x+4+dx,32)],ivory,2)
            line([(x+dx,35),(x+1+dx,36)],skin,2)
    line([(16,29),(23,30),(29,28)],red,3)
    line([(18,29),(22,30)],gold);dot(25,29,white)
    poly([(28,29),(30,31),(33,35),(37+tail,36),(39+tail,35),(36+tail,39),(32,38),(29,35)],red)
    line([(32,36),(36+tail,38)],redlight)
    # Ink-black topknot and pins have a distinct silhouette on every turn.
    poly([(18,7),(21,5),(26,5),(29,8),(29,14),(26,18),(22,19),(18,16),(16,12)],hair)
    if not back:
        poly([(18,9),(23,8),(26,10),(26,15),(23,18),(20,17),(18,15),(16 if side else 18,13)],skin)
        line([(18,11),(21,10)],"#f8d9b3")
        dot(18 if side else 20,13,ink)
        if not side:dot(24,12,ink)
        line([(20,16),(22,16)],"#ac786a")
    poly([(16,11),(17,7),(19,5),(24,4),(28,6),(30,10),(29,15),(27,18),(26,14),(26,10),(23,8),(21,10),(20,11),(20,9),(17,12)],hair)
    if back:poly([(17,9),(27,8),(30,13),(28,20),(30,25),(28,30),(26,27),(25,22),(23,25),(21,24),(21,17)],hair)
    line([(18,8),(22,6),(26,6)],hairlight)
    poly([(22,5),(21,3),(22,1),(26,1),(29,3),(28,6)],hair)
    line([(22,3),(24,2),(26,3)],hairlight)
    line([(21,6),(30,4)],gold);dot(31,4,white)
    line([(26,6),(30,8),(32,12),(36+tail,14),(38+tail,13)],red,2)
    line([(31,9),(33,12),(36+tail,13)],redlight)
    return ImageOps.mirror(img) if direction=="right" and not sitting else img

sheet = Image.new("RGBA",(48*6,64*4))
for row, face in enumerate(("down","left","right","up")):
    for col in range(6): sheet.paste(figure(face,col),(48*col,64*row))
sheet.save(dest,optimize=True)
