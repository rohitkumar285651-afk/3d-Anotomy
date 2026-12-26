import * as THREE from 'three';
import type { MaleManifestMaterial } from '../types/anatomy';
import type { MaleIndex } from '../utils/anatomyMapping';

export const MAT_TEX_WIDTH = 256;
export const MESH_TEX_WIDTH = 4096;
export const MAX_EXPLODE_DIST = 0.68;

export interface MaleGpuBuffers {
  matTexture: THREE.DataTexture;
  flagData: Uint8Array;
  flagTexture: THREE.DataTexture;
  explodeData: Uint8Array;
  explodeTexture: THREE.DataTexture;
  uniforms: {
    uMatColors: { value: THREE.DataTexture };
    uMeshFlags: { value: THREE.DataTexture };
    uMeshExplode: { value: THREE.DataTexture };
    uExplodedAmount: { value: number };
    uPulse: { value: number };
    uHasSelection: { value: number };
    uSkinOpacity: { value: number };
  };
}

/**
 * Allocates WebGL-safe RGBA/UnsignedByte GPU DataTextures shared across all Male atlas chunks.
 */
export function createMaleGpuBuffers(materials: MaleManifestMaterial[]): MaleGpuBuffers {
  const matData = new Uint8Array(MAT_TEX_WIDTH * 4);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < MAT_TEX_WIDTH; i++) {
    const hex = materials[i]?.color ?? '#d8cfc0';
    tmpColor.set(hex);
    // Keep linear RGB quantized into RGBA texture (decode directly in shader without double-gamma)
    matData[i * 4 + 0] = Math.round(tmpColor.r * 255);
    matData[i * 4 + 1] = Math.round(tmpColor.g * 255);
    matData[i * 4 + 2] = Math.round(tmpColor.b * 255);
    matData[i * 4 + 3] = 255;
  }

  const matTexture = new THREE.DataTexture(matData, MAT_TEX_WIDTH, 1, THREE.RGBAFormat);
  matTexture.minFilter = THREE.NearestFilter;
  matTexture.magFilter = THREE.NearestFilter;
  matTexture.generateMipmaps = false;
  matTexture.needsUpdate = true;

  const flagData = new Uint8Array(MESH_TEX_WIDTH * 4);
  for (let i = 0; i < MESH_TEX_WIDTH; i++) {
    flagData[i * 4 + 0] = 255; // visible
    flagData[i * 4 + 1] = 0;   // normal state
    flagData[i * 4 + 2] = 255;
    flagData[i * 4 + 3] = 255;
  }

  const flagTexture = new THREE.DataTexture(flagData, MESH_TEX_WIDTH, 1, THREE.RGBAFormat);
  flagTexture.minFilter = THREE.NearestFilter;
  flagTexture.magFilter = THREE.NearestFilter;
  flagTexture.generateMipmaps = false;
  flagTexture.needsUpdate = true;

  const explodeData = new Uint8Array(MESH_TEX_WIDTH * 4);
  for (let i = 0; i < MESH_TEX_WIDTH; i++) {
    explodeData[i * 4 + 0] = 128;
    explodeData[i * 4 + 1] = 128;
    explodeData[i * 4 + 2] = 128;
    explodeData[i * 4 + 3] = 0;
  }

  const explodeTexture = new THREE.DataTexture(explodeData, MESH_TEX_WIDTH, 1, THREE.RGBAFormat);
  explodeTexture.minFilter = THREE.NearestFilter;
  explodeTexture.magFilter = THREE.NearestFilter;
  explodeTexture.generateMipmaps = false;
  explodeTexture.needsUpdate = true;

  return {
    matTexture,
    flagData,
    flagTexture,
    explodeData,
    explodeTexture,
    uniforms: {
      uMatColors: { value: matTexture },
      uMeshFlags: { value: flagTexture },
      uMeshExplode: { value: explodeTexture },
      uExplodedAmount: { value: 0 },
      uPulse: { value: 0.5 },
      uHasSelection: { value: 0 },
      uSkinOpacity: { value: 0.14 },
    },
  };
}

/**
 * Encodes per-mesh outward radial explosion vectors around the torso core [0, 0.92, 0.02].
 */
export function populateExplodeVectors(maleIndex: MaleIndex, explodeData: Uint8Array) {
  const origin = new THREE.Vector3(0, 0.92, 0.02);
  const v = new THREE.Vector3();

  for (let i = 0; i < maleIndex.meshMeta.length && i < MESH_TEX_WIDTH; i++) {
    const meta = maleIndex.meshMeta[i];
    if (!meta?.bounds) continue;

    v.set(...meta.bounds.center).sub(origin);
    const len = v.length();

    // Boost slight separation even for midline organs (spine, heart, trachea, brain stem)
    if (len < 0.03) {
      v.set(0, 0.4, 0.9).normalize();
    } else {
      v.divideScalar(len);
    }

    // Subtle system-specific layer separation multiplier so superficial shells expand farther
    const systemLayerBoost =
      meta.system === 'integumentary'
        ? 1.0
        : meta.system === 'muscular'
        ? 0.78
        : meta.system === 'skeletal'
        ? 0.55
        : 0.36;

    const normDist = THREE.MathUtils.clamp((0.25 + len * 0.75) * systemLayerBoost, 0.12, 1.0);

    explodeData[i * 4 + 0] = THREE.MathUtils.clamp(Math.round((v.x * 0.5 + 0.5) * 255), 0, 255);
    explodeData[i * 4 + 1] = THREE.MathUtils.clamp(Math.round((v.y * 0.5 + 0.5) * 255), 0, 255);
    explodeData[i * 4 + 2] = THREE.MathUtils.clamp(Math.round((v.z * 0.5 + 0.5) * 255), 0, 255);
    explodeData[i * 4 + 3] = Math.round(normDist * 255);
  }
}

