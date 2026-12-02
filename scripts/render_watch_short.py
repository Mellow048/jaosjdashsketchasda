#!/usr/bin/env python3
"""Render the repository's timed Watch short as an illustrated, narration-synced MP4.

This is a deterministic CPU fallback render path: no browser, CDN, GPU, or external image assets.
Usage: .venv/bin/python scripts/render_watch_short.py
"""
from __future__ import annotations
import json, math, os, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
W, H, FPS = 720, 1280, 24
TIMINGS = json.loads((ROOT / 'audio/timings.json').read_text())
STORY = json.loads((ROOT / 'storyboards/watch_stopped_bullet.json').read_text())
WORDS = TIMINGS['words']
DURATION = float(TIMINGS['duration'])
OUT = ROOT / 'output/watch-stopped-bullet.mp4'

FONT_REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT_SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
FONT_SERIF_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'

def font(size, bold=False, serif=False):
    path = FONT_SERIF_BOLD if serif and bold else FONT_SERIF if serif else FONT_BOLD if bold else FONT_REG
    return ImageFont.truetype(path, size)

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x):
    x = clamp(x); return x*x*(3-2*x)
def mix(a,b,t): return a+(b-a)*t

def rounded(d, box, r, fill, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def text_center(d, xy, txt, ft, fill, stroke=0, stroke_fill=(0,0,0)):
    d.text(xy, txt, font=ft, fill=fill, anchor='mm', stroke_width=stroke, stroke_fill=stroke_fill)

def paper_texture(im, seed=1, amount=1100):
    d=ImageDraw.Draw(im, 'RGBA')
    # Subtle ink/paper flecks, stable per frame/scene but not noisy enough to obscure detail.
    for i in range(amount):
        x=(i*137+seed*71)%W; y=(i*263+seed*43)%H
        alpha=10+((i*17+seed)%20)
        if i%4: d.line((x,y,x+2+(i%4),y+1), fill=(28,35,42,alpha), width=1)
        else: d.ellipse((x,y,x+1,y+1), fill=(28,35,42,alpha))

def gradient_bg(top, bottom):
    im=Image.new('RGB',(W,H)); pix=im.load()
    for y in range(H):
        t=y/(H-1); c=tuple(round(mix(top[k],bottom[k],t)) for k in range(3))
        for x in range(W): pix[x,y]=c
    return im

def draw_window(d,x,y,w,h,night=False):
    rounded(d,(x-10,y-10,x+w+10,y+h+10),24,(73,54,42),outline=(31,32,36),width=5)
    rounded(d,(x,y,x+w,y+h),15,(61,87,113) if night else (211,194,155),outline=(235,216,177),width=4)
    # broad panes / drifting rainy highlights
    d.line((x+w*.5,y,x+w*.5,y+h),fill=(40,44,50),width=8)
    d.line((x,y+h*.51,x+w,y+h*.51),fill=(40,44,50),width=8)
    if night:
        for k in range(11):
            xx=x+18+(k*37)%(w-35); yy=y+20+(k*53)%(h-40)
            d.line((xx,yy,xx-8,yy+35),fill=(171,191,200,130),width=2)

def draw_watch(d,cx,cy,r,damaged=False,shine=0.0):
    brass=(207,159,66); dark=(64,48,30); face=(244,225,175)
    d.ellipse((cx-r-8,cy-r-8,cx+r+8,cy+r+8),fill=dark,outline=(25,25,29),width=max(2,int(r*.1)))
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=brass,outline=(248,215,133),width=max(2,int(r*.1)))
    d.ellipse((cx-r*.78,cy-r*.78,cx+r*.78,cy+r*.78),fill=face,outline=(96,69,36),width=max(1,int(r*.045)))
    # hands and minute ticks
    for i in range(12):
        a=i*math.pi/6; r0=r*.61; r1=r*.7
        d.line((cx+math.sin(a)*r0,cy-math.cos(a)*r0,cx+math.sin(a)*r1,cy-math.cos(a)*r1),fill=(75,57,34),width=max(1,int(r*.04)))
    d.line((cx,cy,cx+r*.33,cy-r*.42),fill=(53,44,34),width=max(2,int(r*.05)))
    d.line((cx,cy,cx-r*.28,cy+r*.18),fill=(53,44,34),width=max(2,int(r*.04)))
    d.ellipse((cx-r*.07,cy-r*.07,cx+r*.07,cy+r*.07),fill=(50,42,32))
    # top bow/crown and chain
    d.rounded_rectangle((cx-r*.19,cy-r-20,cx+r*.19,cy-r+8),radius=5,fill=brass,outline=dark,width=2)
    d.arc((cx-r*.27,cy-r-33,cx+r*.27,cy-r-5),180,360,fill=brass,width=max(3,int(r*.08)))
    if damaged:
        # dramatic dent, glass fracture, stopped slug embedded at the edge
        d.arc((cx-r*.67,cy-r*.4,cx+r*.25,cy+r*.64),210,340,fill=(255,248,217),width=max(2,int(r*.06)))
        d.line((cx-r*.64,cy-r*.25,cx-r*.05,cy+r*.2,cx+r*.1,cy-r*.5),fill=(87,103,110),width=max(2,int(r*.035)))
        d.ellipse((cx+r*.47,cy-r*.2,cx+r*.74,cy+r*.09),fill=(80,77,70),outline=(30,28,26),width=2)
    if shine:
        d.arc((cx-r*.83,cy-r*.83,cx+r*.83,cy+r*.83),205,270,fill=(255,246,193),width=max(3,int(r*.10)))

