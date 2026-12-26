import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  computeFocusCameraPose,
  getPresetCameraPose,
  mergeBounds,
} from '../src/utils/cameraUtils';

describe('3D Camera Framing Utilities', () => {
  it('computes distinct directional views for front, back, left, and right presets', () => {
    const front = getPresetCameraPose('front');
    const back = getPresetCameraPose('back');
    const left = getPresetCameraPose('left');
    const right = getPresetCameraPose('right');

    expect(front.position[2]).toBeGreaterThan(1.5);
    expect(back.position[2]).toBeLessThan(-1.5);
    expect(left.position[0]).toBeGreaterThan(1.5);
    expect(right.position[0]).toBeLessThan(-1.5);
    expect(front.target).toEqual(back.target);
  });

  it('computes bounded focus pose targeting structure center', () => {
    const pose = computeFocusCameraPose(
      {
        min: [-0.05, 1.2, 0.02],
        max: [0.06, 1.32, 0.12],
        center: [0.005, 1.26, 0.07],
        radius: 0.085,
      },
      new THREE.Vector3(0, 0.94, 2.55),
      new THREE.Vector3(0, 0.9, 0)
    );

    expect(pose.target).toEqual([0.005, 1.26, 0.07]);
    const dist = new THREE.Vector3(...pose.position).distanceTo(new THREE.Vector3(...pose.target));
    expect(dist).toBeGreaterThanOrEqual(0.16);
    expect(dist).toBeLessThanOrEqual(2.8);
  });

  it('merges bilateral StructureBounds accurately', () => {
    const merged = mergeBounds([
      { min: [-0.15, 1.0, -0.05], max: [-0.08, 1.12, 0.02], center: [-0.115, 1.06, -0.015], radius: 0.07 },
      { min: [0.08, 0.98, -0.05], max: [0.15, 1.1, 0.02], center: [0.115, 1.04, -0.015], radius: 0.07 },
    ]);

    expect(merged).not.toBeNull();
    expect(merged!.min).toEqual([-0.15, 0.98, -0.05]);
    expect(merged!.max).toEqual([0.15, 1.12, 0.02]);
    expect(merged!.center[0]).toBeCloseTo(0, 5);
  });
});
