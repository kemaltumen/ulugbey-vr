# M1 scientific sky validation

## Conventions

| Item | Choice | Notes |
| --- | --- | --- |
| Site | Samarkand | User reference 39.654° N, 66.975° E, elevation 705 m |
| Civil date | 5 July 1437 | Treated as a **Julian** civil date |
| Local time | 22:00 | Treated as **local mean time** |
| UT conversion | UT = LMT − longitude/15 | 66.975/15 = 4.465 h, so 17:32:06 UT |
| Julian day UT | 2246108.230625 | Matches Stellarium `dateUtc=1437-07-05T17:32:06` |
| Catalog | HYG 4.4, J2000.0 | Subset mag ≤ 6.2, 6318 stars, CC BY-SA 4.0 |
| Proper motion | Applied with HYG `pmra`, which already includes cos(dec) | |
| Precession | IAU 1976 Lieske | J2000 to the observation epoch |
| Refraction | None | Positions are geometric |
| Original website tables | Archived only | Not used as production data |

The original repository `https://github.com/sevinctumen-wq/ulugbey_gokyuzu` was not modified. Copies of the conflicting HTML tables are in `docs/reference-archive/`.

UNESCO observatory coordinates differ from the user reference by about 2–3 km. M1 sky uses the user reference and records the difference.

## Independent calculation and Stellarium

Stellarium 26.3 was driven with JD 2246108.230625 after `core.wait(2)`. Geometric azimuth/altitude are compared below. M1 values come from `tools/m1_sky_engine.py` and `src/science/m1-sky.ts`.

| Star | HIP | M1 az | M1 alt | Stellarium azG | Stellarium altG | Δaz | Δalt |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Polaris | 11767 | 4.760 | 38.878 | 4.764 | 38.873 | 0.004 | 0.005 |
| Vega | 91262 | 93.845 | 80.428 | 93.814 | 80.424 | 0.031 | 0.004 |
| Deneb | 102098 | 69.059 | 57.718 | 69.053 | 57.713 | 0.006 | 0.005 |
| Arcturus | 69673 | 266.195 | 40.724 | 266.198 | 40.726 | 0.003 | 0.002 |
| Rasalhague | 86032 | 190.891 | 63.091 | 190.881 | 63.095 | 0.009 | 0.004 |
| Antares | 80763 | 202.845 | 21.735 | 202.840 | 21.736 | 0.005 | 0.002 |
| Spica | 65474 | 249.559 | 11.006 | 249.558 | 11.005 | 0.000 | 0.001 |

Polaris polar distance is about 3.765° in the M1 engine and 3.769° in Stellarium. The star is not on the pole in 1437.

Agreement is within a few hundredths of a degree. Remaining differences are consistent with catalog, precession, and sidereal-time implementation details. The sky is therefore a validated M1 foundation, not a full almanac.

## Rendering

Stars are GPU-batched `Points`. Brightness follows magnitude. Color follows verified B-V where present. There are no decorative constellations and no random background stars. No Milky Way texture is used in M1.

## Out of scope for M1

Full catalog comparison with Ulugh Beg's Zij, planetary ephemerides, and the time machine remain M2 tasks.

## Evidence files

- `public/data/m1_bright_stars.json`
- `public/data/m1_bright_stars.provenance.json`
- `reports/m1/sky_independent_calculation.json`
- `reports/m1/stellarium_1437_wait.txt`
- `tests/m1-sky.test.ts`