def draw_person(im,x,base,scale=1.0,role='detective',pose='idle',expr='neutral',t=0,coat_hole=False,watch=False,closed_eye=0,fire=False):
    d=ImageDraw.Draw(im,'RGBA')
    # role-specific palettes
    pal={
      'detective':((49,61,76),(225,217,197),(226,181,145),(60,48,42)),
      'expert':((35,83,87),(224,218,204),(239,196,164),(81,53,38)),
      'shooter':((45,48,58),(98,101,105),(196,151,124),(39,34,33)),
      'police':((35,69,103),(203,215,222),(220,174,146),(47,38,35)),
      'vendor':((98,78,57),(177,155,122),(220,174,146),(76,53,40)),
      'artist':((125,73,51),(202,178,144),(230,183,149),(48,37,33)),
      'aunt':((131,97,119),(207,193,204),(236,190,162),(98,66,52)),
    }
    coat,shirt,skin,hair=pal.get(role,pal['detective'])
    s=scale; X=lambda v:x+v*s; Y=lambda v:base+v*s
    dark=(33,31,34,255); linew=max(2,int(5*s))
    # body action drives articulated silhouette: hip and shoulders are eased, limbs have real swings.
    bob=math.sin(t*11)*5*s if pose in ('walk','run') else math.sin(t*2.7)*2*s
    lean=0
    if pose in ('run','walk'): lean=-.11 if pose=='run' else -.055
    if pose in ('kneel','impact'): lean=.16
    shoulder_y=Y(-165)+bob; hip_y=Y(-75)+bob
    # legs: separate foot plants; stride reverses continuously instead of teleporting
    stride=math.sin(t*(13 if pose=='run' else 7.2)) if pose in ('run','walk') else 0
    if pose in ('kneel','impact'):
        d.line((X(-15),hip_y,X(-42),Y(-29)),fill=dark,width=linew+8); d.line((X(-15),hip_y,X(-42),Y(-29)),fill=coat,width=linew)
        d.line((X(-42),Y(-29),X(-75),Y(-16)),fill=dark,width=linew+8); d.line((X(-42),Y(-29),X(-75),Y(-16)),fill=shirt,width=linew)
        d.line((X(15),hip_y,X(35),Y(-25)),fill=dark,width=linew+8); d.line((X(15),hip_y,X(35),Y(-25)),fill=coat,width=linew)
        d.line((X(35),Y(-25),X(68),Y(-12)),fill=dark,width=linew+8); d.line((X(35),Y(-25),X(68),Y(-12)),fill=shirt,width=linew)
    else:
        for side in [-1,1]:
            hipx=X(side*17); kx=X(side*18+stride*side*22); ky=Y(-42-abs(stride)*9)
            fx=X(side*22+stride*side*44); fy=Y(-4+max(0,stride*side)*6)
            d.line((hipx,hip_y,kx,ky),fill=dark,width=linew+9); d.line((hipx,hip_y,kx,ky),fill=coat,width=linew)
            d.line((kx,ky,fx,fy),fill=dark,width=linew+8); d.line((kx,ky,fx,fy),fill=coat,width=linew)
            d.line((fx-5*s,fy,fx+22*s,fy),fill=(35,31,30,255),width=max(3,int(9*s)))
    # torso tapered silhouette
    torso=[(X(-34),shoulder_y),(X(34),shoulder_y),(X(29),hip_y),(X(-27),hip_y)]
    d.polygon(torso,fill=coat,outline=dark)
    d.line((X(0),shoulder_y+4*s,X(0),hip_y-3*s),fill=(*shirt,185),width=max(2,int(5*s)))
    d.line((X(-25),shoulder_y+12*s,X(0),shoulder_y+23*s,X(26),shoulder_y+12*s),fill=(*shirt,240),width=max(2,int(4*s)))
    if role=='detective':
        d.polygon([(X(-6),shoulder_y+16*s),(X(0),shoulder_y+26*s),(X(7),shoulder_y+16*s),(X(2),hip_y-3*s)],fill=(137,59,50,255))
    if coat_hole:
        d.ellipse((X(10),Y(-134),X(27),Y(-117)),fill=(20,20,25,255),outline=(8,8,12,255),width=2)
        d.line((X(11),Y(-126),X(2),Y(-105)),fill=(84,42,34,255),width=max(2,int(4*s)))
    # arms with bends and hand-to-prop states
    if pose=='aim':
        # both arms level, pistol fully supported by both hands
        for side in [-1,1]:
            sx=X(side*27); sy=shoulder_y+18*s; ex=X(48); ey=Y(-119); hx=X(89); hy=Y(-121)
            d.line((sx,sy,ex,ey,hx,hy),fill=dark,width=linew+8,joint='curve'); d.line((sx,sy,ex,ey,hx,hy),fill=coat,width=linew)
        # compact pistol, with muzzle flash on the firing beat
        d.rounded_rectangle((X(80),Y(-137),X(127),Y(-123)),radius=max(2,int(3*s)),fill=(31,32,36,255),outline=(13,14,18,255),width=2)
        d.polygon([(X(94),Y(-124)),(X(108),Y(-122)),(X(105),Y(-98)),(X(91),Y(-101))],fill=(34,35,39,255))
        if fire:
            d.polygon([(X(127),Y(-130)),(X(156),Y(-143)),(X(148),Y(-130)),(X(161),Y(-119)),(X(128),Y(-124))],fill=(255,220,110,235))
    elif pose in ('hands_up','shock'):
        for side in [-1,1]:
            sx=X(side*27); ex=X(side*55); hy=Y(-238+math.sin(t*3+side)*3)
            d.line((sx,shoulder_y,ex,Y(-190),X(side*49),hy),fill=dark,width=linew+8); d.line((sx,shoulder_y,ex,Y(-190),X(side*49),hy),fill=coat,width=linew)
            d.ellipse((X(side*49-7),hy-8*s,X(side*49+7),hy+8*s),fill=skin,outline=dark,width=2)
    elif pose in ('inspect','pull_watch','hold_watch'):
        # The detective's wrist physically reaches and presents the watch; the object is attached to that hand.
        if pose=='inspect':
            d.line((X(-27),shoulder_y,X(-53),Y(-112),X(-31),Y(-90)),fill=dark,width=linew+8); d.line((X(-27),shoulder_y,X(-53),Y(-112),X(-31),Y(-90)),fill=coat,width=linew)
            d.line((X(27),shoulder_y,X(49),Y(-113),X(31),Y(-95)),fill=dark,width=linew+8); d.line((X(27),shoulder_y,X(49),Y(-113),X(31),Y(-95)),fill=coat,width=linew)
        elif pose=='pull_watch':
            pull=ease((t-.82)/.38)
            d.line((X(-27),shoulder_y,X(-54),Y(-128),X(-34),Y(-132)),fill=dark,width=linew+8); d.line((X(-27),shoulder_y,X(-54),Y(-128),X(-34),Y(-132)),fill=coat,width=linew)
            ex=mix(46,63,pull); hx=mix(23,86,pull); hy=mix(-113,-145,pull)
            d.line((X(27),shoulder_y,X(ex),Y(mix(-120,-146,pull)),X(hx),Y(hy)),fill=dark,width=linew+8); d.line((X(27),shoulder_y,X(ex),Y(mix(-120,-146,pull)),X(hx),Y(hy)),fill=coat,width=linew)
            d.ellipse((X(hx-6),Y(hy-6),X(hx+7),Y(hy+7)),fill=skin,outline=dark,width=2)
        else:
            d.line((X(-27),shoulder_y,X(-52),Y(-137),X(-26),Y(-132)),fill=dark,width=linew+8); d.line((X(-27),shoulder_y,X(-52),Y(-137),X(-26),Y(-132)),fill=coat,width=linew)
            d.line((X(27),shoulder_y,X(58),Y(-145),X(83),Y(-142)),fill=dark,width=linew+8); d.line((X(27),shoulder_y,X(58),Y(-145),X(83),Y(-142)),fill=coat,width=linew)
            d.ellipse((X(77),Y(-148),X(90),Y(-136)),fill=skin,outline=dark,width=2)
            draw_watch(d,X(98),Y(-142),18*s,damaged=True,shine=.35)
    elif pose=='reach':
        # deliberate reach down to the desk: shoulder, elbow, wrist move on a curved path
        reach=clamp(t/0.65)
        sx=X(27); sy=shoulder_y
        ex=mix(X(43),X(79),reach); ey=mix(Y(-122),Y(-72),reach)
        hx=mix(X(33),X(86),reach); hy=mix(Y(-94),Y(-145),reach)
        d.line((sx,sy,ex,ey,hx,hy),fill=dark,width=linew+9); d.line((sx,sy,ex,ey,hx,hy),fill=coat,width=linew)
        d.ellipse((hx-7*s,hy-6*s,hx+8*s,hy+7*s),fill=skin,outline=dark,width=2)
        # little curved motion accents are drawn only during the intentional reach
        if reach<.9:
            d.arc((hx-18*s,hy-18*s,hx+21*s,hy+20*s),205,305,fill=(227,215,186,175),width=max(1,int(2*s)))
    else:
        arm_swing=stride*15*s if pose in ('walk','run') else 0
        for side in [-1,1]:
            sx=X(side*27); ex=X(side*39+arm_swing); ey=Y(-104); hx=X(side*34+arm_swing); hy=Y(-70)
            d.line((sx,shoulder_y,ex,ey,hx,hy),fill=dark,width=linew+8); d.line((sx,shoulder_y,ex,ey,hx,hy),fill=coat,width=linew)
            d.ellipse((hx-6*s,hy-6*s,hx+6*s,hy+6*s),fill=skin,outline=dark,width=2)
    # head, neck, hair and facial performance. Eye openness is an actual continuous parameter.
    headx=X(lean*34); heady=Y(-214)+bob
    d.rounded_rectangle((headx-12*s,Y(-184)+bob,headx+12*s,Y(-158)+bob),radius=5*s,fill=skin)
    d.ellipse((headx-37*s,heady-49*s,headx+37*s,heady+43*s),fill=skin,outline=dark,width=max(2,int(4*s)))
    # haircut / cap distinguishes roles
    if role=='vendor':
        d.pieslice((headx-40*s,heady-54*s,headx+41*s,heady+4*s),180,360,fill=(55,49,43,255),outline=dark,width=3)
        d.rounded_rectangle((headx-46*s,heady-25*s,headx+43*s,heady-16*s),radius=4*s,fill=(66,57,48,255),outline=dark,width=2)
    elif role=='detective':
        d.pieslice((headx-39*s,heady-55*s,headx+39*s,heady+7*s),180,360,fill=hair,outline=dark,width=2)
    else:
        d.pieslice((headx-39*s,heady-55*s,headx+39*s,heady+8*s),180,360,fill=hair,outline=dark,width=2)
    # eyebrow and eyelid reaction with a true half-lidded phase on the reveal/pull.
    eye_open=clamp(closed_eye)
    if expr=='shock': eye_open=1.0
    elif expr=='sad': eye_open=.55
    else: eye_open=.85
    for side in [-1,1]:
        ex=headx+side*14*s; ey=heady-4*s
        d.ellipse((ex-8*s,ey-7*s*eye_open,ex+8*s,ey+7*s*eye_open),fill=(248,239,218,255),outline=dark,width=max(1,int(2*s)))
        if eye_open>.16: d.ellipse((ex-2.4*s,ey-2.3*s,ex+2.4*s,ey+2.3*s),fill=(28,28,32,255))
        brow_y=ey-13*s-(6*s if expr=='shock' else 0)
        d.line((ex-8*s,brow_y,ex+7*s,brow_y-2*s),fill=dark,width=max(2,int(3*s)))
    # nose + mouth
    d.line((headx,heady-1*s,headx-3*s,heady+11*s,headx+5*s,heady+12*s),fill=(120,78,62,255),width=max(1,int(2*s)))
    my=heady+24*s
    if expr=='shock': d.ellipse((headx-6*s,my-2*s,headx+6*s,my+12*s),fill=(62,29,35,255),outline=dark,width=2)
    elif expr=='happy': d.arc((headx-13*s,my-8*s,headx+13*s,my+11*s),5,170,fill=dark,width=max(2,int(3*s)))
    elif expr=='sad': d.arc((headx-10*s,my,headx+10*s,my+12*s),190,350,fill=dark,width=max(2,int(3*s)))
    else: d.line((headx-8*s,my+2*s,headx+8*s,my+2*s),fill=dark,width=max(2,int(3*s)))
    if expr=='shock':
        d.line((headx-47*s,heady-48*s,headx-57*s,heady-65*s),fill=(252,235,190,210),width=3)
        d.line((headx+45*s,heady-44*s,headx+58*s,heady-58*s),fill=(252,235,190,210),width=3)
    # coat chain / pocket watch glint
    if watch:
        d.line((X(12),Y(-135),X(29),Y(-111),X(16),Y(-96)),fill=(213,168,73,255),width=max(2,int(3*s)))
        d.ellipse((X(11),Y(-101),X(22),Y(-90)),fill=(221,177,79,255),outline=(70,48,23,255),width=1)

