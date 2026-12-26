import { useEffect, useState } from 'react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  buildMaleIndex,
  type MaleBoundsFile,
  type MaleIndex,
} from '../utils/anatomyMapping';
import type { FemaleManifest, MaleManifest } from '../types/anatomy';
import { MaleAtlasModel } from './MaleAtlasModel';
import { FemaleAtlasModel } from './FemaleAtlasModel';

export interface AtlasDatasets {
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
  error: string | null;
}

let cachedPromise: Promise<{ maleIndex: MaleIndex; femaleManifest: FemaleManifest }> | null = null;
let cachedDatasets: { maleIndex: MaleIndex; femaleManifest: FemaleManifest } | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

export function loadAtlasDatasetsOnce() {
  if (cachedDatasets) return Promise.resolve(cachedDatasets);
  if (!cachedPromise) {
    cachedPromise = Promise.all([
      fetchJson<MaleManifest>('/models/male/manifest.json'),
      fetchJson<MaleBoundsFile>('/models/male/structure-bounds.json'),
      fetchJson<Record<string, string>>('/models/male/names-en.slim.json'),
      fetchJson<Record<string, string>>('/models/male/names-la.slim.json'),
      fetchJson<FemaleManifest>('/models/female/manifest.json'),
    ]).then(([maleManifest, maleBounds, enNames, laNames, femaleManifest]) => {
      const maleIndex = buildMaleIndex(maleManifest, maleBounds, enNames, laNames);
      cachedDatasets = { maleIndex, femaleManifest };
      return cachedDatasets;
    });
  }
  return cachedPromise;
}

export function useAtlasDatasets(): AtlasDatasets {
  const [state, setState] = useState<AtlasDatasets>(() => ({
    maleIndex: cachedDatasets?.maleIndex ?? null,
    femaleManifest: cachedDatasets?.femaleManifest ?? null,
    error: null,
  }));

  useEffect(() => {
    if (cachedDatasets) return;
    let alive = true;
    loadAtlasDatasetsOnce()
      .then((res) => {
        if (!alive) return;
        setState({ maleIndex: res.maleIndex, femaleManifest: res.femaleManifest, error: null });
      })
      .catch((err) => {
        if (!alive) return;
        setState((prev) => ({
          ...prev,
          error: err instanceof Error ? err.message : 'Unable to load 3D anatomical manifests.',
        }));
      });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

interface AnatomyModelProps {
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
}

export function AnatomyModel({ maleIndex, femaleManifest }: AnatomyModelProps) {
  const sex = useAnatomyStore((s) => s.sex);

  if (sex === 'male' && maleIndex) {
    return <MaleAtlasModel maleIndex={maleIndex} />;
  }

  if (sex === 'female' && femaleManifest) {
    return <FemaleAtlasModel femaleManifest={femaleManifest} />;
  }

  return null;
}
