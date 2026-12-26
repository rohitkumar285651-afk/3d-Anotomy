# AnatoSphere 3D — 3D Model & Anatomical Data Attribution

AnatoSphere 3D uses open-source, peer-reviewed and community-curated 3D human anatomy datasets under Creative Commons licences. Only the 3D meshes, manifests, and terminology dictionaries are included; our interactive viewer and educational application are built independently from scratch.

---

## 1. Adult Male Full-Body Segmented Atlas (`public/models/male/`)

Derived from **Z-Anatomy 1.2.0 (`adult-male` economy GLB release)** and its curated upstream sources:

- **Z-Anatomy — The libre 3D atlas of anatomy** (derived from **BodyParts3D**, © The Database Center for Life Science, `CC BY 4.0` / `CC BY-SA 2.1 Japan`):
  - Licence: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
  - Source: [Z-Anatomy/Models-of-human-anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) (adapted via `authorOd/3d-anatomy-atlas` data release 1.2.0)
  - Adaptations in AnatoSphere 3D: Exported economy GLB chunks indexed with per-structure world bounding boxes (`structure-bounds.json`) and mapped to curated educational modules.

- **Brain for Blender** (Cerebral cortex & white matter surfaces):
  - Author: Anderson M. Winkler ([brainder.org](https://brainder.org/research/brain-for-blender/))
  - Licence: [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) (adapted under `CC BY-SA 4.0`)

- **Cranial Nerves**:
  - Adapted in Z-Anatomy in part from *"Cranial Nerves and Foramina"*, University of Dundee (CAHID), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- **Visible Human Male Kidney & Ureter (3D Reference Organs)**:
  - Authors: Browne K., Schlehlein H., **Human Reference Atlas (HuBMAP HRA)** — Kidney Male Left/Right v1.3, Ureter Male Left/Right v1.2 ([humanatlas.io/3d-reference-library](https://humanatlas.io/3d-reference-library))
  - Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

- **OpenEar — Temporal Bone "Delta" (Visible Ear Simulator anatomy)**:
  - Authors: Sieber D. M., Andersen S. A. W., Sørensen M. S., Mikkelsen P. T. (Zenodo `10.5281/zenodo.4362584` / *Scientific Data* 2019)
  - Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

- **Anatomical Nomenclature**:
  - English & Latin terms from Z-Anatomy object names and **Terminologia Anatomica 2 (TA2 / FIPAT)**, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

---

## 2. Adult Female Reference Organ Set (`public/models/female/`)

Derived from the **HuBMAP Human Reference Atlas (HRA) 3D Reference Object Library (`VH_Female` v1.2 & v1.4)**:

- **Source**: [hubmapconsortium/ccf-3d-reference-object-library](https://github.com/hubmapconsortium/ccf-3d-reference-object-library) (`VH_Female` GLB assets including Skin, Pelvis, Vertebrae, Brain, Spinal Cord, Heart, Major Blood Vasculature, Lungs, Trachea, Larynx, Main Bronchi, Liver, Gallbladder, Pancreas, Spleen, Thymus, Small & Large Intestines, Kidneys, Ureters, Urinary Bladder, Uterus, Ovaries, Fallopian Tubes, and Vagina)
- **Authors**: Kristen Browne, Heidi Schlehlein, et al., **NIH HuBMAP / Human Reference Atlas**
- **Licence**: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Adaptations in AnatoSphere 3D**: Meshes welded, decimated with `meshoptimizer` (`simplify` + `EXT_meshopt_compression`) for smooth real-time WebGL performance, and indexed into `public/models/female/manifest.json`.

---

## 3. Documented Anatomical Scope & Model Notes

- **Male Atlas**: Complete musculoskeletal, neurovascular, visceral, and male urogenital anatomy (`3,898` meshes). Note that Z-Anatomy 1.2.0 combines the ileum and jejunum loops and terminates the distal large intestine at the sigmoid colon without a separate rectum mesh; skeletal anatomy also omits detailed fascial/ligamentous variations beyond included joint ligaments.
- **Female Reference Set**: Includes high-resolution female body surface, pelvis, vertebral column, brain, spinal cord, thoracic/abdominal organs, and full female reproductive organs (`Uterus`, `Ovaries`, `Fallopian Tubes`, `Vagina`). Appendicular limb bones and skeletal musculature are provided in the Complete Adult Male Atlas.

---

## 4. Educational Curriculum & Medical Reference Sources

Educational descriptions and quiz facts are grounded in open medical reference textbooks:
- **OpenStax *Anatomy and Physiology 2e*** ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))
- **NCI SEER Training Modules** (U.S. National Cancer Institute — Public Domain)
- **Terminologia Anatomica 2 (TA2)**

> **Medical Disclaimer**: AnatoSphere 3D is an educational anatomy platform. It is not intended to replace professional medical advice, diagnosis, or treatment.