def scene_bg(scene, t, index, beat=None):
    if scene=='atelier':
        im=gradient_bg((68,60,53),(29,33,42)); d=ImageDraw.Draw(im,'RGBA')
        draw_window(d,72,210,220,300,night=True)
        # loose graphite room contours and warm window bounce make the set feel illustrated
        for k in range(23):
            yy=130+k*26; d.line((0,yy,720,yy+math.sin(k)*4),fill=(231,207,162,9),width=1)
        for k in range(34):
            xx=(k*71+index*13)%720; yy=(k*137+29)%780
            d.line((xx,yy,xx+9,yy+5),fill=(232,218,190,20),width=1)
        # panelled wall, lamp cone, cabinets
        for x in range(0,W,120): d.line((x,95,x,780),fill=(221,191,139,34),width=2)
        d.polygon([(478,190),(690,205),(580,570),(390,540)],fill=(239,188,104,22))
        rounded(d,(414,566,720,888),18,(73,54,40),outline=(30,27,25),width=5)
        for yy in [635,719,803]: d.line((423,yy,710,yy),fill=(159,122,76,80),width=3)
        # foreground desk
        d.polygon([(0,855),(720,824),(720,1110),(0,1155)],fill=(101,69,45,255),outline=(37,29,26,255))
        d.line((0,856,720,825),fill=(211,161,93,255),width=12)
        # desk clutter
        d.polygon([(75,880),(240,870),(267,965),(92,979)],fill=(223,212,183,255),outline=(51,42,34,255))
        for j in range(5): d.line((98,895+j*12,220,889+j*12),fill=(119,107,91,130),width=2)
        if beat is None or beat['start'] < 1.55:
            draw_watch(d,534,869,51,shine=.3)
        d.arc((460,767,626,905),185,351,fill=(193,197,200,210),width=7); d.line((543,903,540,950),fill=(119,127,133,220),width=6)
        return im
    if scene=='street':
        im=gradient_bg((26,39,56),(45,54,61)); d=ImageDraw.Draw(im,'RGBA')
        # London alley silhouettes and brick facades
        d.polygon([(0,150),(222,150),(255,830),(0,896)],fill=(91,66,58,255))
        d.polygon([(720,100),(470,135),(433,820),(720,885)],fill=(74,65,63,255))
        for side in [0,1]:
            for row in range(8):
                yy=180+row*75
                for col in range(3):
                    xx=(18+col*68 if side==0 else 530+col*65)
                    rounded(d,(xx,yy,xx+43,yy+52),7,(37,48,65,255),outline=(35,30,30,255),width=3)
                    d.line((xx+21,yy,xx+21,yy+52),fill=(29,33,42,255),width=3)
        # vanishing street and wet cobbles
        d.polygon([(220,360),(500,360),(720,1000),(0,1000)],fill=(50,59,66,255))
        d.polygon([(0,1000),(720,970),(720,1150),(0,1140)],fill=(34,39,44,255))
        for k in range(13):
            yy=1030+k*13; dx=(yy-970)*.46
            d.line((max(0,dx),yy,min(W,720-dx),yy-5),fill=(183,183,168,35),width=2)
        # rain and distant smoke
        for k in range(48):
            xx=(k*97+int(t*110))%W; yy=(k*173+int(t*260))%950
            d.line((xx,yy,xx-9,yy+30),fill=(190,207,220,75),width=2)
        d.ellipse((288,240,448,330),fill=(188,192,197,18))
        return im
    # bright conservation lab with calm neutral paper tones
    im=gradient_bg((196,215,213),(100,134,139)); d=ImageDraw.Draw(im,'RGBA')
    rounded(d,(32,190,688,585),25,(42,64,72,255),outline=(29,43,49,255),width=5)
    for row in range(3):
        yy=230+row*108; d.line((52,yy,665,yy),fill=(204,195,167,255),width=7)
        for col in range(7):
            xx=65+col*84; h=45+(col*31+row*19)%44
            rounded(d,(xx,yy-h-7,xx+53,yy-7),6,(114+col*3,103+row*8,81+col*5,255),outline=(42,41,40,255),width=2)
    # practical inspection lamp and tabletop
    d.polygon([(0,830),(720,800),(720,1112),(0,1150)],fill=(76,93,87,255),outline=(35,43,42,255))
    d.line((0,830,720,800),fill=(214,205,180,255),width=12)
    d.line((590,240,550,450,488,525),fill=(35,48,52,255),width=14)
    d.polygon([(550,445),(660,462),(622,504),(522,489)],fill=(31,42,48,255))
    d.polygon([(535,494),(648,503),(594,684),(492,666)],fill=(234,226,207,22))
    return im

