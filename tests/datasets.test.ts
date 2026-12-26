import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANATOMY_SYSTEMS,
  BONES_LIST,
  CURATED_BY_ID,
  CURATED_STRUCTURES,
  LEARNING_MODULES,
  MUSCLES_LIST,
  ORGANS_LIST,
  QUIZ_QUESTIONS,
} from '../src/utils/anatomyMapping';
import type { FemaleManifest, MaleManifest } from '../src/types/anatomy';

const maleManifest: MaleManifest = JSON.parse(
  fs.readFileSync(path.resolve('public/models/male/manifest.json'), 'utf-8')
);
const femaleManifest: FemaleManifest = JSON.parse(
  fs.readFileSync(path.resolve('public/models/female/manifest.json'), 'utf-8')
);

describe('Curated Anatomical Datasets Integrity', () => {
  it('contains rich non-empty datasets with unique IDs across bones, muscles, and organs', () => {
    expect(BONES_LIST.length).toBeGreaterThanOrEqual(16);
    expect(MUSCLES_LIST.length).toBeGreaterThanOrEqual(13);
    expect(ORGANS_LIST.length).toBeGreaterThanOrEqual(40);
    expect(ANATOMY_SYSTEMS.length).toBe(11);

    const seen = new Set<string>();
    for (const s of CURATED_STRUCTURES) {
      expect(seen.has(s.id), `Duplicate ID: ${s.id}`).toBe(false);
      seen.add(s.id);
      expect(s.anatomicalName.length).toBeGreaterThan(2);
      expect(s.commonName.length).toBeGreaterThan(1);
      expect(s.location.length).toBeGreaterThan(10);
      expect(s.primaryFunction.length).toBeGreaterThan(10);
      expect(s.structureDescription.length).toBeGreaterThan(10);
      expect(s.medicalRelevance.length).toBeGreaterThan(10);
      expect(s.interestingFacts.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('resolves all relatedStructures cross-links and system keyStructures', () => {
    for (const s of CURATED_STRUCTURES) {
      for (const rel of s.relatedStructures) {
        expect(CURATED_BY_ID.has(rel), `Broken relatedStructure '${rel}' in '${s.id}'`).toBe(true);
      }
    }
    for (const sys of ANATOMY_SYSTEMS) {
      for (const keyId of sys.keyStructures) {
        expect(CURATED_BY_ID.has(keyId), `Broken keyStructure '${keyId}' in '${sys.id}'`).toBe(true);
      }
    }
  });

  it('maps every maleStructureId to an actual structure ID in male manifest.json', () => {
    const validMaleIds = new Set(maleManifest.structures.map((s) => s.id));
    for (const s of CURATED_STRUCTURES) {
      if (s.maleStructureIds) {
        for (const zId of s.maleStructureIds) {
          expect(validMaleIds.has(zId), `Missing male ID '${zId}' in '${s.id}'`).toBe(true);
        }
      }
    }
  });

  it('maps every femaleFileId to an actual entry in female manifest.json', () => {
    const validFemaleIds = new Set(femaleManifest.entries.map((e) => e.id));
    for (const s of CURATED_STRUCTURES) {
      if (s.femaleFileIds) {
        for (const fId of s.femaleFileIds) {
          expect(validFemaleIds.has(fId), `Missing female ID '${fId}' in '${s.id}'`).toBe(true);
        }
      }
    }
  });

  it('validates all Learning Modules and >= 24 Quiz Questions', () => {
    expect(LEARNING_MODULES.length).toBeGreaterThanOrEqual(6);
    for (const mod of LEARNING_MODULES) {
      expect(mod.steps.length).toBeGreaterThanOrEqual(4);
      for (const step of mod.steps) {
        expect(CURATED_BY_ID.has(step.structureId), `Unknown step structure '${step.structureId}'`).toBe(true);
      }
    }

    expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(24);
    for (const q of QUIZ_QUESTIONS) {
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.targetStructureId, `Missing targetStructureId on quiz question ${q.id}`).toBeTruthy();
      expect(
        CURATED_BY_ID.has(q.targetStructureId!),
        `Unknown quiz target '${q.targetStructureId}' in ${q.id}`
      ).toBe(true);
    }
  });
});
