import bonesData from '../data/bones.json';
import musclesData from '../data/muscles.json';
import organsData from '../data/organs.json';
import systemsData from '../data/anatomySystems.json';
import learningModulesData from '../data/learningModules.json';
import quizQuestionsData from '../data/quizQuestions.json';
import { mergeBounds } from './cameraUtils';
import type {
  AnatomicalStructure,
  AnatomySystemId,
  AnatomySystemInfo,
  FemaleManifest,
  LearningModule,
  MaleManifest,
  MaleManifestStructure,
  QuizQuestion,
  ResolvedStructureInfo,
  SexModel,
  StructureBounds,
} from '../types/anatomy';

export const BONES_LIST = bonesData as AnatomicalStructure[];
export const MUSCLES_LIST = musclesData as AnatomicalStructure[];
export const ORGANS_LIST = organsData as AnatomicalStructure[];
export const CURATED_STRUCTURES: AnatomicalStructure[] = [
  ...BONES_LIST,
  ...MUSCLES_LIST,
  ...ORGANS_LIST,
];

export const ANATOMY_SYSTEMS = systemsData as AnatomySystemInfo[];
export const LEARNING_MODULES = learningModulesData as LearningModule[];
export const QUIZ_QUESTIONS = quizQuestionsData as QuizQuestion[];

export const CURATED_BY_ID = new Map<string, AnatomicalStructure>(
  CURATED_STRUCTURES.map((s) => [s.id, s])
);

export const SYSTEM_BY_ID = new Map<AnatomySystemId, AnatomySystemInfo>(
  ANATOMY_SYSTEMS.map((s) => [s.id, s])
);

export interface MaleBoundsFile {
  idMode: 'global' | 'local';
  meshCount: number;
  bounds: Array<[number, number, number, number, number, number] | null>;
}

export type MappedSystem = Exclude<AnatomySystemId, 'overview'>;

export interface MaleMeshMeta {
  meshIndex: number;
  leafId: string;
  englishName: string;
  latinName?: string;
  rawSystem: string;
  system: MappedSystem;
  secondarySystem?: MappedSystem;
  curatedId?: string;
  hiddenByDefault: boolean;
  bounds?: StructureBounds;
}

export interface MaleIndex {
  manifest: MaleManifest;
  idMode: 'global' | 'local';
  byId: Map<string, MaleManifestStructure>;
  childrenByParent: Map<string, string[]>;
  meshMeta: MaleMeshMeta[];
  enNames: Record<string, string>;
  laNames: Record<string, string>;
  expandedMeshesCache: Map<string, number[]>;
  curatedToMeshes: Map<string, number[]>;
  searchEntries: Array<{
    id: string;
    label: string;
    latinName?: string;
    system: MappedSystem;
    parentCuratedId?: string;
  }>;
}

