#!/usr/bin/env python3
"""Illustrated, narration-synced 9:16 short about hypnic jerks.
The audio was generated first; this render uses that exact male-voice narration.
Usage: .venv/bin/python scripts/render_hypnic_jerk.py
"""
from __future__ import annotations
import json, math, re, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parent.parent
AUDIO=ROOT/'audio/hypnic-jerk-narration.mp3'
SCRIPT=ROOT/'audio/hypnic-jerk-script.txt'
OUT=ROOT/'output/hypnic-jerk.mp4'
W,H,FPS=720,1280,24
TEXT=SCRIPT.read_text().strip()
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
SERIF='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'

def ft(n,b=False,s=False): return ImageFont.truetype(SERIF if s else BOLD if b else FONT,n)
def clamp(v,a=0.,b=1.):return max(a,min(b,v))
def smooth(v):v=clamp(v);return v*v*(3-2*v)
def mix(a,b,t):return a+(b-a)*t

def audio_duration(path):
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    r=subprocess.run([ff,'-hide_banner','-i',str(path),'-f','null','-'],capture_output=True,text=True)
    m=re.search(r'Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)',r.stderr)
    if not m: raise RuntimeError('Could not read narration duration')
    return int(m[1])*3600+int(m[2])*60+float(m[3])

# Approximate per-word cue times from syllabic weight and punctuation pauses.
# The narration is synthesized as one clip; these timings retain word order and cadence.
def make_word_timings(duration):
    raw=re.findall(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*[,.!?;:]?",TEXT)
    weights=[]; pauses=[]
    for word in raw:
        clean=word.strip('.,!?;:').lower()
        groups=re.findall(r'[aeiouy]+',clean)
        syllables=max(1,len(groups))
        # Function words are quick; stressed multi-syllable words earn extra screen time.
        weight=.27 + .105*syllables + .008*max(0,len(clean)-5)
        tail=.0
        if word.endswith(','): tail=.075
        elif word.endswith(('.', '?', '!')): tail=.19 if not word.endswith('?') else .23
        elif word.endswith(';'): tail=.11
        weights.append(weight); pauses.append(tail)
    start=.08; available=max(1,duration-start-.24); total=sum(weights)+sum(pauses)
    scale=available/total
    times=[]; t=start
    for word,w,p in zip(raw,weights,pauses):
        span=w*scale
        times.append({'word':word,'start':round(t,4),'end':round(t+span,4)})
        t += span+p*scale
    return times

WORDS=[]
DURATION=0.0

def word_at(query, occurrence=1):
    q=query.lower(); matches=[x['start'] for x in WORDS if x['word'].strip('.,!?;:').lower()==q]
    return matches[min(occurrence-1,len(matches)-1)] if matches else 0.0

def active_word(t):
    last=None
    for w in WORDS:
        if w['start']<=t: last=w
        else: break
    return last

def gradient(top,bottom):
    im=Image.new('RGB',(W,H)); px=im.load()
    for y in range(H):
        q=y/(H-1); col=tuple(int(mix(top[i],bottom[i],q)) for i in range(3))
        for x in range(W):px[x,y]=col
    return im

def rounded(d,box,r,fill,outline=None,width=1):d.rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=width)
def center(d,xy,text,face,fill,stroke=0,stroke_fill=(0,0,0)):
    d.text(xy,text,font=face,fill=fill,anchor='mm',stroke_width=stroke,stroke_fill=stroke_fill)

def paper(im,seed=1,count=750):
    d=ImageDraw.Draw(im,'RGBA')
    for i in range(count):
        x=(i*139+seed*43)%W; y=(i*251+seed*31)%H
        if i%3==0:d.line((x,y,x+3+(i%6),y+1),fill=(226,225,215,14),width=1)
        elif i%3==1:d.line((x,y,x+2,y+4),fill=(12,22,31,14),width=1)
        else:d.ellipse((x,y,x+1,y+1),fill=(235,227,207,20))

