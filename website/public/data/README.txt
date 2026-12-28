WEST BENGAL STATEWIDE ADMINISTRATIVE VILLAGE BOUNDARIES — REAL GEOGRAPHIC CONTEXT
Source: National Water Data Portal (NWIC), dataset "Village Boundary"; Geological Survey of India (listed producer).
Resource: https://nwdp.nwic.gov.in/dataset/village-boundary/resource/1a8e4af1-42ad-4403-b116-3e8e6f357a88
Download: https://nwdp.nwic.gov.in/dataset/9bad17f2-9d88-428d-98ad-831ef01ae2e4/resource/1a8e4af1-42ad-4403-b116-3e8e6f357a88/download/vb_soi_wb_geojson.zip
Data last updated (resource metadata): 2025-05-02; downloaded 2026-12-28.
License on resource: Other (Open).
Copyright policy: https://nwdp.nwic.gov.in/footer/copyrightPolicy
Attribution: National Water Data Portal / National Water Informatics Centre (NWIC), Geological Survey of India.
Original archive SHA-256: 056cdab6c388186ce185ae25cf66ffec172afced6eb415cb0840e2b41fff1022.
Transformation: retained all 41,188 polygon features in the supplied West Bengal archive, grouped into 364 district/block combinations across 23 district labels. Retained district, block, village, village code and synthetic internal feature ID only; missing source location labels remain unfilled (1,024 features have at least one missing label). Reprojected source EPSG:7755 to RFC 7946 WGS84 lon/lat (EPSG:4326) with GDAL ogr2ogr, rounded to 6 decimal places, split by district/block. Largest block file is 642,573 bytes. Individual map files are loaded only when requested; the browser does not download all statewide geometry by default.
The original Matigara subset remains as a small separate GIS example; all of those features are also in the statewide explorer.
No plot outlines, ownership records, khatian data, or cadastral linkage are included. These are administrative boundaries only, from the source edition; they do not establish legal mouza identities or land ownership or the completeness/currentness of official data.

Location directory: public/data/location-directory/ contains 364 compact JSON lists with the 41,188 named village reference features, preserving source village codes. The checker now offers linked district, block and mouza/village selectors. Codes are administrative village codes, not J.L. numbers. The revenue mouza/J.L. must be confirmed with the user's actual document; optional user-entered J.L. is not independently verified. Known stored record locations are separate, and names in this reference directory alone never trigger a land-record match. Unlisted legal mouzas may be entered manually.

Scoped directory (V5): each location-directory-v2 file carries the source district and block alongside entries. The picker validates that pair and ignores stale responses. Parent changes clear child selections, and unlabeled groups are not offered as named legal blocks. The DILRMP government progress report separately lists 42,310 land-record villages and 349 tehsils (https://dilrmp.gov.in/physicalProgressReports/clr/district-level/19); those counts use a different system/edition from this map source, and do not establish that the directory is complete. Legal mouza names/J.L. values can be entered from a real khatian when not listed. No unverified mouza is added to the directory.