def current_word(t):
    active=None
    for w in WORDS:
        if w['start'] <= t < w['end']:
            active=w; break
        if w['start']<=t: active=w
    return active

def select_beat(t):
    for i,b in enumerate(STORY['beats']):
        if b['start'] <= t < b['end']: return i,b
    return len(STORY['beats'])-1,STORY['beats'][-1]

def camera_crop(im, beat, p, t):
    cam=beat.get('camera',{})
    # Strong but restrained push-in plus the authored aim/look drift. Vary focal point with story action.
    zoom0=1.055 if beat['scene']=='street' else 1.035
    zoom=zoom0 + (0.075 if beat.get('mood')=='fear' else .045)*ease(p)
    if beat.get('label','').startswith('Lab Cut 2'): zoom += .05
    # Move framing toward action: table/watch -> chest -> hands/watch -> face.
    focus_x=.50; focus_y=.48
    if 'Ambush' in beat.get('label',''): focus_x=.55; focus_y=.48
    if 'Bullet Strikes' in beat.get('label',''): focus_x=.51; focus_y=.52
    if 'Pulls Watch' in beat.get('label',''): focus_x=.53; focus_y=.54
    if 'Magnifier' in beat.get('label',''): focus_x=.54; focus_y=.47
    nw,nh=int(W*zoom),int(H*zoom)
    im=im.resize((nw,nh),Image.Resampling.LANCZOS)
    ox=int((nw-W)*focus_x); oy=int((nh-H)*focus_y)
    im=im.crop((ox,oy,ox+W,oy+H))
    # brief camera impact kick on the chest strike, naturally decaying
    if 'Bullet Strikes' in beat.get('label',''):
        impact=clamp(1-abs(t-10.06)/.28)
        if impact:
            from PIL import ImageChops
            im=ImageChops.offset(im,int(math.sin(t*90)*9*impact),int(math.cos(t*83)*6*impact))
    return im