def bedroom(t,eyes=.15,jerk=0,relax=0):
    im=gradient((24,36,57),(47,65,78)); d=ImageDraw.Draw(im,'RGBA')
    # moon window, curtains and distant stars
    rounded(d,(65,130,310,440),22,(14,30,52,255),outline=(184,167,135,255),width=7)
    d.ellipse((102,177,156,231),fill=(236,224,181,235))
    d.ellipse((120,166,170,220),fill=(14,30,52,255))
    for i in range(22):
        x=(i*97+13)%238+70;y=(i*53+31)%286+145;r=1+(i%3)
        d.ellipse((x-r,y-r,x+r,y+r),fill=(221,227,229,140))
    d.polygon([(51,112),(119,112),(143,457),(73,472)],fill=(43,47,67,255))
    d.polygon([(256,112),(327,112),(300,460),(233,451)],fill=(42,45,65,255))
    # headboard and bed establish the sleeping body’s contact plane
    rounded(d,(125,510,690,855),35,(83,68,63,255),outline=(28,31,38,255),width=8)
    d.polygon([(0,805),(720,795),(720,1045),(0,1068)],fill=(190,177,150,255),outline=(34,37,42,255))
    d.line((0,811,720,801),fill=(233,220,190,255),width=10)
    # pillow + torso under an indigo duvet
    rounded(d,(173,634,382,809),55,(225,218,196,255),outline=(47,51,57,255),width=5)
    d.polygon([(350,695),(659,685),(720,818),(670,906),(331,873)],fill=(41,77,97,255),outline=(23,36,48,255))
    d.line((370,714,656,708),fill=(133,165,170,140),width=4)
    for k in range(12):
        xx=376+k*25; yy=735+int(math.sin(k*.7+t*.25)*7)
        d.line((xx,yy,xx+17,yy+48),fill=(191,199,183,38),width=2)
    # ear, neck, jaw and hair; head bobs only on the true jerk cue
    bounce=clamp(jerk)
    hx=305+int(bounce*15); hy=690-int(bounce*72)
    d.rounded_rectangle((hx+44,hy+38,hx+77,hy+86),radius=13,fill=(211,157,128,255))
    d.ellipse((hx-8,hy-31,hx+119,hy+105),fill=(225,177,147,255),outline=(34,32,35,255),width=5)
    d.pieslice((hx-13,hy-40,hx+123,hy+67),180,360,fill=(43,39,42,255),outline=(25,25,29,255),width=4)
    # eyes explicitly close, then open only a sliver on the narrated detail
    eye_y=hy+33; open_h=2+eyes*13
    for ex in (hx+32,hx+79):
        d.ellipse((ex-16,eye_y-open_h,ex+16,eye_y+open_h),fill=(246,237,214,255),outline=(30,31,35,255),width=3)
        if eyes>.08:d.ellipse((ex-3,eye_y-2,ex+3,eye_y+4),fill=(24,27,31,255))
        lid_y=eye_y-open_h
        d.line((ex-17,lid_y,ex,eye_y-open_h*.55,ex+17,lid_y),fill=(35,30,31,255),width=4)
    d.line((hx+23,eye_y-20,hx+48,eye_y-22),fill=(43,34,33,255),width=4)
    d.line((hx+71,eye_y-22,hx+97,eye_y-20),fill=(43,34,33,255),width=4)
    d.line((hx+59,hy+38,hx+54,hy+53,hx+64,hy+55),fill=(145,92,76,255),width=3)
    if jerk>.03:
        mouth=hy+78; d.ellipse((hx+52,mouth-2,hx+69,mouth+15),fill=(80,37,42,255))
        for k in range(6):
            xx=hx+60+math.cos(k*math.pi/3)*76; yy=hy+47+math.sin(k*math.pi/3)*60
            d.line((xx,yy,xx+math.cos(k*math.pi/3)*23,yy+math.sin(k*math.pi/3)*23),fill=(255,231,164,220),width=3)
    else:
        d.arc((hx+48,hy+69,hx+73,hy+86),190,345,fill=(95,57,53,255),width=3)
    # duvet tent kicks up under body as force transfers through the blanket
    if jerk>.04:
        k=clamp(jerk)
        d.polygon([(445,717),(515,685-105*k),(550,706-45*k),(603,703),(670,830),(605,862),(434,842)],fill=(44,86,108,255),outline=(23,36,48,255))
        # A pajama leg kicks up beneath the duvet, visibly connected to the sleeper.
        d.line((519,818,555,775-55*k,610,748-95*k),fill=(28,43,59,255),width=24)
        d.ellipse((597,731-95*k,634,757-95*k),fill=(30,37,47,255),outline=(18,24,32,255),width=3)
        d.line((450,654,475,654,484,638,494,677,506,641,516,654,541,654),fill=(245,190,104,245),width=5)
        if k>.35:center(d,(583,618),'THUMP',ft(25,True),(255,222,140,255),2,(27,30,39))
    # slow breath is a visible blanket rise, not an idle static pose
    if relax>.01:
        yy=int(770-math.sin(t*2.1)*5*relax)
        d.arc((408,yy,638,yy+110),195,342,fill=(189,202,187,115),width=3)
    # bedside clock as a grounding, non-floating prop
    rounded(d,(527,468,670,580),19,(55,57,61,255),outline=(24,26,29,255),width=5)
    d.ellipse((547,483,651,566),fill=(225,210,174,255),outline=(39,40,42,255),width=4)
    d.line((599,525,599,497),fill=(35,36,37,255),width=4);d.line((599,525,620,537),fill=(35,36,37,255),width=4)
    return im

