import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildMaleIndex,
  CURATED_STRUCTURES,
  expandZAnatomyMeshes,
  getFemaleNormalizationOffset,
  getStructureBounds,
  resolveStructureInfo,
  searchStructures,
  type MaleBoundsFile,
} from '../src/utils/anatomyMapping';
import type { FemaleManifest, MaleManifest } from '../src/types/anatomy';

const maleManifest: MaleManifest = JSON.parse(
  fs.readFileSync(path.resolve('public/models/male/manifest.json'), 'utf-8')
);
const maleBounds: MaleBoundsFile = JSON.parse(
  fs.readFileSync(path.resolve('public/models/male/structure-bounds.json'), 'utf-8')
);
const enNames: Record<string, string> = JSON.parse(
  fs.readFileSync(path.resolve('public/models/male/names-en.slim.json'), 'utf-8')
);
const laNames: Record<string, string> = JSON.parse(
  fs.readFileSync(path.resolve('public/models/male/names-la.slim.json'), 'utf-8')
);
const femaleManifest: FemaleManifest = JSON.parse(
  fs.readFileSync(path.resolve('public/models/female/manifest.json'), 'utf-8')
);

const maleIndex = buildMaleIndex(maleManifest, maleBounds, enNames, laNames);

describe('Anatomical Mapping & Bounds Resolution', () => {
  it('expands visceral.liver without pulling overlapping Couinaud segments', () => {
    const liverMeshes = expandZAnatomyMeshes(
      'visceral.liver',
      maleIndex.byId,
      maleIndex.childrenByParent
    );
    expect(liverMeshes.length).toBe(1);
    expect(maleIndex.meshMeta[liverMeshes[0]].leafId).toBe('visceral.liver');
  });

  it('maps every male curated structure to non-empty 3D meshes and valid bounds', () => {
    for (const s of CURATED_STRUCTURES) {
      if (s.availability === 'female-only') continue;
      const meshes = maleIndex.curatedToMeshes.get(s.id) ?? [];
      expect(meshes.length, `No meshes resolved for ${s.id}`).toBeGreaterThan(0);

      const bounds = getStructureBounds(s.id, 'male', maleIndex, femaleManifest);
      expect(bounds, `No bounds for ${s.id}`).not.toBeNull();
      expect(bounds!.radius).toBeGreaterThan(0.005);
      expect(bounds!.center[1]).toBeGreaterThanOrEqual(0);
    }
  });

  it('normalizes female HuBMAP assembly onto y >= 0 and resolves uterine bounds', () => {
    const offset = getFemaleNormalizationOffset(femaleManifest);
    expect(femaleManifest.bounds.min[1] + offset[1]).toBeCloseTo(0, 4);

    const uterusBounds = getStructureBounds('uterus', 'female', maleIndex, femaleManifest);
    expect(uterusBounds).not.toBeNull();
    expect(uterusBounds!.min[1]).toBeGreaterThan(0.5);
    expect(uterusBounds!.radius).toBeGreaterThan(0.02);
  });

  it('resolves raw Z-Anatomy sub-meshes back to parent curated structures', () => {
    const info = resolveStructureInfo('cardiovascular.left_ventricle', 'male', maleIndex, femaleManifest);
    expect(info).not.toBeNull();
    expect(info!.isCurated).toBe(false);
    expect(info!.parentCuratedId).toBe('heart');
    expect(info!.latinName).toBeTruthy();
  });

  it('performs fuzzy search across curated and all Z-Anatomy structures', () => {
    const heartResults = searchStructures('heart', 'male', maleIndex);
    expect(heartResults[0]?.id).toBe('heart');

    const colonLeaf = searchStructures('ascending colon', 'male', maleIndex);
    expect(colonLeaf.some((r) => r.label.toLowerCase().includes('ascending colon'))).toBe(true);

    const femaleOnly = searchStructures('uterus', 'male', maleIndex);
    expect(femaleOnly[0]?.id).toBe('uterus');
    expect(femaleOnly[0]?.availableInActiveSex).toBe(false);
  });
});
