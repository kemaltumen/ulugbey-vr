"""Import published Verbunt & van Gent 2012 catalogue fixed-width data after verifying usage terms.
No fabricated records are shipped. Run with --input or download from CDS automatically.
"""
import argparse, hashlib, json, pathlib, urllib.request
P=argparse.ArgumentParser();P.add_argument('--repo',default='.');P.add_argument('--input',type=pathlib.Path);P.add_argument('--license-confirmed',action='store_true');args=P.parse_args()
if not args.license_confirmed:raise SystemExit('Check CDS/VizieR usage terms and source attribution before redistributing, then use --license-confirmed.')
urls=['https://cdsarc.cds.unistra.fr/ftp/J/A%2BA/544/A31/ulughbeg.dat','https://cdsarc.u-strasbg.fr/ftp/J/A%2BA/544/A31/ulughbeg.dat']
if args.input:data=args.input.read_bytes();origin=str(args.input.name)
else:
 data=None;origin=''
 for url in urls:
  try:
   with urllib.request.urlopen(url,timeout=18) as r:b=r.read()
   if len(b.splitlines())==1018 and not b.lstrip().startswith(b'<'):data=b;origin=url;break
  except Exception as e:print(url,type(e).__name__)
 if data is None:raise SystemExit('CDS data unavailable; no catalogue written. Import a verified ulughbeg.dat later.')
lines=data.decode('ascii').splitlines();assert len(lines)==1018
def field(line,a,b):return line[a-1:b].strip()
def num(line,a,b):
 v=field(line,a,b);return float(v) if v else None
rows=[]
for line in lines:
 l=line.ljust(88);u=int(field(l,1,4));assert u==len(rows)+1
 zodiac=int(field(l,26,27));ld=int(field(l,29,30));lm=int(field(l,32,33))
 bd=int(field(l,37,38));bm=int(field(l,40,41));sgn=field(l,43,43)
 assert 0<=zodiac<=11 and 0<=ld<=30 and 0<=lm<=60 and 0<=bd<=90 and 0<=bm<=60 and sgn in ('A','B')
 hip=num(l,49,54);flag=num(l,56,56)
 rows.append(dict(u=u,hip=int(hip) if hip else None,copied=field(l,5,5)=='c',constellation=field(l,16,19),
   longitudeDeg=(30*zodiac+ld+lm/60)%360,latitudeDeg=(bd+bm/60)*(-1 if sgn=='A' else 1),identityFlag=int(flag) if flag else None,
   publishedLongitudeResidualArcmin=num(l,67,72),publishedLatitudeResidualArcmin=num(l,74,79),publishedDistanceArcmin=num(l,81,86),annotation=field(l,88,88)))
out=dict(source='Verbunt & van Gent 2012, A&A 544 A31; VizieR J/A+A/544/A31/ulughbeg',doi='10.1051/0004-6361/201219596',
 datasetDoi='10.26093/cds/vizier.35440031',origin=origin,sha256=hashlib.sha256(data).hexdigest(),equinox='1437',frame='ecliptic',count=len(rows),rows=rows)
p=pathlib.Path(args.repo)/'public/data/ulughbeg-zij.json';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('Imported',len(rows),'rows from',origin,'with source sha',out['sha256'])
