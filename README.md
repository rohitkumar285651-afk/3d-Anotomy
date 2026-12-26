# AnatoSphere 3D – Explore the Human Body

An interactive, medically structured 3D human anatomy learning and visualization web application built with **React**, **TypeScript**, **Three.js / React Three Fiber**, **Tailwind CSS**, and **meshoptimizer**.

Designed for medical students, nursing students, biology learners, and educators, **AnatoSphere 3D** lets you orbit around real segmented 3D human anatomy models, inspect `3,898` clickable meshes, smoothly zoom and focus onto individual organs, peel away anatomical layers, explore guided curricula, and test your spatial knowledge with an interactive 3D anatomy quiz.

> **Medical Disclaimer:** *AnatoSphere 3D is an educational anatomy platform. It is not intended to replace professional medical advice, diagnosis, or treatment.*

---

## Core Features

### Interactive 3D Anatomy Engine
- **Male & Female 3D Atlases**:
  - **Adult Male Complete Atlas**: `66` progressive, `EXT_meshopt_compression`-encoded GLB chunks containing `3,898` individual meshes mapped across `4,484` Terminologia Anatomica (TA2) structures with precomputed world-space bounding boxes.
  - **Adult Female Reference Organ Set**: `29` `meshoptimizer`-compressed GLBs covering female surface skin, pelvis, vertebrae, brain, spinal cord, heart, major vasculature, respiratory tract, digestive/hepatobiliary organs, urinary organs, thymus, spleen, uterus, ovaries, fallopian tubes, and vagina.
- **Exact Mesh Picking & Camera Focus**: Hover tooltips and visible-mesh raycasting allow clicking directly through translucent skin onto deep organs. Selecting any structure from 3D, search, sidebar, or related links smoothly animates the camera onto its exact bounding center and illuminates the mesh.
- **Anatomical Views & Controls**: Instant camera presets (`Front`, `Back`, `Left`, `Right`, `Reset`), free `OrbitControls` rotate/zoom/pan, `Ghost Skin` / `Solid Skin` / `No Skin` modes with opacity slider, radial **Exploded View** slider, and **Isolate Structure** mode.

### Navigation, Information & Comparison
- **11 System Views**: `Overview` plus `Skeletal`, `Muscular`, `Nervous`, `Cardiovascular`, `Respiratory`, `Digestive`, `Urinary`, `Reproductive`, `Lymphatic`, and `Integumentary` systems with individual eye-toggle visibility, `Show All` / `Hide All`, and 6 one-click **Layer Dissection** presets (`Skin`, `Muscles`, `Skeleton`, `Organs`, `Vessels`, `Nerves`).
- **Curated Medical Knowledge Base**: `70` richly documented anatomical entries across [bones.json](src/data/bones.json) (`16`), [muscles.json](src/data/muscles.json) (`13`), and [organs.json](src/data/organs.json) (`41`), plus fallback TA2 inspection across all `3,898` Male atlas structures.
- **Beginner / Clinical Toggle**: Switch between plain-language explanations and clinical anatomical morphology, medical relevance, clickable related structures, and high-yield facts.
- **Side-by-Side Comparison**: Contrast any two structures concurrently in the Compare dialog and jump straight to inspecting either structure in 3D.
- **Instant Fuzzy Search**: Search by English name, common term, Latin nomenclature (TA2), or body system—automatically switching models or revealing deep layers as needed.

### Educational Modes
- **Learning Mode**: `7` multi-step guided curricula ([learningModules.json](src/data/learningModules.json)) synchronized directly to 3D camera framing with persistent step completion in `localStorage`.
- **Quiz Challenge**: `26` interactive questions ([quizQuestions.json](src/data/quizQuestions.json)) filterable by body system and difficulty (`Foundation`, `Intermediate`, `Clinical`), including direct **3D Identification** clicking challenges and **Inspect Answer in 3D → Back to Quiz** navigation without losing score or streak.

---

## Tech Stack

