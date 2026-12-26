import { useMemo } from 'react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  isAvailableInSex,
  resolveStructureInfo,
  type MaleIndex,
} from '../utils/anatomyMapping';
import type { FemaleManifest, ResolvedStructureInfo } from '../types/anatomy';

/**
 * Resolves currently selected structure data, active-sex availability, and convenience handlers.
 */
export function useAnatomySelection(
  maleIndex: MaleIndex | null,
  femaleManifest: FemaleManifest | null
) {
  const sex = useAnatomyStore((s) => s.sex);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const isolatedId = useAnatomyStore((s) => s.isolatedId);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);
  const toggleIsolate = useAnatomyStore((s) => s.toggleIsolate);
  const setSex = useAnatomyStore((s) => s.setSex);
  const addToCompare = useAnatomyStore((s) => s.addToCompare);

  const resolvedInfo: ResolvedStructureInfo | null = useMemo(
    () => resolveStructureInfo(selectedId, sex, maleIndex, femaleManifest),
    [selectedId, sex, maleIndex, femaleManifest]
  );

  const isSelectedAvailableInActiveSex = useMemo(() => {
    if (!selectedId) return true;
    return isAvailableInSex(selectedId, sex);
  }, [selectedId, sex]);

  return {
    sex,
    selectedId,
    isolatedId,
    resolvedInfo,
    isSelectedAvailableInActiveSex,
    selectStructure,
    toggleIsolate,
    switchSexAndSelect: (targetSex: 'male' | 'female', id: string) => {
      setSex(targetSex);
      // After switching sex, immediately queue selection & camera focus
      requestAnimationFrame(() => {
        useAnatomyStore.getState().selectStructure(id, { focus: true });
      });
    },
    addToCompare,
  };
}
