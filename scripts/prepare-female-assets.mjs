import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const BASE_URL =
  'https://raw.githubusercontent.com/hubmapconsortium/ccf-3d-reference-object-library/main';
const OUT_DIR = path.resolve('public/models/female');
const CACHE_DIR = path.resolve('.asset-cache/female');

const FEMALE_ASSETS = [
  { id: 'f-skin', name: 'Body Surface (Female Skin)', file: 'VH_Female/v1.2/VH_F_Skin.glb', out: 'skin.glb', system: 'integumentary', curatedId: 'body-surface', color: '#dca98f', isSkin: true, ratio: 0.14 },
  { id: 'f-brain', name: 'Brain (Female Reference)', latinName: 'Encephalon', file: 'VH_Female/v1.2/Allen_F_Brain.glb', out: 'brain.glb', system: 'nervous', curatedId: 'brain', color: '#ebae9d', ratio: 0.15 },
  { id: 'f-spinal-cord', name: 'Spinal Cord', latinName: 'Medulla spinalis', file: 'VH_Female/v1.2/VH_F_Spinal_Cord.glb', out: 'spinal_cord.glb', system: 'nervous', curatedId: 'spinal-cord', color: '#facc15', ratio: 0.15 },
  { id: 'f-heart', name: 'Heart', latinName: 'Cor', file: 'VH_Female/v1.2/VH_F_Heart.glb', out: 'heart.glb', system: 'cardiovascular', curatedId: 'heart', color: '#c83c3c', ratio: 0.35 },
  { id: 'f-vasculature', name: 'Major Blood Vasculature', latinName: 'Systema cardiovasculare', file: 'VH_Female/v1.4/3d-vh-f-blood-vasculature.glb', out: 'vasculature.glb', system: 'cardiovascular', curatedId: 'aorta', color: '#b83232', ratio: 0.12 },
  { id: 'f-lungs', name: 'Lungs', latinName: 'Pulmones', file: 'VH_Female/v1.4/3d-vh-f-lung.glb', out: 'lungs.glb', system: 'respiratory', curatedId: 'right-lung', color: '#e59a98', ratio: 0.12 },
  { id: 'f-trachea', name: 'Trachea', latinName: 'Trachea', file: 'VH_Female/v1.4/3d-vh-f-trachea.glb', out: 'trachea.glb', system: 'respiratory', curatedId: 'trachea', color: '#e4cbb8', ratio: 0.4 },
  { id: 'f-larynx', name: 'Larynx', latinName: 'Larynx', file: 'VH_Female/v1.4/3d-vh-f-larynx.glb', out: 'larynx.glb', system: 'respiratory', curatedId: 'larynx', color: '#d8c5b4', ratio: 0.45 },
  { id: 'f-bronchi', name: 'Main Bronchi', latinName: 'Bronchi principales', file: 'VH_Female/v1.4/3d-vh-f-main-bronchus.glb', out: 'bronchi.glb', system: 'respiratory', curatedId: 'bronchi', color: '#dfc6b4', ratio: 0.25 },
  { id: 'f-liver', name: 'Liver', latinName: 'Hepar', file: 'VH_Female/v1.2/VH_F_Liver.glb', out: 'liver.glb', system: 'digestive', curatedId: 'liver', color: '#9c4b3c', ratio: 0.35 },
  { id: 'f-gallbladder', name: 'Gallbladder', latinName: 'Vesica biliaris', file: 'VH_Female/v1.2/VH_F_Gallbladder.glb', out: 'gallbladder.glb', system: 'digestive', curatedId: 'gallbladder', color: '#7fa35a', ratio: 0.7 },
  { id: 'f-pancreas', name: 'Pancreas', latinName: 'Pancreas', file: 'VH_Female/v1.2/VH_F_Pancreas.glb', out: 'pancreas.glb', system: 'digestive', curatedId: 'pancreas', color: '#d99b5c', ratio: 0.5 },
  { id: 'f-spleen', name: 'Spleen', latinName: 'Splen', file: 'VH_Female/v1.2/VH_F_Spleen.glb', out: 'spleen.glb', system: 'lymphatic', curatedId: 'spleen', color: '#8f444c', ratio: 0.5 },
  { id: 'f-small-intestine', name: 'Small Intestine', latinName: 'Intestinum tenue', file: 'VH_Female/v1.2/VH_F_Small_Intestine.glb', out: 'small_intestine.glb', system: 'digestive', curatedId: 'small-intestine', color: '#d8937b', ratio: 0.45 },
  { id: 'f-large-intestine', name: 'Large Intestine', latinName: 'Intestinum crassum', file: 'VH_Female/v1.2/SBU_F_Intestine_Large.glb', out: 'large_intestine.glb', system: 'digestive', curatedId: 'large-intestine', color: '#c87e66', ratio: 0.5 },
  { id: 'f-kidney-l', name: 'Left Kidney', latinName: 'Ren sinister', file: 'VH_Female/v1.2/VH_F_Kidney_L.glb', out: 'kidney_l.glb', system: 'urinary', curatedId: 'kidneys', color: '#9e473f', ratio: 0.35 },
  { id: 'f-kidney-r', name: 'Right Kidney', latinName: 'Ren dexter', file: 'VH_Female/v1.2/VH_F_Kidney_R.glb', out: 'kidney_r.glb', system: 'urinary', curatedId: 'kidneys', color: '#9e473f', ratio: 0.35 },
  { id: 'f-ureter-l', name: 'Left Ureter', latinName: 'Ureter sinister', file: 'VH_Female/v1.2/VH_F_Ureter_L.glb', out: 'ureter_l.glb', system: 'urinary', curatedId: 'ureters', color: '#d9b589', ratio: 0.45 },
  { id: 'f-ureter-r', name: 'Right Ureter', latinName: 'Ureter dexter', file: 'VH_Female/v1.2/VH_F_Ureter_R.glb', out: 'ureter_r.glb', system: 'urinary', curatedId: 'ureters', color: '#d9b589', ratio: 0.45 },
  { id: 'f-bladder', name: 'Urinary Bladder', latinName: 'Vesica urinaria', file: 'VH_Female/v1.2/VH_F_Urinary_Bladder.glb', out: 'bladder.glb', system: 'urinary', curatedId: 'urinary-bladder', color: '#d4957e', ratio: 0.4 },
  { id: 'f-pelvis', name: 'Female Pelvis', latinName: 'Pelvis feminina', file: 'VH_Female/v1.2/VH_F_Pelvis.glb', out: 'pelvis.glb', system: 'skeletal', curatedId: 'pelvis', color: '#e6dcc2', ratio: 0.35 },
  { id: 'f-vertebrae', name: 'Vertebral Column (Spine)', latinName: 'Columna vertebralis', file: 'VH_Female/v1.2/VH_F_Vertebrae.glb', out: 'vertebrae.glb', system: 'skeletal', curatedId: 'spine', color: '#e6dcc2', ratio: 0.16 },
  { id: 'f-thymus', name: 'Thymus', latinName: 'Thymus', file: 'VH_Female/v1.2/VH_F_Thymus.glb', out: 'thymus.glb', system: 'lymphatic', curatedId: 'thymus', color: '#97bf5a', ratio: 0.65 },
  { id: 'f-uterus', name: 'Uterus', latinName: 'Uterus', file: 'VH_Female/v1.2/VH_F_Uterus.glb', out: 'uterus.glb', system: 'reproductive', curatedId: 'uterus', color: '#c46a88', ratio: 0.45 },
  { id: 'f-ovary-l', name: 'Left Ovary', latinName: 'Ovarium sinistrum', file: 'VH_Female/v1.2/VH_F_Ovary_L.glb', out: 'ovary_l.glb', system: 'reproductive', curatedId: 'ovaries', color: '#e0a96d', ratio: 0.9 },
  { id: 'f-ovary-r', name: 'Right Ovary', latinName: 'Ovarium dextrum', file: 'VH_Female/v1.2/VH_F_Ovary_R.glb', out: 'ovary_r.glb', system: 'reproductive', curatedId: 'ovaries', color: '#e0a96d', ratio: 0.9 },
  { id: 'f-tube-l', name: 'Left Fallopian Tube', latinName: 'Tuba uterina sinistra', file: 'VH_Female/v1.2/VH_F_Fallopian_Tube_L.glb', out: 'fallopian_l.glb', system: 'reproductive', curatedId: 'fallopian-tubes', color: '#d48299', ratio: 0.5 },
  { id: 'f-tube-r', name: 'Right Fallopian Tube', latinName: 'Tuba uterina dextra', file: 'VH_Female/v1.2/VH_F_Fallopian_Tube_R.glb', out: 'fallopian_r.glb', system: 'reproductive', curatedId: 'fallopian-tubes', color: '#d48299', ratio: 0.5 },
  { id: 'f-vagina', name: 'Vagina', latinName: 'Vagina', file: 'VH_Female/v1.2/VH_F_Vagina.glb', out: 'vagina.glb', system: 'reproductive', curatedId: 'vagina', color: '#b8657e', ratio: 0.5 },
];

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 750 * attempt));
    }
  }
}