- **Frontend**: React `19`, TypeScript `5.9`, Vite, Tailwind CSS `v4`, Framer Motion, Lucide React
- **3D Engine & Optimization**: Three.js (`0.187`), React Three Fiber (`v9`), `@react-three/drei` (`v10`), `meshoptimizer`, custom GPU `DataTexture` shaders (`src/anatomy/HighlightEffect.ts`)
- **State & Testing**: Zustand (`v5`), Vitest (`v5`)

---

## Project Structure

```text
├── public/
│   └── models/
│       ├── ATTRIBUTION.md          # Complete Creative Commons source attributions
│       ├── LICENSES.md             # Upstream asset licence summary
│       ├── male/                   # 66 Z-Anatomy 1.2.0 economy GLBs, TA2 names, & bounds
│       └── female/                 # 29 optimized HuBMAP VH_Female organ GLBs & manifest
├── scripts/
│   ├── prepare-male-assets.mjs     # Downloads, SHA-256 verifies & bounds-indexes Male GLBs
│   └── prepare-female-assets.mjs   # Downloads, simplifies & meshopt-compresses Female GLBs
├── src/
│   ├── anatomy/                    # R3F Canvas components, shaders, OrbitControls & loaders
│   ├── components/                 # Navbar, Sidebar, SearchBar, ViewControls, InfoPanel, Modals
│   ├── data/                       # Curated JSON databases (bones, muscles, organs, quiz, etc.)
│   ├── hooks/                      # useAnatomySelection & smooth useCameraFocus hooks
│   ├── pages/                      # Explorer, LearningMode & QuizView workspaces
│   ├── store/                      # Zustand global anatomy & quiz session store
│   ├── types/                      # Strict TypeScript anatomical & manifest interfaces
│   └── utils/                      # Hierarchy expansion, search & camera bounding-box math
└── tests/                          # Vitest integrity, mapping & camera test suites
```

---

## Getting Started

### Prerequisites
- **Node.js** `20+` (verified with Node `v24.19.0` / `npm 11.17.0`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```
Open http://localhost:5173/ in a modern Chromium, Edge, or Firefox browser with WebGL enabled.

### 3. Run Unit & Dataset Integrity Tests
```bash
npm test
```

### 4. Build for Production
```bash
npm run build
npm run preview
```

### 5. Regenerate 3D Assets from Upstream (Optional)
All optimized `meshopt` GLBs and manifests are already included in `public/models/`. To re-download, verify SHA-256 checksums, and re-index from upstream Open-Science sources:
```bash
npm run prepare:assets
```

---

## 3D Asset Attribution & Documented Scope

Full licensing details and upstream modification notes live in [public/models/ATTRIBUTION.md](public/models/ATTRIBUTION.md) and [public/models/LICENSES.md](public/models/LICENSES.md):

- **Z-Anatomy 1.2.0 (`adult-male`)** — [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), derived from **BodyParts3D** (© DBCLS, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) via [`authorOd/3d-anatomy-atlas`](https://github.com/authorOd/3d-anatomy-atlas) data release (no `CPAL-1.0` viewer source code used). Includes **Brain for Blender** (`CC BY-SA 3.0`), University of Dundee Cranial Nerves (`CC BY 4.0`), HuBMAP Visible Human Male Kidneys/Ureters (`CC BY 4.0`), and OpenEar "Delta" (`CC BY 4.0`).
- **HuBMAP Human Reference Atlas (`VH_Female`)** — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) from [`hubmapconsortium/ccf-3d-reference-object-library`](https://github.com/hubmapconsortium/ccf-3d-reference-object-library).
- **Educational Content** — Grounded in OpenStax *Anatomy & Physiology 2e* (`CC BY 4.0`), NCI SEER Training Modules, and Terminologia Anatomica 2 (TA2).

### Known Model Scope Notes
- **Male Model**: Z-Anatomy 1.2.0 terminates the distal colon at the sigmoid colon without a separate rectum mesh and integrates the ileum within the jejunoileal small intestine loop.
- **Female Model**: HuBMAP `VH_Female` models female body surface, pelvis, vertebral spine, brain/spinal cord, internal thoracic/abdominal organs, and female reproductive organs; appendicular limb bones and skeletal musculature are explored in the Male Atlas.