export function formatZAnatomyId(id: string): string {
  const bare = id.includes('.') ? id.slice(id.indexOf('.') + 1) : id;
  return bare
    .replace(/_l$/, ' (Left)')
    .replace(/_r$/, ' (Right)')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function isHiddenByDefaultId(
  id: string,
  system: string,
  lineage?: string[]
): boolean {
  if (system === 'insertions') return true;
  if (id.includes('_segment_of_liver_')) return true;
  if (id.includes('bursa')) return true;
  if (lineage && lineage.includes('muscular.fasciae')) return true;
  if (id === 'visceral.pleura' || (lineage && lineage.includes('visceral.pleura'))) return true;
  return false;
}

function getLineage(
  id: string,
  byId: Map<string, MaleManifestStructure>
): string[] {
  let cursor: string | null = id;
  const lineage: string[] = [];
  let guard = 0;
  while (cursor && guard < 24) {
    lineage.push(cursor);
    const node = byId.get(cursor);
    cursor = node?.parent ?? null;
    guard++;
  }
  return lineage;
}

function classifyZAnatomySystem(
  id: string,
  byId: Map<string, MaleManifestStructure>,
  lineage: string[]
): { system: MappedSystem; secondarySystem?: MappedSystem } {
  if (id === 'muscular.diaphragm') {
    return { system: 'muscular', secondarySystem: 'respiratory' };
  }

  const root = byId.get(id)?.system ?? '';
  if (root === 'regions') return { system: 'integumentary' };
  if (root === 'skeletal' || root === 'joints') return { system: 'skeletal' };
  if (root === 'muscular' || root === 'insertions') return { system: 'muscular' };
  if (root === 'cardiovascular') return { system: 'cardiovascular' };
  if (root === 'nervous') return { system: 'nervous' };
  if (root === 'lymphoid') return { system: 'lymphatic' };

  if (root === 'visceral') {
    if (
      lineage.some((x) =>
        [
          'visceral.respiratory_system',
          'visceral.pleura',
          'visceral.nose',
          'visceral.larynx',
          'visceral.lungs',
          'visceral.tracheobronchial_tree',
        ].includes(x)
      )
    ) {
      return { system: 'respiratory' };
    }
    if (lineage.includes('visceral.urinary_system')) {
      return { system: 'urinary' };
    }
    if (
      lineage.includes('visceral.genital_systems') ||
      lineage.includes('visceral.male_genital_system')
    ) {
      return { system: 'reproductive' };
    }
    if (lineage.includes('visceral.endocrine_glands')) {
      if (id.includes('hypophysis') || id.includes('pineal')) return { system: 'nervous' };
      if (id.includes('suprarenal')) return { system: 'urinary' };
      return { system: 'respiratory' };
    }
    return { system: 'digestive' };
  }

  return { system: 'skeletal' };
}

function tupleToBounds(t: [number, number, number, number, number, number]): StructureBounds {
  const min: [number, number, number] = [t[0], t[1], t[2]];
  const max: [number, number, number] = [t[3], t[4], t[5]];
  const cx = (min[0] + max[0]) / 2;
  const cy = (min[1] + max[1]) / 2;
  const cz = (min[2] + max[2]) / 2;
  const dx = max[0] - min[0];
  const dy = max[1] - min[1];
  const dz = max[2] - min[2];
  return {
    min,
    max,
    center: [cx, cy, cz],
    radius: Math.sqrt(dx * dx + dy * dy + dz * dz) / 2,
  };
}

/**
 * Expands any Z-Anatomy group or structure ID into concrete leaf mesh indices.
 * Note: When a structure has its own `meshes` array AND also overlapping child
 * decompositions (e.g., `visceral.liver`), we use its direct `meshes` without
 * pulling overlapping child segments unless the child segment itself is requested.
 */
export function expandZAnatomyMeshes(
  id: string,
  byId: Map<string, MaleManifestStructure>,
  childrenByParent: Map<string, string[]>,
  cache?: Map<string, number[]>
): number[] {
  if (cache?.has(id)) return cache.get(id)!;

  const node = byId.get(id);
  if (!node) return [];

  if (node.meshes && node.meshes.length > 0 && node.kind !== 'group') {
    const direct = [...node.meshes];
    cache?.set(id, direct);
    return direct;
  }

  const out: number[] = [];
  const seen = new Set<number>();
  const stack = [id];
  const visitedNodes = new Set<string>();

  while (stack.length > 0) {
    const currId = stack.pop()!;
    if (visitedNodes.has(currId)) continue;
    visitedNodes.add(currId);

    const curr = byId.get(currId);
    if (!curr) continue;

    // Skip overlapping decomposition segments when traversing a parent group unless explicitly requested
    if (currId !== id && isHiddenByDefaultId(currId, curr.system)) {
      continue;
    }

    if (curr.meshes && curr.meshes.length > 0) {
      for (const m of curr.meshes) {
        if (!seen.has(m)) {
          seen.add(m);
          out.push(m);
        }
      }
      // If it is a concrete structure with meshes, don't duplicate via overlapping children
      if (curr.kind === 'structure') continue;
    }

    const children = childrenByParent.get(currId);
    if (children) {
      for (const ch of children) {
        stack.push(ch);
      }
    }
  }

  cache?.set(id, out);
  return out;
}

export function buildMaleIndex(
  manifest: MaleManifest,
  boundsFile: MaleBoundsFile,
  enNames: Record<string, string> = {},
  laNames: Record<string, string> = {}
): MaleIndex {
  const byId = new Map<string, MaleManifestStructure>();
  const childrenByParent = new Map<string, string[]>();

  for (const st of manifest.structures) {
    byId.set(st.id, st);
    if (st.parent) {
      let list = childrenByParent.get(st.parent);
      if (!list) {
        list = [];
        childrenByParent.set(st.parent, list);
      }
      list.push(st.id);
    }
  }

  const expandedMeshesCache = new Map<string, number[]>();
  const meshMeta: MaleMeshMeta[] = new Array(manifest.meshCount);

  for (const st of manifest.structures) {
    if (!st.meshes || st.meshes.length === 0) continue;
    const lineage = getLineage(st.id, byId);
    const { system, secondarySystem } = classifyZAnatomySystem(st.id, byId, lineage);
    const englishName = enNames[st.id] || st.source?.object || formatZAnatomyId(st.id);
    const latinName = laNames[st.id];
    const hiddenByDefault = isHiddenByDefaultId(st.id, st.system, lineage);

    for (const mIdx of st.meshes) {
      if (mIdx < 0 || mIdx >= manifest.meshCount) continue;
      const rawB = boundsFile.bounds[mIdx];
      meshMeta[mIdx] = {
        meshIndex: mIdx,
        leafId: st.id,
        englishName,
        latinName,
        rawSystem: st.system,
        system,
        secondarySystem,
        hiddenByDefault,
        bounds: rawB ? tupleToBounds(rawB) : undefined,
      };
    }
  }

  // Fill any unmapped indices defensively
  for (let i = 0; i < manifest.meshCount; i++) {
    if (!meshMeta[i]) {
      const rawB = boundsFile.bounds[i];
      meshMeta[i] = {
        meshIndex: i,
        leafId: `mesh_${i}`,
        englishName: `Anatomical Structure #${i}`,
        rawSystem: 'skeletal',
        system: 'skeletal',
        hiddenByDefault: false,
        bounds: rawB ? tupleToBounds(rawB) : undefined,
      };
    }
  }

  // Map every curated Male structure to its mesh indices & back-link meshMeta.curatedId
  const curatedToMeshes = new Map<string, number[]>();
  for (const curated of CURATED_STRUCTURES) {
    if (!curated.maleStructureIds || curated.maleStructureIds.length === 0) continue;
    const meshSet = new Set<number>();
    for (const zId of curated.maleStructureIds) {
      const idxs = expandZAnatomyMeshes(zId, byId, childrenByParent, expandedMeshesCache);
      for (const m of idxs) {
        meshSet.add(m);
        if (meshMeta[m] && !meshMeta[m].curatedId) {
          meshMeta[m].curatedId = curated.id;
        }
      }
    }
    curatedToMeshes.set(curated.id, Array.from(meshSet));
  }

  const searchEntries: MaleIndex['searchEntries'] = [];
  for (const st of manifest.structures) {
    if (st.kind === 'system' || st.system === 'insertions') continue;
    const lineage = getLineage(st.id, byId);
    const { system } = classifyZAnatomySystem(st.id, byId, lineage);
    const label = enNames[st.id] || st.source?.object || formatZAnatomyId(st.id);
    const firstMesh = st.meshes?.[0];
    const parentCuratedId = firstMesh !== undefined ? meshMeta[firstMesh]?.curatedId : undefined;
    searchEntries.push({
      id: st.id,
      label,
      latinName: laNames[st.id],
      system,
      parentCuratedId,
    });
  }

  return {
    manifest,
    idMode: boundsFile.idMode,
    byId,
    childrenByParent,
    meshMeta,
    enNames,
    laNames,
    expandedMeshesCache,
    curatedToMeshes,
    searchEntries,
  };
}

/**
 * Computes translation offset placing the Female HuBMAP assembly grounded at y=0 and centered in X/Z.
 */
export function getFemaleNormalizationOffset(manifest: FemaleManifest | null): [number, number, number] {
  if (!manifest) return [0, 0, 0];
  const { min, max } = manifest.bounds;
  return [
    -(min[0] + max[0]) / 2,
    -min[1],
    -(min[2] + max[2]) / 2,
  ];
}

export function shiftBounds(bounds: StructureBounds, offset: [number, number, number]): StructureBounds {
  return {
    min: [bounds.min[0] + offset[0], bounds.min[1] + offset[1], bounds.min[2] + offset[2]],
    max: [bounds.max[0] + offset[0], bounds.max[1] + offset[1], bounds.max[2] + offset[2]],
    center: [
      bounds.center[0] + offset[0],
      bounds.center[1] + offset[1],
      bounds.center[2] + offset[2],
    ],
    radius: bounds.radius,
  };
}

export function getSelectedMeshSetForMale(
  selectedId: string | null,
  maleIndex: MaleIndex | null
): Set<number> {
  const out = new Set<number>();
  if (!selectedId || !maleIndex) return out;

  const curatedMeshes = maleIndex.curatedToMeshes.get(selectedId);
  if (curatedMeshes && curatedMeshes.length > 0) {
    for (const m of curatedMeshes) out.add(m);
    return out;
  }

  const rawMeshes = expandZAnatomyMeshes(
    selectedId,
    maleIndex.byId,
    maleIndex.childrenByParent,
    maleIndex.expandedMeshesCache
  );
  for (const m of rawMeshes) out.add(m);
  return out;
}

export function getStructureBounds(
  id: string | null,
  sex: SexModel,
  maleIndex: MaleIndex | null,
  femaleManifest: FemaleManifest | null
): StructureBounds | null {
  if (!id) return null;

  if (sex === 'male' && maleIndex) {
    const meshes = getSelectedMeshSetForMale(id, maleIndex);
    const list: Array<StructureBounds | undefined> = [];
    for (const m of meshes) {
      list.push(maleIndex.meshMeta[m]?.bounds);
    }
    return mergeBounds(list);
  }

  if (sex === 'female' && femaleManifest) {
    const offset = getFemaleNormalizationOffset(femaleManifest);
    const matching = femaleManifest.entries.filter(
      (e) => e.curatedId === id || e.id === id
    );
    if (matching.length === 0) return null;
    return mergeBounds(matching.map((e) => shiftBounds(e.bounds, offset)));
  }

  return null;
}

/**
 * Resolves any structure ID (curated ID, raw Z-Anatomy ID, or Female entry ID) into rich educational data.
 */
export function resolveStructureInfo(
  id: string | null,
  sex: SexModel,
  maleIndex: MaleIndex | null,
  femaleManifest: FemaleManifest | null
): ResolvedStructureInfo | null {
  if (!id) return null;

  const curated = CURATED_BY_ID.get(id);
  if (curated) {
    return {
      ...curated,
      isCurated: true,
    };
  }

  if (sex === 'male' && maleIndex) {
    const node = maleIndex.byId.get(id);
    const firstMesh = expandZAnatomyMeshes(
      id,
      maleIndex.byId,
      maleIndex.childrenByParent,
      maleIndex.expandedMeshesCache
    )[0];
    const meta = firstMesh !== undefined ? maleIndex.meshMeta[firstMesh] : undefined;
    const parentCurated = meta?.curatedId ? CURATED_BY_ID.get(meta.curatedId) : undefined;
    const system = meta?.system ?? 'skeletal';
    const sysInfo = SYSTEM_BY_ID.get(system);
    const title =
      maleIndex.enNames[id] ||
      node?.source?.object ||
      meta?.englishName ||
      formatZAnatomyId(id);

    return {
      id,
      anatomicalName: title,
      commonName: title,
      latinName: maleIndex.laNames[id] || meta?.latinName,
      system,
      category:
        system === 'skeletal'
          ? 'bone'
          : system === 'muscular'
          ? 'muscle'
          : system === 'cardiovascular'
          ? 'vessel'
          : system === 'nervous'
          ? 'nerve'
          : system === 'lymphatic'
          ? 'lymphoid'
          : system === 'integumentary'
          ? 'surface'
          : 'organ',
      location:
        parentCurated?.location ??
        `Segmented component within the ${sysInfo?.name ?? 'Human Anatomy Atlas'} (Adult Male Z-Anatomy 1.2.0 model).`,
      primaryFunction:
        parentCurated?.primaryFunction ??
        sysInfo?.beginnerOverview ??
        'Component structure contributing to regional anatomical integrity and function.',
      structureDescription:
        parentCurated?.structureDescription ??
        `${title} is a high-resolution segmented sub-structure mapped directly in the Z-Anatomy Terminologia Anatomica hierarchy.`,
      beginnerSummary:
        parentCurated?.beginnerSummary ??
        `${title} is part of the ${sysInfo?.shortName ?? system} system. Use Isolate or Search to inspect surrounding structures.`,
      medicalRelevance:
        parentCurated?.medicalRelevance ??
        'Sub-structure pathologies affect local biomechanical leverage, neurovascular passage, or visceral continuity.',
      relatedStructures: parentCurated
        ? [parentCurated.id, ...parentCurated.relatedStructures.slice(0, 4)]
        : sysInfo?.keyStructures ?? [],
      interestingFacts: parentCurated?.interestingFacts ?? [
        'Every highlighted sub-mesh in the Male Atlas carries authentic Terminologia Anatomica (TA2) naming.',
      ],
      isCurated: false,
      parentCuratedId: parentCurated?.id,
      parentCuratedName: parentCurated?.anatomicalName,
      sourceCredit: 'Z-Anatomy 1.2.0 / TA2',
      availability: 'male-only',
      rawZAnatomyId: id,
      rawZAnatomySystem: node?.system,
    };
  }

  if (femaleManifest) {
    const entry = femaleManifest.entries.find((e) => e.id === id || e.curatedId === id);
    if (entry) {
      const parentCurated = CURATED_BY_ID.get(entry.curatedId);
      if (parentCurated) {
        return { ...parentCurated, isCurated: true };
      }
      const sysInfo = SYSTEM_BY_ID.get(entry.system);
      return {
        id: entry.id,
        anatomicalName: entry.name,
        commonName: entry.name,
        latinName: entry.latinName,
        system: entry.system,
        category: 'organ',
        location: sysInfo?.name ?? 'Adult Female Anatomical Model',
        primaryFunction: sysInfo?.beginnerOverview ?? 'Component of the HuBMAP Female Reference Atlas.',
        structureDescription: sysInfo?.description ?? entry.name,
        beginnerSummary: sysInfo?.beginnerOverview ?? entry.name,
        medicalRelevance: 'Included in the NIH HuBMAP Human Reference Atlas Female 3D Reference Object Library.',
        relatedStructures: sysInfo?.keyStructures ?? [],
        interestingFacts: ['Sourced from HuBMAP Human Reference Atlas (CC BY 4.0).'],
        isCurated: false,
        availability: 'female-only',
        sourceCredit: 'HuBMAP HRA VH_Female',
      };
    }
  }

  return null;
}

export function isAvailableInSex(id: string, sex: SexModel): boolean {
  const curated = CURATED_BY_ID.get(id);
  if (!curated) return sex === 'male';
  if (curated.availability === 'both') return true;
  return sex === 'male' ? curated.availability === 'male-only' : curated.availability === 'female-only';
}

export interface SearchResultItem {
  id: string;
  label: string;
  commonName?: string;
  latinName?: string;
  system: MappedSystem;
  isCurated: boolean;
  availableInActiveSex: boolean;
  availability: 'both' | 'male-only' | 'female-only';
}

export function searchStructures(
  query: string,
  sex: SexModel,
  maleIndex: MaleIndex | null,
  limit = 22
): SearchResultItem[] {
  const q = query.trim().toLowerCase();

  if (!q) {
    const sorted = [...CURATED_STRUCTURES].sort((a, b) => {
      const avA = isAvailableInSex(a.id, sex) ? 0 : 1;
      const avB = isAvailableInSex(b.id, sex) ? 0 : 1;
      return avA - avB;
    });
    return sorted.slice(0, limit).map((s) => ({
      id: s.id,
      label: s.anatomicalName,
      commonName: s.commonName,
      latinName: s.latinName,
      system: s.system,
      isCurated: true,
      availableInActiveSex: isAvailableInSex(s.id, sex),
      availability: s.availability,
    }));
  }

  const scored: Array<{ score: number; item: SearchResultItem }> = [];
  const seen = new Set<string>();

  for (const s of CURATED_STRUCTURES) {
    const anat = s.anatomicalName.toLowerCase();
    const comm = s.commonName.toLowerCase();
    const lat = (s.latinName ?? '').toLowerCase();
    const sys = s.system.toLowerCase();

    let score = 0;
    if (comm === q || anat === q) score = 120;
    else if (comm.startsWith(q) || anat.startsWith(q)) score = 100;
    else if (lat.startsWith(q)) score = 88;
    else if (comm.includes(q) || anat.includes(q)) score = 75;
    else if (lat.includes(q) || sys.includes(q)) score = 55;
    else if (s.location.toLowerCase().includes(q) || s.primaryFunction.toLowerCase().includes(q)) score = 35;

    if (score > 0) {
      if (isAvailableInSex(s.id, sex)) score += 6;
      seen.add(s.id);
      scored.push({
        score,
        item: {
          id: s.id,
          label: s.anatomicalName,
          commonName: s.commonName,
          latinName: s.latinName,
          system: s.system,
          isCurated: true,
          availableInActiveSex: isAvailableInSex(s.id, sex),
          availability: s.availability,
        },
      });
    }
  }

  // Also search all 3,898+ Z-Anatomy entries in Male index
  if (maleIndex && sex === 'male') {
    for (const entry of maleIndex.searchEntries) {
      const labelLow = entry.label.toLowerCase();
      const latLow = (entry.latinName ?? '').toLowerCase();
      let score = 0;
      if (labelLow === q) score = 68;
      else if (labelLow.startsWith(q)) score = 52;
      else if (latLow.startsWith(q)) score = 44;
      else if (labelLow.includes(q) || latLow.includes(q)) score = 32;

      if (score > 0 && !seen.has(entry.id)) {
        seen.add(entry.id);
        scored.push({
          score,
          item: {
            id: entry.id,
            label: entry.label,
            latinName: entry.latinName,
            system: entry.system,
            isCurated: false,
            availableInActiveSex: true,
            availability: 'male-only',
          },
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.label.length - b.item.label.length);
  return scored.slice(0, limit).map((s) => s.item);
}