def actor_layout(i,beat,t):
    p=ease((t-beat['start'])/max(.01,beat['end']-beat['start']))
    scene=beat['scene']; actors=beat.get('actors',[])
    # staged compositions authored per beat, with actual screen-space travel and pose transitions.
    if scene=='atelier':
        x=432 if i==0 else 210; base=1050
        if i==0 and beat['start']<1.55: x=430-10*p
        if i==0 and 1.55<=beat['start']<3.3:
            phase=(t-1.55)/1.75
            pose='reach' if phase<.34 else 'pull_watch' if phase<.78 else 'idle'
            x=420
        elif i==0 and beat['start']>=3.3:
            x=mix(170,540,p); base=1070; pose='walk'
        else: pose='inspect'
        expr='neutral'; scale=1.23 if beat['start']<3.3 else 1.04
        return x,base,scale,pose,expr
    if scene=='street':
        label=beat.get('label','')
        if 'Ambush' in label:
            # Shooter is screen-left, aimed across the alley toward the detective at center-right.
            if i==0: return 112,1068,.84,'aim','angry'
            return 408,1070,1.20,'walk','shock'
        if 'Crowd' in label:
            role=actors[i].get('archetype','') if i<len(actors) else ''
            if role=='vendor': return mix(585,645,p),1080,.82,'run','shock'
            if role=='aunt_young': return mix(500,585,p),1080,.80,'run','shock'
            if role=='shooter': return 112,1060,.78,'aim','angry'
            return mix(405,410,p),1080,1.16,'hands_up','shock'
        if 'Bullet Strikes' in label: return 388,1090,1.26,'impact','shock'
        if 'Bullet Strikes' in label: return 330,1090,1.26,'impact','shock'
        if 'Pulls Watch' in label: return 355,1080,1.30,'pull_watch','shock' if t>12.85 else 'sad'
        if 'Brass' in label:
            if i==0:return 368,1080,1.20,'hold_watch','happy'
            if actors[i].get('archetype')=='police_chief':return mix(52,190,p),1080,.88,'run','angry'
            return 215,1060,.76,'hands_up','shock'
        if 'Saved' in label:
            if i==0:return 360,1070,1.18,'hold_watch','happy'
            if actors[i].get('archetype')=='police_chief':return 190,1060,.80,'idle','angry'
            return 220,1060,.76,'hands_up','shock'
    # lab scenes: composition changes as story moves from action to evidence and valuation.
    label=beat.get('label','')
    if 'Restoration Table' in label:
        if i==0:return 245,1080,1.03,'idle','neutral'
        if i==1:
            approach=clamp(p/.56)
            return mix(670,500,ease(approach)),1082,1.08,('walk' if p<.56 else 'inspect'),'neutral'
        return 92,1080,.80,'idle','neutral'
    if 'Magnifier' in label:
        if i==0:return 455,1080,1.10,'inspect','shock' if t>23.35 else 'neutral'
        return 242,1080,.95,'idle','neutral'
    if '3D Pocket' in label:
        if i==0:return 470,1080,1.12,'inspect','shock'
        return 240,1080,.94,'idle','shock'
    if 'Double Shock' in label:
        return (500 if i==0 else 235),1080,1.13,('shock' if i==0 else 'hands_up'),'shock'
    return (285 if i==0 else 480),1080,1.15,('hands_up' if i==0 else 'hold_watch'),'happy'