def dream(t,fall=0,jerk=0):
    im=gradient((20,17,51),(8,16,31));d=ImageDraw.Draw(im,'RGBA')
    # spiral tunnel, perspective lines accelerate as the falling illusion peaks
    cx,cy=W//2,H//2
    for k in range(21):
        a=k*math.tau/21+t*.35
        r0=68+18*math.sin(t*2+k);r1=680
        d.line((cx+math.cos(a)*r0,cy+math.sin(a)*r0,cx+math.cos(a)*r1,cy+math.sin(a)*r1),fill=(111,137,180,45),width=2+(k%3))
    for k in range(7):
        r=95+k*78+int((t*115)%78)
        d.ellipse((cx-r,cy-r*1.4,cx+r,cy+r*1.4),outline=(95,116,171,max(22,110-k*10)),width=3)
    # simplified falling dream-self, limbs splayed and moving as one body
    y=int(490+fall*250+math.sin(t*9)*18)
    x=360+int(math.sin(t*3)*35)
    d.ellipse((x-46,y-126,x+46,y-36),fill=(224,177,149,255),outline=(18,19,31,255),width=5)
    d.pieslice((x-49,y-135,x+49,y-39),180,360,fill=(38,38,48,255),outline=(18,19,31,255),width=4)
    d.polygon([(x-52,y-38),(x+53,y-38),(x+75,y+97),(x-64,y+97)],fill=(46,81,102,255),outline=(15,20,32,255))
    # arms sweep outward, legs trail behind: visibly falling, not a pose teleport
    sw=math.sin(t*8)*22
    d.line((x-43,y-17,x-116-sw,y+36,x-155-sw,y+91),fill=(226,178,147,255),width=20)
    d.line((x+42,y-18,x+113+sw,y+10,x+157+sw,y+65),fill=(226,178,147,255),width=20)
    d.line((x-34,y+89,x-64-sw,y+198,x-99-sw,y+250),fill=(33,43,61,255),width=28)
    d.line((x+36,y+89,x+75+sw,y+176,x+121+sw,y+221),fill=(33,43,61,255),width=28)
    for k in range(14):
        xx=(k*73+int(t*170))%W; yy=(k*131+int(t*250))%H
        d.ellipse((xx,yy,xx+3,yy+3),fill=(220,229,245,155))
    # dream alarm clock tumbles along same gravity vector
    a=math.sin(t*5); q=fall
    bx=510+int(a*55);by=int(260+q*280)
    d.ellipse((bx-37,by-37,bx+37,by+37),fill=(242,205,115,255),outline=(18,20,34,255),width=5)
    d.line((bx,by,bx,by-19),fill=(33,31,38,255),width=3);d.line((bx,by,bx+16,by+10),fill=(33,31,38,255),width=3)
    return im

