<div align="center">

<img src="website/public/brand/khatiancheck-logo.webp" alt="KhatianCheck" width="300" />

# KhatianCheck

**Know your land record. Check the numbers. Explore your village.**

স্বচ্ছ ভূমি তথ্য · সহজ খতিয়ান যাচাই

[![Live beta](https://img.shields.io/badge/Live-Public%20Beta-11643E?style=for-the-badge)](https://khatiancheck-wb-pilot.pebblychart16.chatgpt.site/)
![Region](https://img.shields.io/badge/For-West%20Bengal-11643E?style=for-the-badge&logo=mapbox&logoColor=white)
![Languages](https://img.shields.io/badge/English-%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE-437E57?style=for-the-badge)

![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-Attribution-7EBC6F?style=flat-square&logo=openstreetmap&logoColor=white)
![OCR](https://img.shields.io/badge/OCR-On--device-11643E?style=flat-square)
![Support](https://img.shields.io/badge/Support-Cloudflare%20Worker%20%2B%20D1-F38020?style=flat-square&logo=cloudflare&logoColor=white)

[**Explore live beta**](https://khatiancheck-wb-pilot.pebblychart16.chatgpt.site/) · [Maps](https://khatiancheck-wb-pilot.pebblychart16.chatgpt.site/maps/) · [Report an issue](https://khatiancheck-wb-pilot.pebblychart16.chatgpt.site/support/)

<img src="website/public/brand/property-model.webp" alt="Original textured 3D illustration of cultivated fields and a rural home" width="560" />

</div>

---

## 🌱 What is KhatianCheck?

Land records can be difficult to interpret, especially when handwritten numbers, ownership shares, plot area and official location names all need to be considered together.

KhatianCheck is an independent, mobile-first civic-tech project for West Bengal. It helps citizens understand the numerical information in their khatian, review a photo or PDF on their own device, detect possible arithmetic inconsistencies and explore administrative village boundaries alongside real roads and landmarks.

> **Public beta:** Manual consistency checks, local OCR and village maps are available. Search by khatian number is intentionally unavailable until lawful, authorized access to actual Record of Rights data can be established.

**Independent tool. Not a government website. Results are not legal proof of ownership.**
**check here**- https://khatiancheck.vercel.app/
## ✨ What you can do today

| Feature | Availability | Details |
| --- | --- | --- |
| Manual khatian check | Available | Enter dag, total plot area, ownership shares and recorded areas. |
| Photo or PDF OCR | Available | Extract Bengali and English fields locally; review and correct each result. |
| Consistency result | Available | Check share totals, share × area and duplicate dags. |
| Village explorer | Available | Pan, zoom, select and overlay government administrative outlines on OpenStreetMap. |
| Interactive 3D illustration | Available | Rotate and zoom the original Blender model; lightweight fallback for low-powered devices. |
| Khatian number lookup | Awaiting authorized data | No live government lookup or fictional records presented as real. |
| Help and error reporting | Available | Privacy-minimized reports and a restricted administrator inbox. |

## 🗺️ Geographic coverage

The reference layers currently include:

- **23** district labels in the source snapshot.
- **41,005** unique LGD village entries.
- **41,188** NWDP administrative village boundary outlines.

These are geographic references, **not 41,188 khatian records or legal plot boundaries**. Not all source labels are complete, and administrative village outlines do not establish revenue mouza or J.L. boundaries.

See [Data Sources](DATA_SOURCES.md) for provenance, dates, attribution and reuse considerations.

## 🔍 How a check works

1. Select the district, block/revenue area and mouza, or enter the exact location when not listed.
2. Upload a permitted photo/PDF or enter the record manually. OCR runs in your browser.
3. Review detected values and correct any mistakes.
4. Receive a clear result and download a summary for personal reference.

A consistent result means the supplied figures pass the checks. It does **not** establish the authenticity of a document, legal title, ownership, possession, encumbrances or cadastral boundaries.

## 🧩 Architecture

~~~mermaid
flowchart TD
    A["Citizen • Mobile or desktop"] --> B["Next.js bilingual browser app"]
    B --> C["Local OCR • Tesseract + PDF.js"]
    B --> D["Scoped location directory + NWDP GeoJSON"]
    D --> E["OpenStreetMap basemap"]
    C --> F["Review and arithmetic checks"]
    F --> G["Result and downloadable summary"]
    B --> H["Separate support Worker"]
    H --> I["Private D1 reports"]
    J["Authorized government dataset • pending"] -.-> K["PostgreSQL / Supabase + server API • future"]
    K -.-> B
~~~

The current beta is a static Next.js export. It does not rely on our own live khatian database. The original PostgreSQL and FastAPI implementation is retained separately as a future-integration reference, not a deployed production backend.

## 🚀 Quick start

**Prerequisites:** Node.js 22+ (Node 24 recommended for all workspace tests), npm and Git.

From the repository root:

~~~powershell
cd website
npm ci
npm run dev
~~~

Open [http://localhost:3000](http://localhost:3000).

Build and run tests:

~~~powershell
npm test
npm run build
~~~

The static build is written to **website/out/**.

For the separate support service:

~~~powershell
cd ../support
node --test tests/support.test.mjs
~~~

The support Worker requires its own D1 database binding and runtime secrets on the deployment host. The repository does not include production credentials or live reports. The website links to the currently hosted support service by default.

## 📁 Repository structure

~~~
KhatianCheck/
├── website/                 # Live beta frontend, OCR runtime and geographic reference assets
│   ├── app/                 # Bilingual pages and UI
│   ├── lib/                 # OCR extraction, validation and arithmetic
│   ├── public/              # Branding, model assets, open reference data, fictional samples
│   └── tests/               # Browser-code regression tests
├── support/                 # Separate Cloudflare Worker/D1 service
│   ├── worker/
│   ├── drizzle/
│   └── tests/
├── backend-reference/       # Earlier PostgreSQL/FastAPI and Next API scaffolding
├── DATA_SOURCES.md
├── SECURITY.md
└── README.md
~~~

## ☁️ Deploy your frontend

The repository is designed for Git-based deployment. Select **website** as the project root; do not deploy backend-reference as a production service.

| Setting | Vercel | Cloudflare Pages |
| --- | --- | --- |
| Repository root | website | website |
| Framework | Next.js | Next.js (Static HTML Export) |
| Install | npm ci | npm ci |
| Build command | npm run build | npm run build |
| Output / publish directory | out | out |
| Node.js | 22+ | 22+ |

Set NEXT_PUBLIC_SITE_URL to your final public domain if you create an independent deployment. The support service and its database must be configured separately if you migrate them off the currently hosted beta.

[Next.js static exports](https://nextjs.org/docs/app/guides/static-exports) · [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/)

## 🔐 Privacy and responsible data

- Uploaded record photos/PDFs are processed locally in the browser by the beta; no document bytes are sent to the website server.
- The published reference data contains administrative geography, not owner names, addresses or live khatian records.
- Examples are visibly fictional. Never present them as official land records.
- Support reports are stored privately; administrator access is restricted.
- Government records must be acquired through authorized channels. No scraping of Banglarbhumi.
- Keep future khatian data, private reports, document uploads, credentials and database exports out of Git. See [Security](SECURITY.md).

## 🧪 Validation

The project includes regression checks for arithmetic, duplicate dags, Bengali/English extraction, scoped location selection, file validation and support access control. A deterministic suite exercises 5,000 synthetic arithmetic cases. The beta has been tested with labelled fictional PDF and image documents; real-record accuracy and high-traffic testing remain future work.

## 🛤️ Roadmap

- [x] Mobile-first Bengali/English interface
- [x] Real administrative reference maps
- [x] Local OCR and consistency checking
- [x] Interactive 3D illustration with low-end-device fallback
- [x] Help and protected support inbox
- [ ] Authorized real Record of Rights dataset or API
- [ ] Secure PostgreSQL/Supabase integration for permitted comparisons
- [ ] Representative real-document testing with consent
- [ ] Production-scale performance and security evaluation

## 🙏 Credits and data attribution

- [Local Government Directory](https://data.gov.in/catalog/local-government-directory-lgd), Ministry of Panchayati Raj.
- [National Water Data Portal / Geological Survey of India](https://nwdp.nwic.gov.in/dataset/village-boundary/resource/1a8e4af1-42ad-4403-b116-3e8e6f357a88).
- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Tesseract, PDF.js, Leaflet, Next.js, Tailwind CSS and model-viewer.

The app's software, brand assets and separate datasets have different rights and attribution requirements. See [Data Sources](DATA_SOURCES.md). No open-source license for the app is asserted here.

<div align="center">

**Built to make land-record information easier to understand.**<br/>
KhatianCheck · West Bengal · Independent public beta

</div>
