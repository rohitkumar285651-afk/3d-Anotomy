import * as THREE from 'three';
import type { CameraPreset, StructureBounds } from '../types/anatomy';

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export const FULL_BODY_CENTER: [number, number, number] = [0, 0.9, 0];
export const FULL_BODY_HEIGHT = 1.75;

/**
 * Computes an ideal camera position and target for a standard anatomical preset
 * (front, back, left, right, reset) relative to the model bounds.
 */
export function getPresetCameraPose(
  preset: CameraPreset,
  modelCenter: [number, number, number] = FULL_BODY_CENTER,
  modelHeight = FULL_BODY_HEIGHT,
  fovDeg = 42
): CameraPose {
  const halfHeight = Math.max(modelHeight * 0.56, 0.45);
  const fovRad = THREE.MathUtils.degToRad(fovDeg);
  const dist = (halfHeight / Math.tan(fovRad / 2)) * 1.15;

  const [cx, cy, cz] = modelCenter;

  switch (preset) {
    case 'front':
    case 'reset':
      return {
        position: [cx, cy + 0.04, cz + dist],
        target: [cx, cy, cz],
      };
    case 'back':
      return {
        position: [cx, cy + 0.04, cz - dist],
        target: [cx, cy, cz],
      };
    case 'left':
      // Patient's anatomical left is +X in Z-Anatomy and HRA Y-up/+Z-front coordinates
      return {
        position: [cx + dist, cy + 0.04, cz],
        target: [cx, cy, cz],
      };
    case 'right':
      // Patient's anatomical right is -X
      return {
        position: [cx - dist, cy + 0.04, cz],
        target: [cx, cy, cz],
      };
  }
}

/**
 * Computes a smooth, unobstructed camera position & OrbitControls target to frame
 * a selected anatomical structure based on its exact 3D bounding box.
 */
export function computeFocusCameraPose(
  bounds: StructureBounds,
  currentCameraPos: THREE.Vector3,
  currentTarget: THREE.Vector3,
  fovDeg = 42
): CameraPose {
  const center = new THREE.Vector3(...bounds.center);
  const radius = Math.max(bounds.radius, 0.025);
  const fovRad = THREE.MathUtils.degToRad(fovDeg);

  // Fit sphere comfortably inside viewport with contextual neighbors visible
  const idealDistance = THREE.MathUtils.clamp(
    (radius / Math.sin(fovRad / 2)) * 1.85,
    0.24,
    2.9
  );

  // Preserve viewing angle direction where sensible, biased slightly toward +Z front if collinear
  const dir = currentCameraPos.clone().sub(currentTarget);
  if (dir.lengthSq() < 1e-5) {
    dir.set(0.25, 0.15, 1).normalize();
  } else {
    dir.normalize();
  }

  // Slight elevation keeps overhead cranial/pelvic perspectives natural
  if (Math.abs(dir.y) > 0.92) {
    dir.set(0.2, 0.25, 0.94).normalize();
  }

  const nextPos = center.clone().addScaledVector(dir, idealDistance);
  return {
    position: [nextPos.x, nextPos.y, nextPos.z],
    target: [center.x, center.y, center.z],
  };
}

/**
 * Merges multiple StructureBounds into a single combined bounding box and sphere.
 */
export function mergeBounds(list: Array<StructureBounds | undefined | null>): StructureBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let found = false;

  for (const b of list) {
    if (!b) continue;
    found = true;
    if (b.min[0] < minX) minX = b.min[0];
    if (b.min[1] < minY) minY = b.min[1];
    if (b.min[2] < minZ) minZ = b.min[2];
    if (b.max[0] > maxX) maxX = b.max[0];
    if (b.max[1] > maxY) maxY = b.max[1];
    if (b.max[2] > maxZ) maxZ = b.max[2];
  }

  if (!found) return null;

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const dx = maxX - minX;
  const dy = maxY - minY;
  const dz = maxZ - minZ;
  const radius = Math.sqrt(dx * dx + dy * dy + dz * dz) / 2;

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    center: [cx, cy, cz],
    radius,
  };
}