def brain_scene(t,signal=0,contraction=0):
    im=gradient((23,44,60),(55,76,83));d=ImageDraw.Draw(im,'RGBA')
    # anatomical-ish diagram backdrop with hand-drawn grid
    for x in range(0,W,60):d.line((x,150,x,H-160),fill=(230,225,205,18),width=1)
    for y in range(180,H-120,60):d.line((35,y,W-35,y),fill=(230,225,205,18),width=1)
    # Brain lobes as overlapping irregular outlines
    brain=(199,168,155,255); ink=(28,34,42,255)
    blobs=[(270,330,401,468),(328,279,458,432),(395,322,515,467),(285,389,407,510),(377,397,490,504)]
    for b in blobs:d.ellipse(b,fill=brain,outline=ink,width=5)
    d.line((374,300,371,475),fill=(105,80,83,255),width=5)
    for k in range(5):
        d.arc((290+k*31,330+k%2*30,394+k*19,420+k%3*22),195,345,fill=(132,98,98,200),width=3)
    # person lying on a clean diagram baseline
    d.line((70,885,650,885),fill=(234,222,195,255),width=8)
    d.polygon([(155,804),(473,804),(565,877),(116,877)],fill=(40,86,99,255),outline=ink)
    d.ellipse((118,758,210,842),fill=(225,177,147,255),outline=ink,width=4)
    d.pieslice((114,751,212,822),180,360,fill=(39,38,43,255),outline=ink,width=3)
    d.line((219,831,298,836),fill=(223,177,149,255),width=15)
    # brain-to-body signal travels along a visible nerve path, then triggers a tiny twitch
    nerve=[(400,493),(392,576),(359,643),(367,713),(329,786)]
    d.line(nerve,fill=(234,199,119,130),width=8)
    if signal>.02:
        q=clamp(signal); idx=min(3,int(q*4)); u=q*4-idx
        ax,ay=nerve[idx];bx,by=nerve[idx+1]
        xx=mix(ax,bx,u);yy=mix(ay,by,u)
        d.ellipse((xx-16,yy-16,xx+16,yy+16),fill=(255,230,144,245),outline=(255,249,211,255),width=4)
        for k in range(8):
            a=k*math.pi/4+t*4;d.line((xx+math.cos(a)*19,yy+math.sin(a)*19,xx+math.cos(a)*34,yy+math.sin(a)*34),fill=(255,226,133,210),width=3)
    if contraction>.02:
        for k in range(4):
            y=786+int(math.sin(t*20+k)*contraction*13)
            d.arc((300,y,414,y+75),190,345,fill=(244,205,115,220),width=4)
    spoken=active_word(t)
    word=spoken['word'].strip('.,!?;:').lower() if spoken else ''
    if word in {'called','hypnic','jerk'}:
        rounded(d,(111,555,609,690),24,(12,20,30,225),outline=(251,210,113,240),width=4)
        center(d,(360,622),'HYPNIC JERK',ft(44,True),(255,220,128,255),3,(16,22,30))
    if word in {'stress','too','little','sleep','caffeine','likely'}:
        cards=[('!','STRESS'),('Zz','SHORT SLEEP'),('◉','CAFFEINE')]
        for i,(icon,caption) in enumerate(cards):
            x=44+i*219; y=555
            hot=(i==0 and word in {'stress','too'}) or (i==1 and word in {'little','sleep'}) or (i==2 and word=='caffeine')
            edge=(255,211,104,255) if hot else (235,230,212,110)
            rounded(d,(x,y,x+196,y+139),19,(10,19,30,220),outline=edge,width=4 if hot else 2)
            center(d,(x+98,y+50),icon,ft(38,True),(255,224,148,255) if hot else (223,231,227,230))
            center(d,(x+98,y+105),caption,ft(15,True),(255,239,205,255))
    return im

