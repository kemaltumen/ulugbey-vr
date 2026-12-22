"""Independent M1 sky engine used to validate the runtime transform.

Calendar: Julian civil date 1437-07-05.
Time: 22:00 local mean time at longitude 66.975 deg E.
Catalog: HYG v4.4, epoch/equinox J2000.0.
Proper motion: HYG/Hipparcos convention, pmra already includes cos(dec).
Precession: IAU 1976 Lieske angles (Meeus, Astronomical Algorithms, ch. 21).
Sidereal time: Meeus mean GMST, then local mean sidereal time.
Refraction: none (geometric altitudes). Documented as an M1 limitation.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "public" / "data" / "m1_bright_stars.json"

LAT = 39.654
LON = 66.975
# Julian calendar date 5 July 1437, 22:00 LMT.
YEAR, MONTH, DAY = 1437, 7, 5
LMT_HOURS = 22.0


def julian_day_julian_calendar(year: int, month: int, day: int, hours: float) -> float:
    if month <= 2:
        year -= 1
        month += 12
    return (
        math.floor(365.25 * (year + 4716))
        + math.floor(30.6001 * (month + 1))
        + day
        + hours / 24.0
        - 1524.5
    )


def centuries_from_j2000(jd: float) -> float:
    return (jd - 2451545.0) / 36525.0


def apply_proper_motion(
    ra_deg: float,
    dec_deg: float,
    pm_ra_mas_yr: float,
    pm_dec_mas_yr: float,
    years: float,
) -> tuple[float, float]:
    dec = math.radians(dec_deg)
    cos_dec = math.cos(dec)
    d_ra_deg = 0.0 if abs(cos_dec) < 1e-12 else (pm_ra_mas_yr * years) / (3.6e6 * cos_dec)
    d_dec_deg = (pm_dec_mas_yr * years) / 3.6e6
    return ra_deg + d_ra_deg, dec_deg + d_dec_deg


def precess_j2000(ra_deg: float, dec_deg: float, t: float) -> tuple[float, float]:
    zeta = math.radians(
        (2306.2181 * t + 0.30188 * t * t + 0.017998 * t * t * t) / 3600.0
    )
    z = math.radians((2306.2181 * t + 1.09468 * t * t + 0.018203 * t * t * t) / 3600.0)
    theta = math.radians(
        (2004.3109 * t - 0.42665 * t * t - 0.041833 * t * t * t) / 3600.0
    )
    ra = math.radians(ra_deg)
    dec = math.radians(dec_deg)
    a = math.cos(dec) * math.sin(ra + zeta)
    b = math.cos(theta) * math.cos(dec) * math.cos(ra + zeta) - math.sin(theta) * math.sin(
        dec
    )
    c = math.sin(theta) * math.cos(dec) * math.cos(ra + zeta) + math.cos(theta) * math.sin(
        dec
    )
    ra_out = math.degrees(math.atan2(a, b) + z) % 360.0
    dec_out = math.degrees(math.asin(max(-1.0, min(1.0, c))))
    return ra_out, dec_out


def gmst_deg(jd: float) -> float:
    t = centuries_from_j2000(jd)
    gmst = (
        280.46061837
        + 360.98564736629 * (jd - 2451545.0)
        + 0.000387933 * t * t
        - (t * t * t) / 38710000.0
    )
    return gmst % 360.0


def equatorial_to_horizontal(
    ra_deg: float, dec_deg: float, lst_deg: float, lat_deg: float
) -> tuple[float, float]:
    ha = math.radians((lst_deg - ra_deg) % 360.0)
    dec = math.radians(dec_deg)
    lat = math.radians(lat_deg)
    sin_alt = math.sin(dec) * math.sin(lat) + math.cos(dec) * math.cos(lat) * math.cos(ha)
    alt = math.asin(max(-1.0, min(1.0, sin_alt)))
    cos_alt = math.cos(alt)
    if abs(cos_alt) < 1e-12:
        az = 0.0
    else:
        sin_az = -math.cos(dec) * math.sin(ha) / cos_alt
        cos_az = (math.sin(dec) - math.sin(alt) * math.sin(lat)) / (cos_alt * math.cos(lat))
        az = math.degrees(math.atan2(sin_az, cos_az)) % 360.0
    return az, math.degrees(alt)


def observation_jd_ut() -> dict:
    ut_hours = LMT_HOURS - LON / 15.0
    jd_lmt = julian_day_julian_calendar(YEAR, MONTH, DAY, LMT_HOURS)
    jd_ut = julian_day_julian_calendar(YEAR, MONTH, DAY, ut_hours)
    return {
        "calendar": "julian",
        "civilDate": "1437-07-05",
        "localMeanTime": "22:00",
        "longitudeDeg": LON,
        "latitudeDeg": LAT,
        "utHours": ut_hours,
        "julianDayLmt": jd_lmt,
        "julianDayUt": jd_ut,
        "yearsFromJ2000": (jd_ut - 2451545.0) / 365.25,
    }


def propagate_star(star: dict, epoch: dict) -> dict:
    ra0 = star["raHoursJ2000"] * 15.0
    dec0 = star["decDegJ2000"]
    years = epoch["yearsFromJ2000"]
    ra_pm, dec_pm = apply_proper_motion(
        ra0, dec0, star["pmRaMasYr"], star["pmDecMasYr"], years
    )
    t = centuries_from_j2000(epoch["julianDayUt"])
    ra, dec = precess_j2000(ra_pm, dec_pm, t)
    lst = (gmst_deg(epoch["julianDayUt"]) + LON) % 360.0
    az, alt = equatorial_to_horizontal(ra, dec, lst, LAT)
    polar_distance = 90.0 - dec
    return {
        "proper": star.get("proper"),
        "hip": star.get("hip"),
        "raDegDate": ra,
        "decDegDate": dec,
        "azDeg": az,
        "altDeg": alt,
        "polarDistanceDeg": polar_distance,
        "mag": star["mag"],
        "colorIndexBV": star.get("colorIndexBV"),
    }


def main() -> None:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    epoch = observation_jd_ut()
    named = [
        propagate_star(star, epoch)
        for star in catalog["stars"]
        if star.get("proper")
        in {
            "Polaris",
            "Vega",
            "Deneb",
            "Arcturus",
            "Rasalhague",
            "Antares",
            "Spica",
        }
    ]
    payload = {"epoch": epoch, "namedStars": named, "refraction": "none-geometric"}
    out = ROOT / "reports" / "m1" / "sky_independent_calculation.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))


if __name__ == "__main__":
    main()
