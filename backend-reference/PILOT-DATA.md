# KhatianCheck real-data pilot — what is real, what is not

## Included now

The app includes **all 41,188 administrative village polygon features in the supplied West Bengal government dataset**, grouped across 23 district labels and 364 district/block combinations. The citizen-facing **Explore West Bengal villages** screen loads one block at a time, supports selecting individual villages and downloading a selected block. The original 72-feature Matigara subset remains included for convenience. The real geographic context is separate from record search.

Source: [National Water Data Portal — West Bengal village boundaries GeoJSON](https://nwdp.nwic.gov.in/dataset/village-boundary/resource/1a8e4af1-42ad-4403-b116-3e8e6f357a88). Producer listed as Geological Survey of India. Resource metadata says 2 May 2025, license Other (Open). Source copyright policy permits accurate reproduction with attribution: https://nwdp.nwic.gov.in/footer/copyrightPolicy. Transformed from EPSG:7755 to EPSG:4326 with GDAL, retaining village, district, block and village code only. No private ownership data. See `public/data/README.txt` for full provenance.

The included khatian seeds remain fictional. **No actual khatian records, dag polygons, or legal mouza maps are included.** No authorised bulk khatian data was identified in the research; the statewide village boundary collection is not a substitute. KhatianCheck never scrapes the government portal and never attempts to automate captcha.

## A one-village data collection plan

Choose one actual mouza near your pilot participants. The included statewide explorer (including Matigara) provides a starting context, not confirmation of the corresponding legal mouza. Confirm district, block, mouza name, JL number if available, and the RS/LR record type/edition with the participants and government source. Do not conflate village codes, mouza IDs, RS dag numbers and LR dag numbers.

1. **Consent and records (10–20 samples to begin).** Ask family or friends who have their own records to contribute with permission from all relevant parties. Explain private testing, masked public lookup and optional map display separately. Obtain a documented permission decision. Keep the consent evidence outside the application in restricted storage; do not store names or contact details in KhatianCheck.
2. **Manual authoritative lookup.** A participant can manually visit [Banglarbhumi](https://banglarbhumi.gov.in/BanglarBhumi/Home.action), use its Know Your Property or certified-copy service, enter district/block/mouza plus their khatian/plot number, and complete the verification themselves. The portal's lookup is described [here](https://www.adityabirlacapital.com/abc-of-money/banglarbhumi-west-bengal-land-record). Do not enumerate, scrape, bypass CAPTCHA or assume permission to redistribute merely because a record is visible. A locally issued/certified copy may be preferable.
3. Record the numeric fields using `import-templates/record-collection.csv`. One row per owner share; group by location, khatian and plot entry when preparing JSON, preserving repeated dag entries when they truly occur in the record. Note: the CSV is a data-collection worksheet, not an automatic CSV importer. The admin imports the corresponding JSON template. Transcribe identifiers as strings to preserve slashes and leading zeros, and use decimal acres (decimals/dismil: 1/100 acre) for area.
4. Redact names, addresses, IDs, phone numbers, document numbers that identify people unnecessarily, and signatures from any working copy. Don't submit the PDF to admin; citizen OCR processes uploads temporarily. Compare each value against the source manually. For a pilot, exclude ambiguous units or mixed RS/LR identifiers until reviewed.
5. **Mouza map:** Request the applicable legally obtainable mouza map (matching the record type/edition and village) through the local BL&LRO or the relevant government map-copy service. Obtain reuse permission for any traced derivative before publishing it. Do not trace from arbitrary village boundary geometries.
6. **QGIS:** Georeference the source map using reliable control points, choose a suitable projected CRS for digitizing, create a polygon layer with string field `dag`, digitize 30–50 named plot outlines, enable snapping, check valid geometry and avoid unintended overlaps, and export as GeoJSON in EPSG:4326 (WGS84 longitude/latitude). Read the [QGIS georeferencing guide](https://docs.qgis.org/3.44/en/docs/user_manual/plugins/core_plugins/plugins_georeferencer.html). Accuracy depends on source and control points; do not present traces as survey geometry.
7. Check the original source and permissions before importing. For village context, use the separate Matigara GeoJSON or another specifically identified licensed administrative dataset, not the traced plot layer. A village boundary is never a legal plot boundary.

## Import into the application

Start the supplied Compose stack (README), then open `https://localhost/admin`, authenticate with your configured admin credentials.

Existing V1 users must apply the new idempotent migration before launching V3:
```sh
docker compose exec -T db psql -U khatian -d khatian < db/03-pilot.sql
docker compose up --build
```
For a fresh database, all numbered SQL files run automatically.

### Record

- Copy `import-templates/record-template.json`. Fill every location label, identifier, date, plot and share. Acceptable source kinds: `consented_document` or `manual_portal_copy`. The template intentionally contains blanks/false consent; it cannot create a pretend real record.
- Do not add any identifying owner-name/address fields. Unexpected fields in a record import are rejected.
- Set `consentConfirmed:true` only when permission genuinely covers collection and private use.
- Leave `publicSearch:false` by default. Import saves a restricted draft. Set it true only with explicit consent to public masked lookup of the location, khatian, dag, share and area values; even these values may be re-identifiable. Leave `allowPlotMap:false` unless the map association is separately consented.
- Click **Validate and apply**. The server runs the arithmetic checks and returns a result. Mismatch records can be retained for investigation; never call them verified government records.
- Publish an existing reviewed draft via the admin command only when the required permission is documented. The citizen search uses only public/consented entries and the labelled fictional sample records.
- On withdrawal, revoke public search immediately using the `revoke` command. If requested, delete the record; database cascading removes its plot/share rows. Old backups must follow the site's reviewed retention/deletion rules.

### Map

- Copy `import-templates/map-template.json`. Supply the exact same location labels used for khatians, and replace the empty `geojson` with the QGIS-exported FeatureCollection.
- For `traced_plot`, every feature must have a unique `properties.dag` string. For `village_boundary`, import one village polygon/multipolygon at a time after confirming its link to the pilot location. Do not invent that join. Source attribution and date are required, as is `rightsConfirmed:true`.
- Leave `publicMap:false` unless source reuse and publication are authorised. Reimporting a geometry replaces its previously stored shape for that location/dag. Withdrawing the map hides it from public results.
- A map can appear in a real-record result only when both the layer is public and the exact public record has `allowPlotMap:true`. Only matching dag polygons are returned, not an inventory of surrounding parcels.
- Shapes are reference-only. Geometry validation covers GeoJSON type, coordinate ranges, closed nonzero-area rings, bounded vertex counts, and identifiers; it does not substitute for QGIS topology/georeferencing QA. No shape-based ownership or area judgment is made.

## Useful alternative with zero stored real records

Citizen uploads still allow OCR and manual confirmation for a real document in the full stack. The separate **Check numbers manually** flow works entirely in the browser, even without database or OCR services. Nothing is uploaded in this mode. If the location is absent, choose manual location entry. Arithmetic is checked and a result explicitly says there is no stored comparison; the official portal is offered. No document or extracted personal fields are saved. This works even before the pilot database gets its first authorised record, but it cannot establish authenticity, completeness, or ownership.

## Pilot acceptance targets

- 10–20 authorised records collected and independently reviewed; report how many pass/fail, not an invented accuracy percentage.
- 30–50 manually digitized dag outlines from a properly licensed map, only after actual collection; retain source/edition, verification and permission details.
- All public record results identify the source, date, scope and limitations. Test duplicate dags, area discrepancies, unavailable records, withdrawn records, OCR misreads, map rights, low-end mobile and Bengali.
- Complete a security, data rights and privacy review before public hosting; document consent and opt-out handling. Current pilot import runs locally in the provided Next/PostgreSQL/FastAPI stack.

The location dropdown now includes all named features in the statewide administrative directory as reference options (not as verified cadastral mouzas), alongside separately identified stored record locations. Optional J.L. is user-entered and not used as a database join. This avoids wrongly merging similarly named revenue and administrative villages. To build an authoritative complete mouza list, obtain a licensed, official district/block/mouza/J.L. master from the responsible Land & Land Reforms department.