def label_for(t,ev):
    if t<ev['closing']:return 'YOUR BODY IS FALLING ASLEEP'
    if t<ev['kick']:return 'A NORMAL SLEEP TRANSITION'
    if t<ev['fall']:return 'THE JOLT FEELS LIKE A FALL'
    if t<ev['harmless']:return 'YOUR BRAIN WAKES YOU'
    if t<ev['relax']:return 'MUSCLES BEGIN TO RELAX'
    if t<ev['misreads']:return 'THE BODY IS SETTLING DOWN'
    if t<ev['contraction']:return 'THE BRAIN MISREADS THE SHIFT'
    if t<ev['named']:return 'A QUICK MUSCLE CONTRACTION'
    if t<ev['factors']:return 'HYPNIC JERK'
    if t<ev['panic']:return 'STRESS · SHORT SLEEP · CAFFEINE'
    return 'A STARTLING, USUALLY HARMLESS JOLT'

def draw_caption(im,t,frame):
    d=ImageDraw.Draw(im,'RGBA');w=active_word(t)
    # Scene title is drawn by render() above; keep word captions in their own lower safe zone.
    if w:
        word=w['word'].strip('.,!?;:').upper()
        hero=word in {'JERK','AWAKE','KICKS','FALLING','HARMLESS','RELAX','MISREADS','CONTRACTION','HYPNIC','PANIC','BRAKES'}
        face=ft(53 if hero else 47,True)
        box=d.textbbox((0,0),word,font=face,stroke_width=2);tw=box[2]-box[0]
        bw=min(650,tw+54);cy=1122
        rounded(d,(360-bw/2,cy-43,360+bw/2,cy+43),20,(10,16,23,220),outline=(255,211,104,235) if hero else (247,240,219,65),width=3 if hero else 1)
        center(d,(360,cy),word,face,(255,221,133,255) if hero else (255,252,242,255),3,(11,15,20))
    # fine editorial progress line
    d.rounded_rectangle((31,1231,689,1239),radius=4,fill=(255,255,255,55))
    d.rounded_rectangle((31,1231,31+658*clamp(t/DURATION),1239),radius=4,fill=(248,205,103,245))

def render(t,frame,ev):
    # Event-driven, clearly staged shots—not evenly divided narration chunks.
    closing=ev['closing']; kick=ev['kick'];fall=ev['fall']; harmless=ev['harmless'];relax=ev['relax'];misreads=ev['misreads'];contract=ev['contraction'];named=ev['named'];factors=ev['factors'];panic=ev['panic'];brakes=ev['brakes']
    if t<closing:
        eye=0.30 if t<closing-.6 else mix(.30,.06,smooth((t-(closing-.6))/.6))
        im=bedroom(t,eyes=eye,relax=.35)
        label='FALLING ASLEEP'
    elif t<kick:
        eye=.05 if t<kick-.3 else mix(.05,.12,smooth((t-(kick-.3))/.3))
        # sustained face insert holds the exact named detail: closing eyelids
        im=bedroom(t,eyes=eye,relax=.4)
        label='EYES CLOSING'
    elif t<fall:
        age=t-kick
        jerk=math.exp(-max(0,age)/.12) if age<.32 else 0
        im=bedroom(t,eyes=.48,jerk=jerk,relax=.1)
        label='THE BODY JERKS AWAKE'
    elif t<harmless:
        q=clamp((t-fall)/max(.1,harmless-fall))
        im=dream(t,fall=q)
        label='THE FALLING SENSATION'
    elif t<relax:
        # smash-cut back to contact with the mattress, then settle the breath
        settle=smooth((t-harmless)/.35)
        im=bedroom(t,eyes=.35,jerk=(1-settle)*math.exp(-max(0,t-harmless)/.11),relax=settle)
        label='YOU ARE SAFE IN BED'
    elif t<misreads:
        im=bedroom(t,eyes=.10,relax=1)
        label='MUSCLES RELAX'
    elif t<contract:
        q=clamp((t-misreads)/max(.1,contract-misreads))
        im=brain_scene(t,signal=q*.84,contraction=0)
        label='BRAIN MISREADS THE SHIFT'
    elif t<named:
        q=clamp((t-contract)/max(.1,named-contract))
        im=brain_scene(t,signal=min(1,.84+q*.16),contraction=math.sin(q*math.pi))
        label='A QUICK MUSCLE CONTRACTION'
    elif t<factors:
        im=brain_scene(t,signal=.8,contraction=.08)
        label='THE NAME FOR THE JOLT'
    elif t<panic:
        im=brain_scene(t,signal=.08,contraction=0)
        label='COMMON TRIGGERS'
    elif t<brakes:
        im=bedroom(t,eyes=.05,relax=.9)
        label='NO NEED TO PANIC'
    else:
        im=bedroom(t,eyes=.04,relax=.5)
        label='DRIFT BACK TO SLEEP'
    paper(im,seed=sum(ord(ch) for ch in label)+7,count=500)
    # Slow push/pull around high-value moments; frame-rate independent.
    zoom=1.025
    if closing<=t<kick:zoom=1.04+.07*smooth((t-closing)/max(.1,kick-closing))
    if t>=named:zoom=1.04+.035*smooth((t-named)/max(.1,DURATION-named))
    nw,nh=int(W*zoom),int(H*zoom);im=im.resize((nw,nh),Image.Resampling.LANCZOS)
    fx=.51;fy=.50
    if closing<=t<kick:fx=.46;fy=.58
    im=im.crop((int((nw-W)*fx),int((nh-H)*fy),int((nw-W)*fx)+W,int((nh-H)*fy)+H))
    # gentle edge vignette, not a dark wash over the face
    mask=Image.new('L',(180,320),0);md=ImageDraw.Draw(mask);md.ellipse((-15,-15,195,335),fill=255)
    mask=mask.filter(ImageFilter.GaussianBlur(20)).resize((W,H),Image.Resampling.BICUBIC)
    im=Image.composite(im,Image.new('RGB',(W,H),(7,12,19)),mask)
    d=ImageDraw.Draw(im,'RGBA');rounded(d,(29,43,691,121),22,(10,17,24,190),outline=(241,225,190,100),width=2)
    center(d,(360,82),label.upper(),ft(21,True),(248,238,216,255),1,(10,14,18))
    draw_caption(im,t,frame)
    return im.convert('RGB')

