"""Generate original procedural maps for an educational astrolabe. No source imagery."""
from pathlib import Path
import math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT=Path(__file__).parent/'textures'
OUT.mkdir(exist_ok=True)
N=2048
CX=CY=(N-1)/2
S=N/(2*.146)
rng=np.random.default_rng(1437)
def point(r,a): return (CX+r*S*math.sin(a),CY-r*S*math.cos(a))
def circ(draw,r,fill,width): draw.ellipse((CX-r*S,CY-r*S,CX+r*S,CY+r*S),outline=fill,width=width)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',29)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',22)
def text(draw,p,s,ft=small): draw.text(p,s,font=ft,fill=225,anchor='mm')
def noise(size):
    n=rng.integers(0,255,(size,size),dtype=np.uint8)
    return np.asarray(Image.fromarray(n).resize((N,N),Image.Resampling.BICUBIC),dtype=np.float32)/255-.5
y,x=np.mgrid[0:N,0:N]; rad=np.sqrt((x-CX)**2+(y-CY)**2)/S
base=rng.normal(0,1.2,(N,N)).astype(np.float32)+noise(18)*36+noise(105)*15+noise(400)*7
pat=np.clip(-noise(12)*1.35-.12,0,.7)*(0.55+noise(64))
def render(name,mask):
    m=np.asarray(mask,dtype=np.float32)/255
    # engraved dark recesses and weathered brass with subtle tarnish
    rgb=np.stack([176+base,125+base*.82,68+base*.62],axis=-1)
    rgb=rgb*(1-pat[...,None]*.65)+np.array([7,17,14])*pat[...,None]
    rgb=rgb*(1-m[...,None]*.90)
    # fine shoulder highlight along engraved stroke
    edge=np.clip(np.roll(m,2,axis=0)-m,0,1)
    rgb+=edge[...,None]*np.array([23,20,12])
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(OUT/(name+'_base.jpg'),quality=86,subsampling=0)
    h=-m*.65
    gy,gx=np.gradient(h); nx=-gx*1.3; ny=gy*1.3; nz=np.ones_like(nx); le=np.sqrt(nx*nx+ny*ny+nz*nz)
    nm=np.stack([nx/le,ny/le,nz/le],axis=-1)
    Image.fromarray(np.uint8((nm*.5+.5)*255)).resize((1024,1024),Image.Resampling.LANCZOS).save(OUT/(name+'_normal.png'))
def engraved_front():
    im=Image.new('L',(N,N)); d=ImageDraw.Draw(im)
    for r in (.121,.1235,.1365,.140,.143,.012,.036,.0715,.112,.116): circ(d,r,225,2 if r not in (.0715,.112) else 3)
    # 360 engraved angular tick marks
    for degree in range(360):
        a=math.radians(degree); lo=.128 if degree%10==0 else .132 if degree%5==0 else .135
        d.line([point(lo,a),point(.139,a)],fill=245,width=2 if degree%5 else 4)
        if degree%30==0: text(d,point(.1255,a),str(degree),font)
    # original projected altitude/azimuth grid; fixed-latitude conceptual plate
    phi=math.radians(39.654)
    def project(alt,az):
        a,z=math.radians(alt),math.radians(az)
        # east, north, up relative to celestial north pole
        sin_dec=math.sin(phi)*math.sin(a)+math.cos(phi)*math.cos(a)*math.cos(z)
        dec=math.asin(max(-1,min(1,sin_dec)))
        X=math.cos(a)*math.sin(z)
        Y=math.cos(phi)*math.sin(a)-math.sin(phi)*math.cos(a)*math.cos(z)
        denominator=1+math.sin(dec)
        if denominator<1e-5:return None
        xx=.0715*X/denominator; yy=.0715*Y/denominator
        if math.hypot(xx,yy)>.115:return None
        return (CX+xx*S,CY-yy*S)
    def path(points,w=2,v=205):
        prev=None
        for p in points:
            if p is not None and prev is not None:d.line([prev,p],fill=v,width=w)
            prev=p
    for alt in range(0,90,5):
        path((project(alt,az/2) for az in range(721)),3 if alt%15==0 else 2,235 if alt%15==0 else 170)
        if alt%15==0:
            p=project(alt,0)
            if p:text(d,(p[0]+15,p[1]),str(alt))
    for az in range(0,360,15):
        path((project(a/2,az) for a in range(181)),2,180)
    # radial fine ecliptic/calendar ornament, deliberately no fictitious script
    for i in range(12):
        a=i*math.tau/12
        d.line([point(.1165,a),point(.1195,a)],fill=230,width=3)
    return im
def engraved_back():
    im=Image.new('L',(N,N)); d=ImageDraw.Draw(im)
    for r in (.035,.063,.083,.103,.118,.123,.134,.142):circ(d,r,220,3)
    for deg in range(360):
        a=math.radians(deg)
        d.line([point(.128 if deg%10==0 else .135,a),point(.141,a)],fill=230,width=3 if deg%10==0 else 1)
        if deg%30==0:text(d,point(.120,a),str(deg),font)
    for i in range(12):
        a=i*math.tau/12
        d.line([point(.084,a),point(.116,a)],fill=200,width=3)
        text(d,point(.100,a),str(i+1),font)
    # geometric radial ornament (no claim of historical calendar calibration)
    for i in range(24):
        pts=[point(.027 if j%2 else .079,(i+j/2)*math.tau/24) for j in range(3)]
        d.line(pts,fill=200,width=3)
    for k in range(1,9):
        r=.035+k*.0055
        d.rectangle((CX-r*S,CY-r*S,CX+r*S,CY+r*S),outline=160,width=2)
    return im
render('front',engraved_front())
render('back',engraved_back())

# Original worn-metal albedo for cast parts, downsized for VR.
cast=np.stack([150+base*1.3,101+base,48+base*.8],axis=-1)
cast=cast*(1-pat[...,None]*.8)+np.array([5,16,10])*pat[...,None]
Image.fromarray(np.uint8(np.clip(cast,0,255))).resize((1024,1024),Image.Resampling.LANCZOS).save(OUT/'cast_base.jpg',quality=86,subsampling=0)
