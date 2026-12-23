"""Original procedural PBR textures and educational manuscript diagrams."""
from pathlib import Path
import math, random
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
P=Path(__file__).parent/'textures';P.mkdir(exist_ok=True)
N=1024; R=np.random.default_rng(1437)
def periodic_noise(k):
 raw=R.random((k+1,k+1));raw[-1,:]=raw[0,:];raw[:,-1]=raw[:,0]
 im=Image.fromarray(np.uint8(raw*255)).resize((N,N),Image.Resampling.BICUBIC)
 return np.asarray(im,dtype=np.float32)/255-.5
noise=periodic_noise(12)*.5+periodic_noise(64)*.28+periodic_noise(260)*.12
yy,xx=np.mgrid[:N,:N]
def save_surface(name,col,height,rough=.7):
 if isinstance(col,tuple):rgb=np.zeros((N,N,3),dtype=np.float32)+np.array(col)
 else:rgb=np.array(col,dtype=np.float32)
 rgb+=noise[...,None]*30
 Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(P/(name+'_color.jpg'),quality=88,subsampling=0)
 h=height+noise*.024
 gy,gx=np.gradient(h);nx=-gx*38;ny=gy*38;nz=np.ones_like(nx);l=np.sqrt(nx*nx+ny*ny+nz*nz)
 Image.fromarray(np.uint8((np.stack([nx/l,ny/l,nz/l],axis=-1)*.5+.5)*255)).save(P/(name+'_normal.png'),optimize=True)
def masonry(name,nx,ny,base,joint=3,stagger=False):
 tx=xx*nx/N;ty=yy*ny/N;row=np.floor(ty);ux=tx+(row%2*.5 if stagger else 0);ix=np.floor(ux)
 a=(ux%1)*N/nx;b=(ty%1)*N/ny
 dist=np.minimum(np.minimum(a,N/nx-a),np.minimum(b,N/ny-b))
 variation=np.sin(ix*5.47+row*2.72)*7+np.cos(ix*2.8-row*1.73)*4
 col=np.zeros((N,N,3),dtype=np.float32)+np.array(base);col+=variation[...,None]
 grout=np.clip((dist-joint)/3,0,1)
 col=col*grout[...,None]+np.array(base)*.55*(1-grout[...,None])
 save_surface(name,col,grout*.055+noise*.015)
masonry('pavers',4,4,(173,144,107),3,True)
masonry('brick',6,11,(173,129,91),2,True)
masonry('plinth',4,5,(148,115,80),3,True)
masonry('adobe',4,8,(139,107,75),2,True)
save_surface('plaster',(181,158,122),noise*.012)
save_surface('wood',(105,62,35),(.1*np.sin(yy/4+3*np.sin(xx/180))+.05*np.sin(yy/1.9))*0.06)
def ceramic(name,variant):
 palette=[(22,57,100),(16,111,126),(226,193,129),(231,224,193),(49,104,145)]
 im=Image.new('RGB',(N,N),palette[0]);d=ImageDraw.Draw(im);height=Image.new('L',(N,N),110);m=ImageDraw.Draw(height)
 # Four distinct eight-point medallions and web of interlaced lozenges
 for row in range(2):
  for col in range(2):
   x=(col+.5)*N/2;y=(row+.5)*N/2
   def star(rad,inner,phase=0):
    return [(x+(rad if i%2==0 else inner)*math.cos(phase+i*math.pi/8), y+(rad if i%2==0 else inner)*math.sin(phase+i*math.pi/8)) for i in range(16)]
   pts=star(251,192,variant*math.pi/8)
   d.polygon(pts,fill=palette[2]);m.polygon(pts,fill=215)
   d.polygon(star(238,181,variant*math.pi/8),fill=palette[1]);m.polygon(star(238,181,variant*math.pi/8),fill=170)
   d.polygon(star(157,108,variant*math.pi/8),fill=palette[3])
   d.polygon(star(143,98,variant*math.pi/8),fill=palette[4])
   d.polygon(star(68,34,variant*math.pi/8),fill=palette[2]);d.ellipse((x-15,y-15,x+15,y+15),fill=palette[0])
   for a in range(8):
    ang=a*math.pi/4;u=x+199*math.cos(ang);v=y+199*math.sin(ang)
    d.polygon([(u+28*math.cos(ang+j*math.pi/2),v+28*math.sin(ang+j*math.pi/2)) for j in range(4)],fill=palette[3])
 for k in [0,512,1023]:
  d.line((k,0,k,N),fill=(32,43,51),width=3);d.line((0,k,N,k),fill=(32,43,51),width=3)
  m.line((k,0,k,N),fill=25,width=3);m.line((0,k,N,k),fill=25,width=3)
 save_surface(name,np.asarray(im),np.asarray(height,dtype=np.float32)/255*.04)