def draw_overlays(im, beat_idx, beat, t, frame):
    d=ImageDraw.Draw(im,'RGBA'); p=(t-beat['start'])/max(.01,beat['end']-beat['start'])
    label=beat.get('label','')
    # Upper editorial slug with deliberate negative space around face/eyes.
    rounded(d,(30,45,690,125),23,(10,15,22,164),outline=(245,231,199,80),width=2)
    title=label.upper()
    if len(title)>36: title=title[:34]+'…'
    text_center(d,(360,85),title,font(22,True),(248,238,215,255),1,(15,18,22))
    # Hero word, timed from actual spoken-word alignment rather than beat fractions.
    word=current_word(t)
    if word:
        value=word['word'].strip('.,!?;:').upper()
        if value:
            # Timed emphasis on reveal terms, authored ahead of/at narration landing.
            key=value in {'WATCH','BULLET','SHATTERED','MILLIMETERS','MAGNIFICATION','PROVED','DOLLARS','COLD'}
            sz=58 if key else 48
            ft=font(sz,True)
            bbox=d.textbbox((0,0),value,font=ft,stroke_width=3); tw=bbox[2]-bbox[0]
            boxw=min(660,tw+52); cy=1125
            rounded(d,(360-boxw/2,cy-44,360+boxw/2,cy+45),20,(15,19,25,204),outline=(248,211,103,220) if key else (255,255,255,50),width=3 if key else 1)
            text_center(d,(360,cy),value,ft,(255,216,97,255) if key else (255,255,249,255),3,(16,20,26))
    # Beat progress line: tactile editorial pacing cue.
    d.rounded_rectangle((30,1232,690,1240),radius=4,fill=(255,255,255,50))
    d.rounded_rectangle((30,1232,30+660*clamp(p),1240),radius=4,fill=(248,204,87,245))
    # brief white flare/impact flash timed on the shot, not a random effect.
    if 'Ambush' in label and 6.08<=t<=6.32:
        alpha=int(34*(1-abs(t-6.20)/.12)); ImageDraw.Draw(im,'RGBA').rectangle((0,0,W,H),fill=(255,242,208,alpha))
    if 'Bullet Strikes' in label and 10.00<=t<=10.28:
        alpha=int(48*(1-abs(t-10.08)/.2)); ImageDraw.Draw(im,'RGBA').rectangle((0,0,W,H),fill=(242,215,160,alpha))
    return im

