import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useCameraFocus } from '../hooks/useCameraFocus';
import type { FemaleManifest } from '../types/anatomy';
import type { MaleIndex } from '../utils/anatomyMapping';

interface CameraControllerProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
}

export function CameraController({
  controlsRef,
  maleIndex,
  femaleManifest,
}: CameraControllerProps) {
  useCameraFocus({ controlsRef, maleIndex, femaleManifest });
  return null;
}