function patchAtlasShader(
  material: THREE.MeshStandardMaterial,
  buffers: MaleGpuBuffers,
  options: { isSkin: boolean; cacheKey: string }
) {
  material.customProgramCacheKey = () => options.cacheKey;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, buffers.uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 _id;
        uniform sampler2D uMatColors;
        uniform sampler2D uMeshFlags;
        uniform sampler2D uMeshExplode;
        uniform float uExplodedAmount;
        varying vec3 vAtlasColor;
        varying float vMeshState;
        varying float vHidden;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float meshIdx = floor(_id.x + 0.5);
        float matIdx = floor(_id.y + 0.5);
        vec2 flagUv = vec2((meshIdx + 0.5) / ${MESH_TEX_WIDTH}.0, 0.5);
        vec2 matUv = vec2((matIdx + 0.5) / ${MAT_TEX_WIDTH}.0, 0.5);

        vec4 flagVal = texture2D(uMeshFlags, flagUv);
        vHidden = step(flagVal.r, 0.5);
        vMeshState = flagVal.g;
        vAtlasColor = texture2D(uMatColors, matUv).rgb;

        vec4 expVal = texture2D(uMeshExplode, flagUv);
        vec3 expDir = expVal.rgb * 2.0 - 1.0;
        vec3 expWorld = expDir * (expVal.a * ${MAX_EXPLODE_DIST.toFixed(2)} * uExplodedAmount);

        if (vHidden > 0.5) {
          transformed = vec3(0.0);
          expWorld = vec3(0.0);
        }
        `
      )
      .replace(
        '#include <project_vertex>',
        `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelMatrix * mvPosition;
        mvPosition.xyz += expWorld;
        mvPosition = viewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        if (vHidden > 0.5) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uPulse;
        uniform float uHasSelection;
        uniform float uSkinOpacity;
        varying vec3 vAtlasColor;
        varying float vMeshState;
        varying float vHidden;
        `
      )
      .replace(
        'void main() {',
        `void main() {
        if (vHidden > 0.5) discard;
        `
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb = vAtlasColor;
        ${
          options.isSkin
            ? `
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.1);
        if (uSkinOpacity < 0.84) {
          diffuseColor.rgb = mix(vAtlasColor, vec3(0.35, 0.78, 0.94), fresnel * 0.55);
          diffuseColor.a = clamp(uSkinOpacity * (0.45 + fresnel * 1.65), 0.02, 0.78);
        } else {
          diffuseColor.a = 1.0;
        }
        `
            : `
        if (vMeshState > 0.85) {
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.86, 0.98), 0.35);
        } else if (uHasSelection > 0.5 && vMeshState < 0.65) {
          diffuseColor.rgb *= 0.82;
        }
        `
        }
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (vMeshState > 0.85) {
          totalEmissiveRadiance += vec3(0.06, 0.55, 0.82) * (0.58 + 0.24 * uPulse);
        } else if (vMeshState > 0.65) {
          totalEmissiveRadiance += vec3(0.14, 0.52, 0.72) * 0.42;
        }
        `
      );
  };
}

export function createMaleMaterials(buffers: MaleGpuBuffers) {
  const opaqueMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.38,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  patchAtlasShader(opaqueMaterial, buffers, { isSkin: false, cacheKey: 'male-atlas-opaque-v2' });

  const skinMaterial = new THREE.MeshStandardMaterial({
    color: '#e2b095',
    roughness: 0.48,
    metalness: 0.02,
    transparent: true,
    depthWrite: false,
    opacity: 0.14,
    side: THREE.FrontSide,
  });
  patchAtlasShader(skinMaterial, buffers, { isSkin: true, cacheKey: 'male-atlas-skin-v2' });

  return { opaqueMaterial, skinMaterial };
}

/**
 * Finds the nearest raycast intersection hitting a currently VISIBLE mesh
 * (skipping hidden meshes and translucent skin unless explicitly allowed).
 */
export function pickVisibleMaleIntersection(
  intersections: THREE.Intersection[],
  maleIndex: MaleIndex,
  flagData: Uint8Array,
  allowSkinPick: boolean
): { meshIndex: number; point: THREE.Vector3 } | null {
  for (const hit of intersections) {
    if (!hit.face) continue;
    const obj = hit.object as THREE.Mesh;
    const geom = obj.geometry;
    if (!geom) continue;
    const idAttr = geom.getAttribute('_id') ?? geom.getAttribute('_ID');
    if (!idAttr) continue;

    const rawId = Math.round(idAttr.getX(hit.face.a));
    const chunkMeshStart = (obj.userData?.meshStart as number | undefined) ?? 0;
    const meshIndex = maleIndex.idMode === 'local' ? chunkMeshStart + rawId : rawId;

    if (meshIndex < 0 || meshIndex >= maleIndex.meshMeta.length) continue;

    const visible = flagData[meshIndex * 4 + 0] > 127;
    if (!visible) continue;

    const meta = maleIndex.meshMeta[meshIndex];
    if (!allowSkinPick && meta.system === 'integumentary') continue;

    return { meshIndex, point: hit.point };
  }

  return null;
}