ceramic('mosaic',0);ceramic('mosaic_alt',1)
# Original manuscript visuals: no fabricated historical record, just instrument diagrams.
im=Image.new('RGB',(N,N),(211,187,131));d=ImageDraw.Draw(im)
for ox in (0,512):
 d.rectangle((ox+28,30,ox+483,994),outline=(133,83,49),width=3)
 d.rectangle((ox+38,42,ox+474,982),outline=(153,107,65),width=2)
 for i in range(6):
  y=81+i*49;d.line((ox+65,y,ox+450,y),fill=(101,76,46),width=2)
 # circles, meridians, arcs, radial scale and measured rays
 cx=ox+256;cy=620
 for r in [42,82,123,165]:
  d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=(96,65,39),width=3)
 for i in range(24):
  a=i*math.tau/24;d.line((cx+155*math.cos(a),cy+155*math.sin(a),cx+165*math.cos(a),cy+165*math.sin(a)),fill=(96,65,39),width=2)
 for a in (0,.5,1.1,1.7,2.1):
  d.line((cx-164*math.cos(a),cy-164*math.sin(a),cx+164*math.cos(a),cy+164*math.sin(a)),fill=(124,77,54),width=2)
 d.arc((cx-145,cy-80,cx+145,cy+80),0,360,fill=(42,82,90),width=4)
 d.line((ox+65,870,ox+450,870),fill=(101,76,46),width=2)
im2=np.asarray(im,dtype=np.float32)+noise[...,None]*65
Image.fromarray(np.uint8(np.clip(im2,0,255))).save(P/'folio_color.jpg',quality=91)
# Subtle veined marble, carved plaster, varied cuerda-seca patterns and woven wool.
v= np.sin(xx*.020+3.6*np.sin(yy*.007)+8*periodic_noise(7))
vein=np.exp(-np.abs(v)*18)*.45
marble=np.zeros((N,N,3))+np.array([219,207,181])-vein[...,None]*np.array([66,63,55])
save_surface('marble',marble,noise*.018)
# Geometrical blue/ivory strapwork; tile joints are a physically generated texture.
im=Image.new('RGB',(N,N),(20,54,84));dr=ImageDraw.Draw(im)
for i in range(-2,7):
 for j in range(-2,7):
  x=i*256;y=j*256
  coords=[(x+128*math.cos(k*math.pi/4),y+128*math.sin(k*math.pi/4)) for k in range(8)]
  dr.polygon(coords,fill=(25,110,125),outline=(232,198,137),width=7)
  dr.polygon([(x+77*math.cos(k*math.pi/4+math.pi/8),y+77*math.sin(k*math.pi/4+math.pi/8)) for k in range(8)],fill=(19,65,111),outline=(229,222,192),width=6)
  dr.polygon([(x+(46 if k%2==0 else 20)*math.cos(k*math.pi/8),y+(46 if k%2==0 else 20)*math.sin(k*math.pi/8)) for k in range(16)],fill=(205,167,88))
  dr.ellipse((x-9,y-9,x+9,y+9),fill=(226,225,199))
save_surface('strapwork',np.asarray(im),noise*.018)
im=Image.new('RGB',(N,N),(77,29,29));dr=ImageDraw.Draw(im)
for k in range(5):
 margin=24+k*20;dr.rectangle((margin,margin,N-margin,N-margin),outline=[(209,162,91),(41,81,86),(219,200,154)][k%3],width=11)
for x in (250,512,774):
 for y in (250,512,774):
  pts=[(x+(104 if k%2==0 else 56)*math.cos(k*math.pi/8),y+(104 if k%2==0 else 56)*math.sin(k*math.pi/8)) for k in range(16)]
  dr.polygon(pts,fill=(34,79,91),outline=(210,165,90),width=7)
  dr.polygon([(x+33*math.cos(k*math.pi/4),y+33*math.sin(k*math.pi/4)) for k in range(8)],fill=(209,189,142))
save_surface('rug',np.asarray(im),noise*.015+.002*np.sin(xx*2.5)*np.sin(yy*2.5))
# Earthen hillside: original seamless gravel variation, subtle mottling.
earth=np.zeros((N,N,3),dtype=np.float32)+np.array([140,113,77])
earth+=(periodic_noise(8)*32+periodic_noise(45)*20+periodic_noise(300)*12)[...,None]
save_surface('ground',earth,noise*.045)