def render_frame(t,frame):
    i,beat=select_beat(t); p=clamp((t-beat['start'])/max(.01,beat['end']-beat['start']))
    im=scene_bg(beat['scene'],t,i,beat)
    paper_texture(im, seed=i+31, amount=820)
    # Scene-specific foreground stakes and physical evidence
    if beat['scene']=='street':
        d=ImageDraw.Draw(im,'RGBA')
        if 'Ambush' in beat.get('label','') or 'Crowd' in beat.get('label',''):
            # tracer leads from muzzle toward the detective; continuity is locked across cuts.
            q=clamp((t-6.15)/3.95)
            # muzzle at the shooter's supported pistol hand, traveling toward the detective's breast pocket
            x0,y0=225,962; x1,y1=mix(244,388,q),mix(970,924,q)
            d.line((x0,y0,x1,y1),fill=(255,222,131,190),width=5)
            d.line((x0,y0,x1,y1),fill=(255,248,215,230),width=2)
        if 'Bullet Strikes' in beat.get('label',''):
            # inset chest-to-watch pointer makes the cause/effect unmissable
            rounded(d,(475,294,686,454),18,(10,17,24,175),outline=(239,207,125,195),width=3)
            draw_watch(d,580,375,49,damaged=True,shine=.5)
            d.line((489,453,388,673),fill=(250,210,113,210),width=4)
        if 'Pulls Watch' in beat.get('label',''):
            q=clamp((t-12.1)/.7)
            # Explicit macro insert, connected to the physical hand by a leader line.
            rounded(d,(411,292,685,647),25,(12,20,28,224),outline=(246,211,126,220),width=3)
            text_center(d,(548,326),'POCKET WATCH · CLOSE-UP',font(17,True),(247,228,186,255))
            draw_watch(d,548,477,94 if q>.4 else 72,damaged=True,shine=.75)
            if t>12.35:
                for k in range(8):
                    a=k*math.pi/4+t*.35; r0=112; r1=139+10*math.sin(t*10+k)
                    d.line((548+math.cos(a)*r0,477+math.sin(a)*r0,548+math.cos(a)*r1,477+math.sin(a)*r1),fill=(250,211,110,170),width=3)
            d.line((431,628,401,766),fill=(246,211,126,150),width=3)
        if 'Brass' in beat.get('label','') or 'Saved' in beat.get('label',''):
            draw_watch(d,489,514,69,damaged=True,shine=.72)
            rounded(d,(45,185,293,267),18,(11,17,24,178),outline=(249,207,101,150),width=2)
            text_center(d,(169,226),'MILLIMETERS',font(23,True),(255,224,153,255))
    elif beat['scene']=='atelier' and beat['start']<1.55:
        d=ImageDraw.Draw(im); d.line((469,873,530,868),fill=(108,74,48),width=3)
    elif beat['scene']=='art_lab':
        d=ImageDraw.Draw(im,'RGBA')
        if 'Magnifier' in beat.get('label',''):
            # magnification circle anchored over watch; scanning sweep visibly traces evidence
            cx,cy=520,640; r=82
            d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(209,233,227,55),outline=(33,50,53,255),width=11)
            d.ellipse((cx-r+12,cy-r+12,cx+r-12,cy+r-12),outline=(250,234,188,180),width=3)
            d.line((cx+57,cy+58,489,975),fill=(34,48,52,255),width=16)
            d.ellipse((480,967,499,986),fill=(239,195,161,255),outline=(33,50,53,255),width=3)
            draw_watch(d,cx,cy,38,damaged=True,shine=.4)
            sx=cx-r+20+((t-beat['start'])*53)%(2*r-40)
            d.line((sx,cy-r+19,sx,cy+r-19),fill=(255,244,204,150),width=3)
        elif 'Pocket' in beat.get('label',''):
            draw_watch(d,357,620,122,damaged=True,shine=.7)
            rounded(d,(100,755,620,830),18,(16,24,29,190),outline=(245,212,137,150),width=2)
            text_center(d,(360,793),'DENTED BRASS • STOPPED LEAD',font(22,True),(255,234,183,255))
        elif 'Double Shock' in beat.get('label',''):
            rounded(d,(144,300,576,455),28,(15,22,29,220),outline=(255,213,104,240),width=4)
            text_center(d,(360,376),'$250,000',font(66,True),(255,220,113,255),3,(16,20,25))
        else:
            draw_watch(d,360,640,76,damaged=True,shine=.55)
            if 'Climax' in beat.get('label',''):
                rounded(d,(95,270,625,432),30,(14,20,28,220),outline=(255,213,104,245),width=4)
                text_center(d,(360,350),'$250,000',font(78,True),(255,224,119,255),3,(14,20,26))
    # Characters animated continuously through their staged poses/actions.
    actors=beat.get('actors',[])
    for j,a in enumerate(actors):
        x,base,s,pose,expr=actor_layout(j,beat,t)
        role=a.get('archetype','detective')
        if role=='police_chief': role='police'
        if role in ('ref_guy','expert'): role='expert'
        if role=='aunt_young': role='aunt'
        action_time=t-beat['start']
        # Staged causality: recoil, look to the breast pocket, then reveal the watch to camera.
        if 'Pulls Watch' in beat.get('label','') and j==0 and t<12.55: pose='impact'
        eye=.36 if ('Pulls Watch' in beat.get('label','') and t<12.45) else .78
        draw_person(im,x,base,s,role,pose,expr,action_time,coat_hole=bool(a.get('coatHole')),watch=bool(a.get('coatWatch')),closed_eye=eye,fire=(role=='shooter' and abs(t-6.22)<.075))
    # First theft beat: watch is attached to the hand throughout the reach, then follows the hand into the pocket.
    if beat['scene']=='atelier' and 1.55 <= beat['start'] < 3.3:
        q=clamp((t-1.55)/1.75)
        hand=(534.0,869.0)
        wrist=(420+86*1.23,1050-145*1.23)
        pocket=(420+20*1.23,1050-126*1.23)
        if q<.34:
            cx,cy=hand; radius=39
        elif q<.67:
            r=ease((q-.34)/.33); cx=mix(hand[0],wrist[0],r); cy=mix(hand[1],wrist[1],r); radius=39-17*r
        elif q<.86:
            r=ease((q-.67)/.19); cx=mix(wrist[0],pocket[0],r); cy=mix(wrist[1],pocket[1],r); radius=22
        else:
            r=clamp((1-q)/.14); cx,cy=pocket; radius=22*r
        if radius>2:
            draw_watch(ImageDraw.Draw(im,'RGBA'),cx,cy,radius,shine=.35)
        if q>.76:
            d=ImageDraw.Draw(im,'RGBA'); d.line((pocket[0],pocket[1],pocket[0]+10, pocket[1]+34),fill=(221,177,79,255),width=4)
    # The lifted prop stays anchored to the detective's palm after it clears his coat.
    if beat['scene']=='street' and 'Pulls Watch' in beat.get('label','') and t>=12.55:
        q=ease((t-12.55)/.30)
        px=mix(355+24*1.30,355+101*1.30,q)
        py=mix(1080-121*1.30,1080-145*1.30,q)
        draw_watch(ImageDraw.Draw(im,'RGBA'),px,py,21,damaged=True,shine=.45)
    # Impact debris is anchored to the breast-pocket strike and falls under gravity.
    if 'Bullet Strikes' in beat.get('label','') and 10.05<t<11.3:
        d=ImageDraw.Draw(im,'RGBA'); age=t-10.05
        for k in range(10):
            xx=344+math.sin(k*2.4)*(15+age*28); yy=880+math.cos(k*2.4)*13+age*125+0.5*80*age*age
            if yy<1070: d.ellipse((xx-3,yy-4,xx+3,yy+4),fill=(222,180,83,int(230*(1-age/1.5))))
    # Pacing, light, grade, authored camera drift, and word-by-word kinetic text.
    im=camera_crop(im,beat,p,t)
    # Soft, proper-edge vignette: preserve bright subjects and legible graphite midtones.
    vign=Image.new('L',(180,320),0); vd=ImageDraw.Draw(vign); vd.ellipse((-15,-18,195,338),fill=255)
    vign=vign.filter(ImageFilter.GaussianBlur(22)).resize((W,H),Image.Resampling.BICUBIC)
    shade=Image.new('RGB',(W,H),(9,13,18)); im=Image.composite(im,shade,vign)
    im=draw_overlays(im,i,beat,t,frame)
    return im.convert('RGB')

