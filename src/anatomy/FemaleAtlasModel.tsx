import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { useAnatomyStore } from '../store/anatomyStore';
import { getFemaleNormalizationOffset } from '../utils/anatomyMapping';
import type { FemaleManifest, FemaleManifestEntry } from '../types/anatomy';

interface LoadedFemaleEntry {
  entry: FemaleManifestEntry;
  scene: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  explodeDir: THREE.Vector3;
  explodeDist: number;
}

interface FemaleAtlasModelProps {
  femaleManifest: FemaleManifest;
}

export function FemaleAtlasModel({ femaleManifest }: FemaleAtlasModelProps) {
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

  const [entries, setEntries] = useState<LoadedFemaleEntry[]>([]);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const explodeProgressRef = useRef(0);

  const normOffset = useMemo(
    () => getFemaleNormalizationOffset(femaleManifest),
    [femaleManifest]
  );

  useEffect(() => {
    let cancelled = false;
    const total = femaleManifest.entries.length;
    setEntries([]);
    setLoadingProgress(0, total, false, 'Loading Female 3D Reference Atlas...');

    async function loadAll() {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const loaded: LoadedFemaleEntry[] = [];
      const coreOrigin = new THREE.Vector3(0, 0.9, 0);
      const BATCH_SIZE = 6;
      let count = 0;

      for (let i = 0; i < femaleManifest.entries.length; i += BATCH_SIZE) {
        if (cancelled) return;
        const batch = femaleManifest.entries.slice(i, i + BATCH_SIZE);

        const batchItems = await Promise.all(
          batch.map(
            (entry) =>
              new Promise<LoadedFemaleEntry | null>((resolve) => {
                loader.load(
                  `/models/female/${entry.file}`,
                  (gltf) => {
                    const mats: THREE.MeshStandardMaterial[] = [];
                    const mat = new THREE.MeshStandardMaterial({
                      color: entry.color,
                      roughness: entry.isSkin ? 0.5 : 0.38,
                      metalness: 0.05,
                      transparent: Boolean(entry.isSkin),
                      depthWrite: !entry.isSkin,
                      opacity: entry.isSkin ? 0.14 : 1,
                      side: entry.isSkin ? THREE.FrontSide : THREE.DoubleSide,
                    });
                    mats.push(mat);

                    gltf.scene.traverse((obj) => {
                      if ((obj as THREE.Mesh).isMesh) {
                        const m = obj as THREE.Mesh;
                        m.material = mat;
                        m.userData = { entry };
                        m.castShadow = !entry.isSkin;
                        m.receiveShadow = !entry.isSkin;
                      }
                    });

                    // Compute shifted world-space center for clean outward explosion
                    const shiftedCenter = new THREE.Vector3(
                      entry.bounds.center[0] + normOffset[0],
                      entry.bounds.center[1] + normOffset[1],
                      entry.bounds.center[2] + normOffset[2]
                    );
                    const dir = shiftedCenter.clone().sub(coreOrigin);
                    const len = dir.length();
                    if (len < 0.03) dir.set(0, 0.3, 0.95).normalize();
                    else dir.divideScalar(len);

                    const layerScale = entry.isSkin ? 0.42 : entry.system === 'skeletal' ? 0.25 : 0.34;
                    resolve({
                      entry,
                      scene: gltf.scene,
                      materials: mats,
                      explodeDir: dir,
                      explodeDist: THREE.MathUtils.clamp((0.2 + len * 0.7) * layerScale, 0.08, 0.42),
                    });
                  },
                  undefined,
                  () => resolve(null)
                );
              })
          )
        );

        if (cancelled) return;
        for (const item of batchItems) {
          if (item) loaded.push(item);
        }
        count += batch.length;
        setEntries([...loaded]);
        setLoadingProgress(
          count,
          total,
          count >= Math.min(10, total),
          count < total
            ? `Loading Female 3D structures (${count}/${total})...`
            : 'Female Reference Atlas ready'
        );
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [femaleManifest, normOffset, setLoadingProgress]);

  useEffect(() => {
    return () => {
      entries.forEach((item) => item.materials.forEach((m) => m.dispose()));
    };
  }, [entries]);

  const isEntryVisible = (entry: FemaleManifestEntry) => {
    if (isolatedId) {
      return entry.curatedId === isolatedId || entry.id === isolatedId;
    }
    if (entry.isSkin) {
      return skinMode !== 'hidden' && systemVisibility.integumentary;
    }
    return (
      Boolean(systemVisibility[entry.system]) ||
      Boolean(entry.secondarySystems?.some((s) => systemVisibility[s]))
    );
  };

  useFrame(({ clock }, delta) => {
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 3.2);
    explodeProgressRef.current = THREE.MathUtils.lerp(
      explodeProgressRef.current,
      explodedAmount,
      1 - Math.exp(-10 * Math.min(delta, 0.05))
    );

    const hasSelection = selectedId !== null;
    const isSolidSkin = skinMode === 'solid' && skinOpacity >= 0.85;

    for (const item of entries) {
      const { entry, scene, materials, explodeDir, explodeDist } = item;
      const visible = isEntryVisible(entry);
      scene.visible = visible;
      if (!visible) continue;

      const offsetMag = explodeProgressRef.current * explodeDist;
      scene.position.set(
        explodeDir.x * offsetMag,
        explodeDir.y * offsetMag,
        explodeDir.z * offsetMag
      );

      const isSelected = selectedId === entry.curatedId || selectedId === entry.id;
      const isHovered = hoveredId === entry.curatedId || hoveredId === entry.id;

      for (const mat of materials) {
        if (entry.isSkin) {
          mat.transparent = !isSolidSkin;
          mat.depthWrite = isSolidSkin;
          mat.opacity = isSolidSkin ? 1 : skinOpacity;
          mat.emissive.set(isSelected ? '#0284c7' : isHovered ? '#0369a1' : '#000000');
          mat.emissiveIntensity = isSelected ? 0.55 + 0.25 * pulse : isHovered ? 0.25 : 0;
        } else {
          mat.color.set(entry.color);
          if (hasSelection && !isSelected) {
            mat.color.multiplyScalar(0.8);
          }
          if (isSelected) {
            mat.color.lerp(new THREE.Color('#38bdf8'), 0.28);
            mat.emissive.set('#0284c7');
            mat.emissiveIntensity = 0.6 + 0.28 * pulse;
          } else if (isHovered) {
            mat.emissive.set('#0369a1');
            mat.emissiveIntensity = 0.35;
          } else {
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }
        }
      }
    }
  });

  const pickVisibleFemale = (intersections: THREE.Intersection[]): FemaleManifestEntry | null => {
    for (const hit of intersections) {
      const entry = hit.object.userData?.entry as FemaleManifestEntry | undefined;
      if (!entry) continue;
      if (!isEntryVisible(entry)) continue;
      if (entry.isSkin && skinMode !== 'solid') continue;
      return entry;
    }
    return null;
  };

  return (
    <group
      position={normOffset}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        pointerDownRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        const entry = pickVisibleFemale(e.intersections);
        if (!entry) {
          if (hoveredId !== null) setHovered(null, null, null);
          document.body.style.cursor = 'grab';
          return;
        }
        if (entry.curatedId !== hoveredId) {
          setHovered(entry.curatedId, entry.name, entry.system);
        }
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(null, null, null);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (pointerDownRef.current) {
          const dx = e.clientX - pointerDownRef.current.x;
          const dy = e.clientY - pointerDownRef.current.y;
          if (dx * dx + dy * dy > 36) return;
        }
        const entry = pickVisibleFemale(e.intersections);
        if (!entry) return;
        selectStructure(entry.curatedId, { focus: activeMode !== 'quiz' });
      }}
    >
      {entries.map((item) => (
        <primitive key={item.entry.id} object={item.scene} />
      ))}
    </group>
  );
}
