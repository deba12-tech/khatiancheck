# Data sources and boundaries

The repository includes the geographic reference files required by the static browser beta, and fictional examples. It contains no downloaded Banglarbhumi Record of Rights dataset or personal property records.

| Dataset | Source | Snapshot / metadata date | Use |
| --- | --- | --- | --- |
| Local Government Directory (LGD) | [Ministry of Panchayati Raj / OGD India](https://data.gov.in/catalog/local-government-directory-lgd); snapshot distribution: [LGD Open Data mirror](https://ramseraph.github.io/opendata/lgd/) | 8 December 2026 snapshot | District, administrative/revenue block and village reference lists. |
| West Bengal village boundaries | [NWDP/GSI](https://nwdp.nwic.gov.in/dataset/village-boundary/resource/1a8e4af1-42ad-4403-b116-3e8e6f357a88) | 2 May 2025 metadata | Administrative village polygons transformed to WGS84, organized by source district/block. |
| Street basemap | [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | Live | Geographic context; tiles requested directly by the visitor, not scraped or redistributed by this repository. |
| Example OCR files | Project-created fictional examples | Demo | Local OCR testing only. |

LGD's catalogue is published under NDSAP and the OGD platform's Government Open Data License–India. NWDP lists the resource license as **Other (Open)**; retain the original resource attribution and note the transformation rather than asserting that every source uses the same license. OSM data is available under ODbL and must retain attribution. Read the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) before scaling public traffic.

The counts represent 23 district labels, 41,005 unique LGD village entries and 41,188 NWDP administrative features. Some NWDP source rows omit location labels. LGD codes are not J.L. numbers. The geometry is administrative, not legal cadastral boundaries.

## Keep future records private

Store real khatians only in an authorized, access-controlled database after confirming rights of use. Do not commit owner information, scanned documents, government credentials, database exports or support messages. Do not scrape Banglarbhumi. There is no public bulk Record of Rights dataset bundled here.