def main():
    OUT.parent.mkdir(parents=True,exist_ok=True)
    ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
    tmp=OUT.with_suffix('.silent.mp4')
    cmd=[ffmpeg,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','ultrafast','-crf','20','-pix_fmt','yuv420p',str(tmp)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.PIPE)
    total=math.ceil(DURATION*FPS)
    try:
        for f in range(total):
            t=f/FPS
            proc.stdin.write(render_frame(t,f).tobytes())
            if (f+1)%120==0: print(f'Rendered {f+1}/{total} frames',flush=True)
        proc.stdin.close()
        stderr=proc.stderr.read().decode('utf8','replace')
        code=proc.wait()
        if code: raise RuntimeError(f'ffmpeg frame encode failed: {stderr}')
    except Exception:
        proc.kill(); raise
    finalcmd=[ffmpeg,'-y','-loglevel','error','-i',str(tmp),'-i',str(ROOT/'audio/narration.mp3'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(DURATION),'-movflags','+faststart',str(OUT)]
    result=subprocess.run(finalcmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    if result.returncode: raise RuntimeError(result.stderr)
    tmp.unlink(missing_ok=True)
    print(f'Wrote {OUT} ({OUT.stat().st_size/1e6:.1f} MB, {total} frames, {DURATION:.3f}s @ {FPS}fps)')

if __name__=='__main__': main()
