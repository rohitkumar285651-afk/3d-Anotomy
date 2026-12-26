import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  computeFocusCameraPose,
  FULL_BODY_CENTER,
  FULL_BODY_HEIGHT,
  getPresetCameraPose,
} from '../utils/cameraUtils';
import { getStructureBounds, type MaleIndex } from '../utils/anatomyMapping';
import type { FemaleManifest } from '../types/anatomy';

interface UseCameraFocusOptions {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
}

/**
 * Smoothly animates camera position & OrbitControls target to either:
 * 1) A preset anatomical viewpoint (front/back/left/right/reset)
 * 2) Exact 3D bounding-box center & radius of a selected structure
 * Automatically yields control back to the user on manual drag or zoom.
 */
export function useCameraFocus({
  controlsRef,
  maleIndex,
  femaleManifest,
}: UseCameraFocusOptions) {
  const { camera } = useThree();
  const sex = useAnatomyStore((s) => s.sex);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const cameraPreset = useAnatomyStore((s) => s.cameraPreset);
  const cameraTrigger = useAnatomyStore((s) => s.cameraTrigger);
  const focusTrigger = useAnatomyStore((s) => s.focusTrigger);

  const animatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(0, 0.94, 2.55));
  const desiredTargetRef = useRef(new THREE.Vector3(...FULL_BODY_CENTER));
  const lastPresetTriggerRef = useRef(-1);
  const lastFocusTriggerRef = useRef(0);

  // Interrupt camera glide immediately when the user starts orbiting/panning/zooming
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      animatingRef.current = false;
    };
    controls.addEventListener('start', onStart);
    return () => controls.removeEventListener('start', onStart);
  }, [controlsRef]);

  // Preset camera transitions (front / back / left / right / reset)
  useEffect(() => {
    if (cameraTrigger === lastPresetTriggerRef.current) return;
    lastPresetTriggerRef.current = cameraTrigger;

    const modelCenter: [number, number, number] = [0, 0.88, 0];
    const modelHeight =
      sex === 'female' && femaleManifest
        ? femaleManifest.bounds.max[1] - femaleManifest.bounds.min[1]
        : FULL_BODY_HEIGHT;

    const pose = getPresetCameraPose(cameraPreset, modelCenter, modelHeight, 42);
    desiredPosRef.current.set(...pose.position);
    desiredTargetRef.current.set(...pose.target);

    if (cameraTrigger === 0) {
      // Snap cleanly on very first load
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      animatingRef.current = false;
    } else {
      animatingRef.current = true;
    }
  }, [cameraTrigger, cameraPreset, sex, femaleManifest, camera, controlsRef]);

  // Focus onto selected 3D structure bounding box
  useEffect(() => {
    if (!selectedId || focusTrigger === lastFocusTriggerRef.current) return;
    const bounds = getStructureBounds(selectedId, sex, maleIndex, femaleManifest);
    if (!bounds) return;

    lastFocusTriggerRef.current = focusTrigger;
    const controls = controlsRef.current;
    const currTarget = controls ? controls.target : desiredTargetRef.current;
    const pose = computeFocusCameraPose(bounds, camera.position, currTarget, 42);
    desiredPosRef.current.set(...pose.position);
    desiredTargetRef.current.set(...pose.target);
    animatingRef.current = true;
  }, [selectedId, focusTrigger, sex, maleIndex, femaleManifest, camera, controlsRef]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!animatingRef.current || !controls) return;

    const alpha = 1 - Math.exp(-7.5 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPosRef.current, alpha);
    controls.target.lerp(desiredTargetRef.current, alpha);
    controls.update();

    if (
      camera.position.distanceToSquared(desiredPosRef.current) < 1e-5 &&
      controls.target.distanceToSquared(desiredTargetRef.current) < 1e-5
    ) {
      camera.position.copy(desiredPosRef.current);
      controls.target.copy(desiredTargetRef.current);
      controls.update();
      animatingRef.current = false;
    }
  });
}
