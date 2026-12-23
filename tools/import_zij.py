"""Import published Verbunt & van Gent 2012 catalogue data after verifying usage terms.
No fabricated records are shipped. Accepts original ulughbeg.dat or a verified VizieR TSV export.
"""
import argparse
import hashlib
import json
import pathlib
import urllib.request

P = argparse.ArgumentParser()
P.add_argument('--repo', default='.')
P.add_argument('--input', type=pathlib.Path)
P.add_argument('--license-confirmed', action='store_true')
args = P.parse_args()
if not args.license_confirmed:
    raise SystemExit(
        'Check CDS/VizieR usage terms and source attribution before redistributing, then use --license-confirmed.'
    )

DAT_URLS = [
    'https://cdsarc.cds.unistra.fr/ftp/J/A%2BA/544/A31/ulughbeg.dat',
    'https://cdsarc.u-strasbg.fr/ftp/J/A%2BA/544/A31/ulughbeg.dat',
]
TSV_URLS = [
    'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=J/A+A/544/A31/ulughbeg&-out.max=unlimited',
    'https://vizier.idia.ac.za/viz-bin/asu-tsv?-source=J/A+A/544/A31/ulughbeg&-out.max=unlimited',
]


def parse_fixed_width(data: bytes):
    lines = data.decode('ascii').splitlines()
    assert len(lines) == 1018

    def field(line, a, b):
        return line[a - 1 : b].strip()

    def num(line, a, b):
        v = field(line, a, b)
        return float(v) if v else None

    rows = []
    for line in lines:
        l = line.ljust(88)
        u = int(field(l, 1, 4))
        assert u == len(rows) + 1
        zodiac = int(field(l, 26, 27))
        ld = int(field(l, 29, 30))
        lm = int(field(l, 32, 33))
        bd = int(field(l, 37, 38))
        bm = int(field(l, 40, 41))
        sgn = field(l, 43, 43)
        assert 0 <= zodiac <= 11 and 0 <= ld <= 30 and 0 <= lm <= 60
        assert 0 <= bd <= 90 and 0 <= bm <= 60 and sgn in ('A', 'B')
        hip = num(l, 49, 54)
        flag = num(l, 56, 56)
        rows.append(
            dict(
                u=u,
                hip=int(hip) if hip else None,
                copied=field(l, 5, 5) == 'c',
                constellation=field(l, 16, 19),
                longitudeDeg=(30 * zodiac + ld + lm / 60) % 360,
                latitudeDeg=(bd + bm / 60) * (-1 if sgn == 'A' else 1),
                identityFlag=int(flag) if flag else None,
                publishedLongitudeResidualArcmin=num(l, 67, 72),
                publishedLatitudeResidualArcmin=num(l, 74, 79),
                publishedDistanceArcmin=num(l, 81, 86),
                annotation=field(l, 88, 88),
            )
        )
    return rows


def sexagesimal_to_deg(value: str) -> float:
    text = value.strip()
    sign = -1 if text.startswith('-') else 1
    text = text.lstrip('+-')
    parts = text.split(':')
    if len(parts) == 1:
        return sign * float(parts[0])
    deg = float(parts[0])
    minutes = float(parts[1]) if len(parts) > 1 else 0.0
    seconds = float(parts[2]) if len(parts) > 2 else 0.0
    return sign * (deg + minutes / 60 + seconds / 3600)


def parse_tsv(data: bytes):
    text = data.decode('utf-8')
    rows = []
    for line in text.splitlines():
        if not line or line.startswith('#') or line.startswith('U\t') or set(line) <= set('-\t '):
            continue
        cols = line.split('\t')
        if len(cols) < 19 or not cols[0].strip().isdigit():
            continue
        u = int(cols[0].strip())
        assert u == len(rows) + 1
        hip_text = cols[11].strip()
        flag_text = cols[12].strip()
        dist_text = cols[18].strip()
        lon_res = cols[16].strip()
        lat_res = cols[17].strip()
        rows.append(
            dict(
                u=u,
                hip=int(hip_text) if hip_text else None,
                copied=cols[1].strip() == 'c',
                constellation=cols[4].strip(),
                longitudeDeg=sexagesimal_to_deg(cols[7]) % 360,
                latitudeDeg=sexagesimal_to_deg(cols[8]),
                identityFlag=int(flag_text) if flag_text else None,
                publishedLongitudeResidualArcmin=float(lon_res) if lon_res else None,
                publishedLatitudeResidualArcmin=float(lat_res) if lat_res else None,
                publishedDistanceArcmin=float(dist_text) if dist_text else None,
                annotation=cols[19].strip() if len(cols) > 19 else '',
            )
        )
    assert len(rows) == 1018
    return rows


def download(urls):
    for url in urls:
        try:
            with urllib.request.urlopen(url, timeout=25) as response:
                body = response.read()
            if body.lstrip().startswith(b'<'):
                print(url, 'html')
                continue
            return body, url
        except Exception as error:
            print(url, type(error).__name__)
    return None, ''


if args.input:
    data = args.input.read_bytes()
    origin = str(args.input)
else:
    data, origin = download(DAT_URLS)
    if data is None:
        data, origin = download(TSV_URLS)
    if data is None:
        raise SystemExit('CDS/VizieR data unavailable; no catalogue written.')

if b'\t' in data[:400] or b'VizieR' in data[:400]:
    rows = parse_tsv(data)
else:
    rows = parse_fixed_width(data)

out = dict(
    source='Verbunt & van Gent 2012, A&A 544 A31; VizieR J/A+A/544/A31/ulughbeg',
    doi='10.1051/0004-6361/201219596',
    datasetDoi='10.26093/cds/vizier.35440031',
    origin=origin,
    sha256=hashlib.sha256(data).hexdigest(),
    equinox='1437',
    frame='ecliptic',
    count=len(rows),
    citation='This research has made use of the VizieR catalogue access tool, CDS, Strasbourg, France (DOI: 10.26093/cds/vizier). Cite Verbunt & van Gent 2012, A&A 544, A31.',
    rows=rows,
)
path = pathlib.Path(args.repo) / 'public/data/ulughbeg-zij.json'
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print('Imported', len(rows), 'rows from', origin, 'with source sha', out['sha256'])
