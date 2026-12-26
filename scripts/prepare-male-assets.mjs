import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const BASE_URL =
  'https://raw.githubusercontent.com/authorOd/3d-anatomy-atlas/main/packages/data/releases/1.2.0';
const OUT_DIR = path.resolve('public/models/male');
const CONCURRENCY = 6;

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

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

async function downloadVerified(relPath, expectedSha, targetPath) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  if (fs.existsSync(targetPath) && expectedSha) {
    const existing = fs.readFileSync(targetPath);
    if (sha256(existing) === expectedSha) {
      return existing;
    }
  }
  const buf = await fetchWithRetry(`${BASE_URL}/${relPath}`);
  if (expectedSha && sha256(buf) !== expectedSha) {
    throw new Error(`SHA-256 mismatch for ${relPath}`);
  }
  fs.writeFileSync(targetPath, buf);
  return buf;
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  async function next() {
    while (idx < items.length) {
      const current = items[idx++];
      await worker(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
}

async function main() {
  console.log('[male-assets] Preparing Z-Anatomy 1.2.0 economy assets...');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Download metadata & docs
  for (const docFile of ['ATTRIBUTION.md', 'LICENSES.md', 'SHA256SUMS']) {
    const buf = await fetchWithRetry(`${BASE_URL}/${docFile}`);
    fs.writeFileSync(path.join(OUT_DIR, docFile), buf);
  }

  const manifestBuf = await fetchWithRetry(`${BASE_URL}/manifest.json`);
  const manifest = JSON.parse(manifestBuf.toString('utf8'));

  const enDictBuf = await downloadVerified(
    manifest.dictionaries.en.path,
    manifest.dictionaries.en.sha256,
    path.join(OUT_DIR, 'names-en.json')
  );
  const laDictBuf = await downloadVerified(
    manifest.dictionaries.la.path,
    manifest.dictionaries.la.sha256,
    path.join(OUT_DIR, 'names-la.json')
  );

  // Slim dictionaries to plain { id: name } maps for fast client parsing
  const enRaw = JSON.parse(enDictBuf.toString('utf8')).entries;
  const laRaw = JSON.parse(laDictBuf.toString('utf8')).entries;
  const enSlim = {};
  const laSlim = {};
  for (const [k, v] of Object.entries(enRaw)) enSlim[k] = v.name;
  for (const [k, v] of Object.entries(laRaw)) laSlim[k] = v.name;
  fs.writeFileSync(path.join(OUT_DIR, 'names-en.slim.json'), JSON.stringify(enSlim));
  fs.writeFileSync(path.join(OUT_DIR, 'names-la.slim.json'), JSON.stringify(laSlim));

  // Download all 66 economy GLBs with SHA-256 verification
  const chunks = manifest.chunks;
  console.log(`[male-assets] Downloading & verifying ${chunks.length} economy GLB chunks...`);
  let done = 0;
  await runPool(chunks, CONCURRENCY, async (chunk) => {
    const relPath = chunk.files.economy.path;
    const expectedSha = chunk.files.economy.sha256;
    await downloadVerified(relPath, expectedSha, path.join(OUT_DIR, relPath));
    done++;
    if (done % 15 === 0 || done === chunks.length) {
      console.log(`[male-assets]   ${done}/${chunks.length} chunks ready`);
    }
  });

  // Write slimmed manifest (economy only)
  const slimManifest = {
    model: manifest.model,
    version: manifest.version,
    bounds: manifest.bounds,
    systems: manifest.systems,
    materials: manifest.materials,
    structures: manifest.structures.map((s) => ({
      id: s.id,
      parent: s.parent,
      system: s.system,
      kind: s.kind,
      ...(s.side ? { side: s.side } : {}),
      ...(s.meshes ? { meshes: s.meshes } : {}),
      ...(s.asset ? { asset: s.asset } : {}),
      ...(s.source?.object ? { source: { object: s.source.object } } : {}),
    })),
    chunks: chunks.map((c) => ({
      id: c.id,
      system: c.system,
      meshStart: c.meshStart,
      meshCount: c.meshCount,
      priority: c.priority,
      files: { economy: c.files.economy },
    })),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(slimManifest));

  // Compute exact world-space bounding boxes per meshIndex from decoded GLB vertices
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

  const boundsByMesh = new Array(manifest.meshCount);
  let detectedGlobalIds = false;
  let detectedLocalIds = false;

  console.log('[male-assets] Computing exact per-structure 3D bounding boxes...');
  for (const chunk of chunks) {
    const glbPath = path.join(OUT_DIR, chunk.files.economy.path);
    const doc = await io.read(glbPath);
    const root = doc.getRoot();
    const nodes = root.listNodes();
    for (const node of nodes) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const t = node.getTranslation();
      const s = node.getScale();
      for (const prim of mesh.listPrimitives()) {
        const posAcc = prim.getAttribute('POSITION');
        const idAcc = prim.getAttribute('_ID');
        if (!posAcc || !idAcc) continue;

        const count = posAcc.getCount();
        const pos = new Float32Array(3);
        const idVec = new Float32Array(2);

        // Track min/max in world space per id.x (@gltf-transform getElement returns normalized floats)
        const localBounds = new Map();
        for (let i = 0; i < count; i++) {
          posAcc.getElement(i, pos);
          idAcc.getElement(i, idVec);
          const rawId = Math.round(idVec[0]);
          const wx = pos[0] * s[0] + t[0];
          const wy = pos[1] * s[1] + t[1];
          const wz = pos[2] * s[2] + t[2];

          let b = localBounds.get(rawId);
          if (!b) {
            b = [wx, wy, wz, wx, wy, wz];
            localBounds.set(rawId, b);
          } else {
            if (wx < b[0]) b[0] = wx;
            if (wy < b[1]) b[1] = wy;
            if (wz < b[2]) b[2] = wz;
            if (wx > b[3]) b[3] = wx;
            if (wy > b[4]) b[4] = wy;
            if (wz > b[5]) b[5] = wz;
          }
        }

        for (const [rawId, b] of localBounds.entries()) {
          let globalIdx;
          if (chunk.meshStart > 0 && rawId >= chunk.meshStart && rawId < chunk.meshStart + chunk.meshCount) {
            detectedGlobalIds = true;
            globalIdx = rawId;
          } else if (rawId >= 0 && rawId < chunk.meshCount) {
            if (chunk.meshStart > 0) detectedLocalIds = true;
            globalIdx = chunk.meshStart + rawId;
          } else {
            globalIdx = rawId;
          }
          const rounded = b.map((n) => Math.round(n * 10000) / 10000);
          boundsByMesh[globalIdx] = rounded;
        }
      }
    }
  }

  let aggMin = [Infinity, Infinity, Infinity];
  let aggMax = [-Infinity, -Infinity, -Infinity];
  for (const b of boundsByMesh) {
    if (!b) continue;
    for (let k = 0; k < 3; k++) {
      if (b[k] < aggMin[k]) aggMin[k] = b[k];
      if (b[k + 3] > aggMax[k]) aggMax[k] = b[k + 3];
    }
  }

  const missingCount = boundsByMesh.filter((b) => !b).length;
  const idMode = detectedGlobalIds && !detectedLocalIds ? 'global' : 'local';
  console.log(
    `[male-assets] Computed bounds for ${manifest.meshCount - missingCount}/${manifest.meshCount} meshes. Detected _ID mode: ${idMode}`
  );
  console.log(`[male-assets] Aggregate world bounds: min=${JSON.stringify(aggMin)}, max=${JSON.stringify(aggMax)}`);

  fs.writeFileSync(
    path.join(OUT_DIR, 'structure-bounds.json'),
    JSON.stringify({ idMode, meshCount: manifest.meshCount, bounds: boundsByMesh })
  );
  console.log('[male-assets] Complete.');
}

main().catch((err) => {
  console.error('[male-assets] Failed:', err);
  process.exit(1);
});
