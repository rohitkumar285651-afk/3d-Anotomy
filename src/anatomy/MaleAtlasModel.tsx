import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  getSelectedMeshSetForMale,
  type MaleIndex,
} from '../utils/anatomyMapping';
import {
  createMaleGpuBuffers,
  createMaleMaterials,
  MESH_TEX_WIDTH,
  pickVisibleMaleIntersection,
  populateExplodeVectors,
} from './HighlightEffect';

interface LoadedChunk {
  id: string;
  system: string;
  priority: number;
  meshStart: number;
  group: THREE.Group;
}

interface MaleAtlasModelProps {
  maleIndex: MaleIndex;
}

export function MaleAtlasModel({ maleIndex }: MaleAtlasModelProps) {
  const activeMode = useAnatomyStore((s) => s.activeMode);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const hoveredId = useAnatomyStore((s) => s.hoveredId);
  const isolatedId = useAnatomyStore((s) => s.isolatedId);
  const systemVisibility = useAnatomyStore((s) => s.systemVisibility);
  const skinMode = useAnatomyStore((s) => s.skinMode);
  const skinOpacity = useAnatomyStore((s) => s.skinOpacity);
  const explodedAmount = useAnatomyStore((s) => s.explodedAmount);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);
  const setHovered = useAnatomyStore((s) => s.setHovered);
  const setLoadingProgress = useAnatomyStore((s) => s.setLoadingProgress);

  const [loadedChunks, setLoadedChunks] = useState<LoadedChunk[]>([]);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const gpu = useMemo(() => {
    const buffers = createMaleGpuBuffers(maleIndex.manifest.materials);
    populateExplodeVectors(maleIndex, buffers.explodeData);
    buffers.explodeTexture.needsUpdate = true;
    const { opaqueMaterial, skinMaterial } = createMaleMaterials(buffers);
    return { buffers, opaqueMaterial, skinMaterial };
  }, [maleIndex]);

  useEffect(() => {
    return () => {
      gpu.buffers.matTexture.dispose();
      gpu.buffers.flagTexture.dispose();
      gpu.buffers.explodeTexture.dispose();
      gpu.opaqueMaterial.dispose();
      gpu.skinMaterial.dispose();
    };
  }, [gpu]);

  // Progressive priority-ordered chunk loading with MeshoptDecoder
  useEffect(() => {
    let cancelled = false;
    const chunks = [...maleIndex.manifest.chunks].sort((a, b) => a.priority - b.priority);
    const total = chunks.length;
    setLoadedChunks([]);
    setLoadingProgress(0, total, false, 'Loading 3D anatomical atlas...');

    async function loadAll() {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const results: LoadedChunk[] = [];
      let completed = 0;
      const BATCH_SIZE = 6;

      for (let start = 0; start < chunks.length; start += BATCH_SIZE) {
        if (cancelled) return;
        const batch = chunks.slice(start, start + BATCH_SIZE);
        const batchLoaded = await Promise.all(
          batch.map(
            (chunk) =>
              new Promise<LoadedChunk | null>((resolve) => {
                const url = `/models/male/${chunk.files.economy.path}`;
                loader.load(
                  url,
                  (gltf) => {
                    const isRegions = chunk.system === 'regions';
                    gltf.scene.traverse((obj) => {
                      if ((obj as THREE.Mesh).isMesh) {
                        const mesh = obj as THREE.Mesh;
                        mesh.material = isRegions ? gpu.skinMaterial : gpu.opaqueMaterial;
                        mesh.userData = {
                          meshStart: chunk.meshStart,
                          chunkId: chunk.id,
                          system: chunk.system,
                        };
                        mesh.castShadow = !isRegions;
                        mesh.receiveShadow = !isRegions;
                        mesh.frustumCulled = false;
                      }
                    });
                    resolve({
                      id: chunk.id,
                      system: chunk.system,
                      priority: chunk.priority,
                      meshStart: chunk.meshStart,
                      group: gltf.scene,
                    });
                  },
                  undefined,
                  () => resolve(null)
                );
              })
          )
        );

        if (cancelled) return;
        for (const item of batchLoaded) {
          if (item) results.push(item);
        }
        completed += batch.length;
        setLoadedChunks([...results]);
        const readyNow = completed >= Math.min(20, total);
        setLoadingProgress(
          completed,
          total,
          readyNow,
          completed < total
            ? `Streaming 3D anatomy (${completed}/${total} regions)...`
            : 'Complete 3D atlas ready'
        );
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [maleIndex, gpu, setLoadingProgress]);

  // Update GPU visibility + highlight flags whenever store state changes
  useEffect(() => {
    const { flagData, flagTexture, uniforms } = gpu.buffers;
    const selectedSet = getSelectedMeshSetForMale(selectedId, maleIndex);
    const hoveredSet = getSelectedMeshSetForMale(hoveredId, maleIndex);
    const isolatedSet = getSelectedMeshSetForMale(isolatedId, maleIndex);
    const hasIsolation = isolatedId !== null && isolatedSet.size > 0;

    uniforms.uHasSelection.value = selectedSet.size > 0 ? 1 : 0;

    const meshCount = maleIndex.meshMeta.length;
    for (let i = 0; i < meshCount && i < MESH_TEX_WIDTH; i++) {
      const meta = maleIndex.meshMeta[i];
      let visible = false;

      if (hasIsolation) {
        visible = isolatedSet.has(i);
      } else if (meta.system === 'integumentary') {
        visible = skinMode !== 'hidden' && systemVisibility.integumentary;
      } else if (meta.hiddenByDefault) {
        visible = selectedSet.has(i);
      } else {
        visible =
          Boolean(systemVisibility[meta.system]) ||
          Boolean(meta.secondarySystem && systemVisibility[meta.secondarySystem]);
      }

      let state = 0;
      if (selectedSet.has(i)) state = 255;
      else if (hoveredSet.has(i)) state = 200;

      flagData[i * 4 + 0] = visible ? 255 : 0;
      flagData[i * 4 + 1] = state;
    }

    flagTexture.needsUpdate = true;
  }, [
    maleIndex,
    gpu,
    selectedId,
    hoveredId,
    isolatedId,
    systemVisibility,
    skinMode,
  ]);

  // Sync skin shader transparency & depthWrite smoothly
  useEffect(() => {
    const mat = gpu.skinMaterial;
    const isSolid = skinMode === 'solid' && skinOpacity >= 0.85;
    gpu.buffers.uniforms.uSkinOpacity.value = isSolid ? 1.0 : skinOpacity;
    const needsTranslucent = !isSolid;
    if (mat.transparent !== needsTranslucent || mat.depthWrite !== isSolid) {
      mat.transparent = needsTranslucent;
      mat.depthWrite = isSolid;
      mat.needsUpdate = true;
    }
  }, [skinMode, skinOpacity, gpu]);

  useFrame(({ clock }, delta) => {
    const u = gpu.buffers.uniforms;
    u.uPulse.value = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 3.2);
    const current = u.uExplodedAmount.value;
    if (Math.abs(current - explodedAmount) > 0.0005) {
      u.uExplodedAmount.value = THREE.MathUtils.lerp(
        current,
        explodedAmount,
        1 - Math.exp(-10 * Math.min(delta, 0.05))
      );
    } else {
      u.uExplodedAmount.value = explodedAmount;
    }
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const hit = pickVisibleMaleIntersection(
      e.intersections,
      maleIndex,
      gpu.buffers.flagData,
      skinMode === 'solid'
    );
    if (!hit) {
      if (hoveredId !== null) setHovered(null, null, null);
      document.body.style.cursor = 'grab';
      return;
    }
    const meta = maleIndex.meshMeta[hit.meshIndex];
    const resolvedId = meta.curatedId ?? meta.leafId;
    if (resolvedId !== hoveredId) {
      setHovered(resolvedId, meta.englishName, meta.system);
    }
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    setHovered(null, null, null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (pointerDownRef.current) {
      const dx = e.clientX - pointerDownRef.current.x;
      const dy = e.clientY - pointerDownRef.current.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drag release
    }

    const hit = pickVisibleMaleIntersection(
      e.intersections,
      maleIndex,
      gpu.buffers.flagData,
      skinMode === 'solid'
    );
    if (!hit) return;

    const meta = maleIndex.meshMeta[hit.meshIndex];
    const resolvedId = meta.curatedId ?? meta.leafId;
    selectStructure(resolvedId, { focus: activeMode !== 'quiz' });
  };

  return (
    <group
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {loadedChunks.map((chunk) => (
        <primitive key={chunk.id} object={chunk.group} />
      ))}
    </group>
  );
}