def main():
    global WORDS,DURATION
    if not AUDIO.exists():raise FileNotFoundError(AUDIO)
    DURATION=audio_duration(AUDIO);WORDS=make_word_timings(DURATION)
    ev={
      'closing':word_at('closing'),
      'kick':word_at('kicks'),
      'fall':word_at('falling',2),
      'harmless':word_at('harmless'),
      'relax':word_at('relax'),
      'misreads':word_at('misreads'),
      'contraction':word_at('contraction'),
      'named':word_at('called'),
      'factors':word_at('Stress'),
      'panic':word_at('panic'),
      'brakes':word_at('brakes')
    }
    (ROOT/'audio/hypnic-jerk-timings.json').write_text(json.dumps({'duration':DURATION,'fps':FPS,'words':WORDS,'visualCues':ev},indent=2)+'\n')
    total=math.ceil(DURATION*FPS);OUT.parent.mkdir(parents=True,exist_ok=True)
    ff=imageio_ffmpeg.get_ffmpeg_exe();silent=OUT.with_suffix('.silent.mp4')
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','ultrafast','-crf','19','-pix_fmt','yuv420p',str(silent)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.PIPE)
    try:
        for f in range(total):
            proc.stdin.write(render(f/FPS,f,ev).tobytes())
            if (f+1)%120==0:print(f'Rendered {f+1}/{total} frames',flush=True)
        proc.stdin.close();err=proc.stderr.read().decode('utf8','replace');code=proc.wait()
        if code:raise RuntimeError(err)
    except Exception:proc.kill();raise
    mux=[ff,'-y','-loglevel','error','-i',str(silent),'-i',str(AUDIO),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-t',f'{DURATION:.4f}','-movflags','+faststart',str(OUT)]
    r=subprocess.run(mux,capture_output=True,text=True)
    if r.returncode:raise RuntimeError(r.stderr)
    silent.unlink(missing_ok=True)
    print(f'Wrote {OUT} ({OUT.stat().st_size/1e6:.1f} MB, {total} frames, {DURATION:.3f}s, {W}x{H} @ {FPS}fps)')
    print('Visual cue times:',json.dumps({k:round(v,2) for k,v in ev.items()}))

if __name__=='__main__':main()