function getWorldMatrix(node) {
  // Compute 4x4 world matrix recursively
  const parent = node.getParentNode();
  const local = node.getMatrix();
  if (!parent) return local;
  const pm = getWorldMatrix(parent);
  // column-major 4x4 multiply pm * local
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        pm[0 * 4 + r] * local[c * 4 + 0] +
        pm[1 * 4 + r] * local[c * 4 + 1] +
        pm[2 * 4 + r] * local[c * 4 + 2] +
        pm[3 * 4 + r] * local[c * 4 + 3];
    }
  }
  return out;
}

function computeDocBounds(doc) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const pos = new Float32Array(3);

  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = getWorldMatrix(node);
    for (const prim of mesh.listPrimitives()) {
      const acc = prim.getAttribute('POSITION');
      if (!acc) continue;
      for (let i = 0; i < acc.getCount(); i++) {
        acc.getElement(i, pos);
        const x = m[0] * pos[0] + m[4] * pos[1] + m[8] * pos[2] + m[12];
        const y = m[1] * pos[0] + m[5] * pos[1] + m[9] * pos[2] + m[13];
        const z = m[2] * pos[0] + m[6] * pos[1] + m[10] * pos[2] + m[14];
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (z < minZ) minZ = z;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (z > maxZ) maxZ = z;
      }
    }
  }
  if (!Number.isFinite(minX)) return null;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const dx = maxX - minX;
  const dy = maxY - minY;
  const dz = maxZ - minZ;
  const radius = Math.sqrt(dx * dx + dy * dy + dz * dz) / 2;
  return {
    min: [minX, minY, minZ].map((n) => Math.round(n * 10000) / 10000),
    max: [maxX, maxY, maxZ].map((n) => Math.round(n * 10000) / 10000),
    center: [cx, cy, cz].map((n) => Math.round(n * 10000) / 10000),
    radius: Math.round(radius * 10000) / 10000,
  };
}

