export type SexModel = 'male' | 'female';

export type AppMode = 'explorer' | 'learning' | 'quiz';

export type AnatomySystemId =
  | 'overview'
  | 'skeletal'
  | 'muscular'
  | 'nervous'
  | 'cardiovascular'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'reproductive'
  | 'lymphatic'
  | 'integumentary';

export type VisualLayerId =
  | 'skin'
  | 'muscles'
  | 'skeleton'
  | 'organs'
  | 'vascular'
  | 'nervous';

export type CameraPreset = 'front' | 'back' | 'left' | 'right' | 'reset';

export type DetailDepth = 'beginner' | 'clinical';

export type StructureCategory =
  | 'organ'
  | 'bone'
  | 'muscle'
  | 'vessel'
  | 'nerve'
  | 'joint'
  | 'lymphoid'
  | 'surface';

export interface AnatomicalStructure {
  id: string;
  anatomicalName: string;
  commonName: string;
  latinName?: string;
  system: Exclude<AnatomySystemId, 'overview'>;
  secondarySystems?: Exclude<AnatomySystemId, 'overview'>[];
  category: StructureCategory;
  location: string;
  primaryFunction: string;
  structureDescription: string;
  beginnerSummary: string;
  medicalRelevance: string;
  relatedStructures: string[];
  interestingFacts: string[];
  /** Z-Anatomy 1.2.0 structure IDs (may be group IDs or leaf structure IDs) */
  maleStructureIds?: string[];
  /** HuBMAP VH_Female file IDs or mesh prefixes */
  femaleFileIds?: string[];
  /** Availability across Male and Female 3D datasets */
  availability: 'both' | 'male-only' | 'female-only';
  unavailableNote?: string;
  sourceCredit?: string;
}

export interface AnatomySystemInfo {
  id: AnatomySystemId;
  name: string;
  shortName: string;
  description: string;
  beginnerOverview: string;
  accentColor: string;
  keyStructures: string[];
  unavailableInMale?: string[];
  unavailableInFemale?: string[];
}

export interface StructureBounds {
  min: [number, number, number];
  max: [number, number, number];
  center: [number, number, number];
  radius: number;
}

export interface ResolvedStructureInfo {
  id: string;
  anatomicalName: string;
  commonName: string;
  latinName?: string;
  system: Exclude<AnatomySystemId, 'overview'>;
  secondarySystems?: Exclude<AnatomySystemId, 'overview'>[];
  category: StructureCategory;
  location: string;
  primaryFunction: string;
  structureDescription: string;
  beginnerSummary: string;
  medicalRelevance: string;
  relatedStructures: string[];
  interestingFacts: string[];
  isCurated: boolean;
  parentCuratedId?: string;
  parentCuratedName?: string;
  sourceCredit?: string;
  availability: 'both' | 'male-only' | 'female-only';
  unavailableNote?: string;
  rawZAnatomyId?: string;
  rawZAnatomySystem?: string;
}

export interface LearningStep {
  id: string;
  structureId: string;
  title: string;
  learningObjective: string;
  beginnerNote: string;
  clinicalNote: string;
  keyTakeaway: string;
}

export interface LearningModule {
  id: string;
  systemId: Exclude<AnatomySystemId, 'overview'>;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  steps: LearningStep[];
}

export interface QuizQuestion {
  id: string;
  kind: 'identification-3d' | 'function' | 'system' | 'clinical';
  system: Exclude<AnatomySystemId, 'overview'>;
  difficulty: 'foundation' | 'intermediate' | 'clinical';
  prompt: string;
  targetStructureId?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MaleManifestChunk {
  id: string;
  system: string;
  meshStart: number;
  meshCount: number;
  priority: number;
  files: {
    economy: {
      path: string;
      bytes: number;
      sha256: string;
      triangles: number;
      vertices: number;
    };
  };
}

export interface MaleManifestStructure {
  id: string;
  parent: string | null;
  system: string;
  kind: 'system' | 'group' | 'structure';
  side?: 'left' | 'right';
  meshes?: number[];
  asset?: string;
  source?: { object?: string };
}

export interface MaleManifestMaterial {
  key: string;
  kind: string;
  color: string;
}

export interface MaleManifest {
  model: string;
  version: string;
  meshCount: number;
  bounds: { min: [number, number, number]; max: [number, number, number] };
  systems: Array<{ id: string; order: number; color: string; loadPriority: number; hiddenByDefault?: boolean }>;
  structures: MaleManifestStructure[];
  chunks: MaleManifestChunk[];
  materials: MaleManifestMaterial[];
}

export interface FemaleManifestEntry {
  id: string;
  name: string;
  latinName?: string;
  file: string;
  system: Exclude<AnatomySystemId, 'overview'>;
  secondarySystems?: Exclude<AnatomySystemId, 'overview'>[];
  curatedId: string;
  color: string;
  isSkin?: boolean;
  bounds: StructureBounds;
}

export interface FemaleManifest {
  model: 'adult-female';
  source: string;
  license: string;
  bounds: { min: [number, number, number]; max: [number, number, number] };
  entries: FemaleManifestEntry[];
}
