# Scientific data audit — M0

This audit preserves reference-app observation parameters and records what is not yet validated. M0 does not implement the astronomy engine.

## Observation parameters stated by the reference app

| Parameter | Value | Status |
| --- | --- | --- |
| Site | Samarkand / Semerkant | stated |
| Latitude | 39.654° N; display 39°39′ K | stated in `index.html`; needs geodetic source check |
| Longitude | 66.975° E; display 66°58′ D | stated in `index.html`; needs geodetic source check |
| Local date | 5 July 1437 | stated; calendar convention not declared |
| Local time | 22:00 | stated; LMT vs UT vs apparent solar time not declared |
| Coordinate frame of displayed stars | horizontal az/alt | stated |
| Catalog epoch / equinox | not declared | missing |
| Precession / proper-motion model | claimed Hipparcos to 1437 | method not documented in repo |
| Atmosphere / refraction | not declared | missing |

Until the calendar and time scale are declared, 22:00 on 5 July 1437 is an incomplete scientific timestamp.

## Quantity classes

| Class | Present in reference repo? | M0 handling |
| --- | --- | --- |
| Original historical catalog measurements | Only derived `dl`/`db`/`d` notes in the secondary file; no Knobel table | Do not treat as ingested catalogue |
| Modern catalog measurements | Claimed Hipparcos; no catalogue file | Not ingested in M0 |
| Modern data propagated to 1437 | Claimed; two conflicting az/alt tables | Not reused as production sky |
| Simulated apparent sky positions | Horizontal coordinates for a few stars; JPEG sky in secondary file | Rebuild in M2 from a documented engine |

Do not compare Ulugh Beg ecliptic longitudes/latitudes directly with undeclared modern equatorial or horizontal coordinates.

## Findings that must be corrected or validated

1. **Two incompatible star tables.** Live `index.html` and the secondary HTML disagree by several to nearly 30 degrees in azimuth/altitude for the same named stars.
2. **Deployed catalog comparison is not a catalog transform.** `index.html` catalog markers are offset az/alt pairs; computed separations do not match printed differences. Comments describe them as representing an average half-degree error.
3. **Polaris in the live site is scientifically wrong for 1437.** Azimuth 0°, altitude equal to site latitude implies the star is on the pole. The secondary file correctly treats Polaris as a north marker with a 1437 polar distance of about 3.8°.
4. **Background stars in `index.html` are random.** They cannot support constellation, catalog, or naked-eye completeness claims.
5. **No Stellarium script, export settings, refraction setting, or catalog file is in the repository.** The Stellarium claim cannot be reproduced from the repo alone.
6. **Mean “half a degree” messaging is inconsistent.** Secondary-file separations for the six compared stars are about 12′–38′, not a uniform 0.5°.
7. **Vega latitude note.** Secondary file notes that Knobel marks Vega’s latitude and that it may have been taken from Ptolemy. Any catalog comparison must preserve that flag.
8. **License of Hipparcos.** Future ingestion must credit ESA and respect CC BY-NC 3.0 IGO.

## Preserved working values from the secondary file

These are recorded for later revalidation. They are not M0 acceptance values.

| Star | az | alt | catalog az | catalog alt | Δλ ′ | Δβ ′ | Δ ′ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Vega | 93.93 | 80.42 | 91.95 | 80.08 | 52.9 | 14.3 | 28.8 |
| Deneb | 69.08 | 57.72 | 68.78 | 57.11 | 70.1 | −13.9 | 37.8 |
| Arcturus | 266.17 | 40.73 | 266.17 | 40.94 | 7.6 | 10.5 | 12.3 |
| Rasalhague | 190.86 | 63.08 | 189.71 | 63.00 | 38.6 | −5.5 | 31.7 |
| Antares | 202.83 | 21.72 | 202.46 | 21.76 | 21.0 | −0.3 | 20.9 |
| Spica | 249.55 | 11.01 | 249.34 | 10.95 | 10.0 | −8.2 | 12.9 |

Az/alt separations computed in M0 agree with `d` within about 0.3′.

## Required validation path for M1/M2

1. Declare Julian calendar date, local mean time, and site geodetic coordinates with sources.
2. Ingest a documented modern catalogue. For naked-eye work, Hipparcos/Tycho or a later validated catalogue with license review. Gaia is optional later.
3. Propagate to the historical epoch with a documented model, including proper motion and precession.
4. Convert to the observing frame with a documented sidereal-time and refraction policy.
5. Ingest Ulugh Beg positions from Knobel 1917 and/or Verbunt & van Gent 2012, preserving historical ecliptic coordinates.
6. Compare only after transforming both datasets into one declared frame.
7. Check sample stars against Stellarium using the same timestamp, site, and refraction settings.
8. Do not publish catalog numbers that cannot be traced to a source table.

## M0 scientific status

Scientific engine: not started.  
Reference parameters: preserved with provenance.  
Reference sky tables: audited and **not** accepted as production data.