async function main() {
  console.log('[female-assets] Preparing HuBMAP HRA Female Reference Organ Set...');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });

  // Download LICENSE
  const licenseBuf = await fetchWithRetry(`${BASE_URL}/LICENSE`);
  fs.writeFileSync(path.join(OUT_DIR, 'LICENSE.txt'), licenseBuf);

  const entries = [];
  let totalBytes = 0;

  for (const item of FEMALE_ASSETS) {
    const cacheFile = path.join(CACHE_DIR, path.basename(item.file));
    if (!fs.existsSync(cacheFile)) {
      console.log(`[female-assets] Downloading ${item.file}...`);
      const buf = await fetchWithRetry(`${BASE_URL}/${item.file}`);
      fs.writeFileSync(cacheFile, buf);
    }

    const outPath = path.join(OUT_DIR, item.out);
    const doc = await io.read(cacheFile);

    // Optimize & simplify heavy meshes while keeping anatomical silhouette crisp
    if (item.ratio < 0.85) {
      await doc.transform(
        dedup(),
        weld({ tolerance: 0.0005 }),
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: item.ratio,
          error: 0.002,
          lockBorder: false,
        }),
        prune(),
        meshopt({ encoder: MeshoptEncoder, level: 'medium' })
      );
    } else {
      await doc.transform(
        dedup(),
        prune(),
        meshopt({ encoder: MeshoptEncoder, level: 'medium' })
      );
    }

    await io.write(outPath, doc);
    const stat = fs.statSync(outPath);
    totalBytes += stat.size;

    const bounds = computeDocBounds(doc);
    entries.push({
      id: item.id,
      name: item.name,
      ...(item.latinName ? { latinName: item.latinName } : {}),
      file: item.out,
      system: item.system,
      curatedId: item.curatedId,
      color: item.color,
      ...(item.isSkin ? { isSkin: true } : {}),
      bounds,
    });
    console.log(`[female-assets]   -> ${item.out} (${(stat.size / 1024).toFixed(1)} KB)`);
  }

  // Compute global female body bounds from skin + organs
  let gMin = [Infinity, Infinity, Infinity];
  let gMax = [-Infinity, -Infinity, -Infinity];
  for (const e of entries) {
    if (!e.bounds) continue;
    for (let i = 0; i < 3; i++) {
      gMin[i] = Math.min(gMin[i], e.bounds.min[i]);
      gMax[i] = Math.max(gMax[i], e.bounds.max[i]);
    }
  }

  const manifest = {
    model: 'adult-female',
    source: 'HuBMAP Human Reference Atlas 3D Reference Object Library (VH_Female)',
    license: 'CC-BY-4.0',
    bounds: {
      min: gMin.map((n) => Math.round(n * 10000) / 10000),
      max: gMax.map((n) => Math.round(n * 10000) / 10000),
    },
    entries,
  };

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(
    `[female-assets] Complete! ${entries.length} GLBs total ${(totalBytes / 1024 / 1024).toFixed(2)} MB.`
  );
}

main().catch((err) => {
  console.error('[female-assets] Failed:', err);
  process.exit(1);
});
