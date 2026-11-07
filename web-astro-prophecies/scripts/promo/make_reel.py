"""9:16 'we are live' Instagram reel. Inputs in /tmp/reel (stills s2-s4, v1-v5.mp3), sage still + bgm in /tmp/hf/cache."""
import subprocess, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
W,H,FPS=1080,1920,30
APP='/home/user/rork-app/web-astro-prophecies'
IVORY=(255,249,239); GOLD=(201,162,75); SAFF=(242,107,29)
def font(p,s,w=None):
    f=ImageFont.truetype(p,s)
    if w:
        try: f.set_variation_by_axes([w])
        except Exception: pass
    return f
CIN='/tmp/uapvid/fonts/Cinzel-VF.ttf'; SS='/tmp/uapvid/fonts/SourceSans3-VF.ttf'
def fit(im,w,h):
    r=max(w/im.width,h/im.height); im=im.resize((int(im.width*r)+1,int(im.height*r)+1),Image.LANCZOS)
    l=(im.width-w)//2; t=(im.height-h)//2; return im.crop((l,t,l+w,t+h))
# backgrounds (oversized by 12% for Ken Burns)
BW,BH=int(W*1.12),int(H*1.12)
sage=Image.open('/tmp/hf/cache/hp1_a.png').convert('RGB').crop((120,0,696,1024))
sage=sage.filter(ImageFilter.UnsharpMask(2,80,2))
bgs=[fit(sage,BW,BH)]+[fit(Image.open(f'/tmp/reel/s{i}.png').convert('RGB'),BW,BH) for i in (2,3,4)]
end=fit(sage,BW,BH).filter(ImageFilter.GaussianBlur(14))
end=Image.blend(end,Image.new('RGB',end.size,(7,43,33)),0.62); bgs.append(end)
seal=Image.open(APP+'/public/brand/emblem-v4.webp').convert('RGBA')
_m=Image.new('L',(1024,1024),0); ImageDraw.Draw(_m).ellipse((30,30,993,993),fill=255)
seal=seal.resize((1024,1024),Image.LANCZOS); _a=ImageChops.multiply(seal.split()[3],_m); seal.putalpha(_a)
_c=seal.getbbox()
dur=[float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'/tmp/reel/v{i}.mp3']))for i in range(1,6)]
PAD=0.7; lens=[d+PAD+(0.8 if i==4 else 0) for i,d in enumerate(dur)]
SC=[
 dict(k='THE WAIT IS OVER',t='WE ARE LIVE',b=['Astro Prophecies is open']),
 dict(k='FREE KUNDLI',t='Your chart, instantly',b=['Divisional charts','Dashas & yogas','Runs in your browser']),
 dict(k='PANCHANG & MUHURAT',t='Time, decoded',b=['Daily Panchang','Auspicious Muhurat','Chart matching']),
 dict(k='LEARN & EXPLORE',t='Wisdom, unlocked',b=['Famous birth charts','A living library','Astrology university']),
 dict(k='LINK IN BIO',t='astroprophecies.com',b=[]),
]
def ease(x): x=min(1,max(0,x)); return 1-(1-x)**3
def glass(frame,box,r=46,alpha=0.34):
    x0,y0,x1,y1=box; reg=frame.crop(box)
    sm=reg.resize((reg.width//5,reg.height//5)).filter(ImageFilter.GaussianBlur(5)).resize(reg.size,Image.BILINEAR)
    sm=Image.blend(sm,Image.new('RGB',sm.size,(11,40,30)),alpha+0.12)
    m=Image.new('L',reg.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,reg.width-1,reg.height-1),r,fill=255)
    frame.paste(sm,(x0,y0),m)
    ov=Image.new('RGBA',frame.size,(0,0,0,0)); d=ImageDraw.Draw(ov)
    d.rounded_rectangle(box,r,outline=(255,236,190,150),width=2)
    d.rounded_rectangle((x0+3,y0+3,x1-3,y0+r),r,outline=(255,255,255,60),width=1)
    frame.paste(Image.alpha_composite(frame.convert('RGBA'),ov).convert('RGB'))
def text(frame,xy,s,f,fill,alpha=1,anchor='la',dy=0,sp=0):
    ov=Image.new('RGBA',frame.size,(0,0,0,0)); d=ImageDraw.Draw(ov)
    sh=Image.new('RGBA',frame.size,(0,0,0,0)); ImageDraw.Draw(sh).text((xy[0],xy[1]+dy+3),s,font=f,fill=(0,0,0,int(140*alpha)),anchor=anchor)
    sh=sh.filter(ImageFilter.GaussianBlur(4))
    d.text((xy[0],xy[1]+dy),s,font=f,fill=fill+(int(255*alpha),),anchor=anchor)
    frame.paste(Image.alpha_composite(Image.alpha_composite(frame.convert('RGBA'),sh),ov).convert('RGB'))
fK=font(SS,34,600); fT=font(CIN,68,700); fTb=font(CIN,150,800); fB=font(SS,46,500); fU=font(CIN,66,700); fS=font(SS,36,500)
def render(si,t):
    L=lens[si]; z=1+0.0001; p=t/L
    s=1.0+0.07*(p if si%2==0 else 1-p)
    cw,ch=W/ (BW/ (W*1.0))*0+BW/1.0/ (1.12)*0+W, H
    cw=int(BW/(1.12)*(1.12-0.12*0)/ (s) *0+ (BW/1.12)/s*1.0); 
    cw=int((BW/1.12)*(1.12/ (1.12*s))*1.12); ch=int(cw*H/W)
    cw=min(cw,BW); ch=min(ch,BH)
    ox=(BW-cw)//2+int(40*(p-0.5)*(1 if si%2 else -1)); oy=(BH-ch)//2
    ox=max(0,min(BW-cw,ox))
    fr=bgs[si].crop((ox,oy,ox+cw,oy+ch)).resize((W,H),Image.BILINEAR)
    # vignette bottom
    g=np.linspace(0,1,H)[:,None,None]; a=np.asarray(fr).astype(np.float32)
    a*= (1-0.55*np.clip((g-0.55)/0.45,0,1)); fr=Image.fromarray(a.astype(np.uint8))
    sc=SC[si]; fade=min(ease(t/0.35),ease((L-t)/0.35))
    # seal top-right glass medallion
    if si<4:
        cx,cy=900,170; r=96
        ring=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ring)
        d.ellipse((cx-r-10,cy-r-10,cx+r+10,cy+r+10),fill=(11,40,30,110),outline=(255,236,190,170),width=2)
        fr=Image.alpha_composite(fr.convert('RGBA'),ring).convert('RGB')
        sl=seal.resize((2*r-16,2*r-16),Image.LANCZOS); fr.paste(sl,(cx-r+8,cy-r+8),sl)
    if si<4:
        box=(60,1230,1020,1790 if sc['b'] else 1560)
        if si==0: box=(60,1330,1020,1760)
        pa=ease((t-0.15)/0.6); dy=int((1-pa)*60)
        bx=(box[0],box[1]+dy,box[2],box[3]+dy); glass(fr,bx)
        x=110; y=bx[1]+54
        text(fr,(x,y),sc['k'],fK,GOLD,pa); 
        d=ImageDraw.Draw(fr); d.line((x,y+52,x+120,y+52),fill=GOLD,width=3)
        if si==0:
            pulse=1+0.02*math.sin(t*5)
            text(fr,(x,y+80),sc['t'],font(CIN,int(128*pulse),800),IVORY,ease((t-0.3)/0.5))
            text(fr,(x,y+265),sc['b'][0],fB,(255,214,150),ease((t-1.2)/0.5))
        else:
            text(fr,(x,y+82),sc['t'],fT,IVORY,ease((t-0.3)/0.5),dy=int((1-ease((t-0.3)/0.5))*30))
            for i,b in enumerate(sc['b']):
                q=ease((t-(1.3+i*1.5))/0.5); yy=y+235+i*92
                dd=ImageDraw.Draw(fr); 
                dd.ellipse((x,yy+14,x+22,yy+36),fill=tuple(int(c*q+60*(1-q)) for c in SAFF))
                text(fr,(x+50+int((1-q)*40),yy),b,fB,IVORY,q)
    else:
        q=ease((t-0.2)/0.7); r=int(220*(0.9+0.1*q)); cx,cy=W//2,560
        glow=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(glow).ellipse((cx-r-60,cy-r-60,cx+r+60,cy+r+60),fill=(242,160,40,int(90*q)))
        glow=glow.filter(ImageFilter.GaussianBlur(50)); fr=Image.alpha_composite(fr.convert('RGBA'),glow).convert('RGB')
        sl=seal.resize((2*r,2*r),Image.LANCZOS); m=sl.split()[3].point(lambda v:int(v*q)); fr.paste(sl,(cx-r,cy-r),m)
        text(fr,(W//2,950),'ASTRO PROPHECIES',font(CIN,64,700),GOLD,ease((t-0.6)/0.5),anchor='ma')
        pa=ease((t-1.0)/0.6); box=(90,1100+int((1-pa)*50),990,1300+int((1-pa)*50)); glass(fr,box,r=100)
        text(fr,(W//2,box[1]+100),'www.astroprophecies.com',font(CIN,52,700),IVORY,pa,anchor='mm')
        text(fr,(W//2,1385),'LINK IN BIO',font(SS,42,700),(255,214,150),ease((t-1.8)/0.5),anchor='ma')
        text(fr,(W//2,1700),'Guidance, not a guarantee.',fS,(240,225,190),ease((t-2.3)/0.5),anchor='ma')
    if fade<1: fr=Image.eval(fr,lambda v:int(v*fade))
    return fr
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','23','-pix_fmt','yuv420p','/tmp/reel/video.mp4']
pr=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for si,L in enumerate(lens):
    for f in range(int(L*FPS)): pr.stdin.write(render(si,f/FPS).tobytes())
pr.stdin.close(); pr.wait()
# audio: voices at scene starts + bgm
starts=np.cumsum([0]+lens[:-1]); tot=sum(lens)
inp=[]; fl=[]
for i in range(5): inp+=['-i',f'/tmp/reel/v{i+1}.mp3']
inp+=['-i','/tmp/hf/cache/bgm.mp3']
for i in range(5): fl.append(f'[{i}:a]adelay={int((starts[i]+0.35)*1000)}|{int((starts[i]+0.35)*1000)},volume=1.5[a{i}]')
fl.append(f'[5:a]atrim=0:{tot},volume=0.16,afade=t=in:d=1,afade=t=out:st={tot-1.5}:d=1.5[bg]')
fl.append('[a0][a1][a2][a3][a4][bg]amix=inputs=6:normalize=0,alimiter=limit=0.95[aout]')
subprocess.check_call(['ffmpeg','-y','-v','error']+inp+['-i','/tmp/reel/video.mp4','-filter_complex',';'.join(fl),'-map','6:v','-map','[aout]','-c:v','copy','-c:a','aac','-b:a','160k','-t',str(tot),'-movflags','+faststart',APP+'/public/films/astro-live-reel.mp4'])
print('done',tot)
