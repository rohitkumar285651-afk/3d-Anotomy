import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

interface AnatomyControlsProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

/**
 * Provides medical-studio PBR lighting (procedural local Environment without remote CDN HDR),
 * subtle floor grounding shadows, and smooth OrbitControls.
 */
export function AnatomyControls({ controlsRef }: AnatomyControlsProps) {
  return (
    <>
      <ambientLight intensity={0.45} color="#dbeafe" />
      <hemisphereLight args={['#f8fafc', '#0f172a', 0.65]} />

      {/* Primary clinical key light */}
      <directionalLight
        position={[2.8, 3.6, 3.2]}
        intensity={1.75}
        color="#fffaf0"
      />

      {/* Cool cyan rim/edge separation light */}
      <directionalLight position={[-3.2, 2.2, -2.5]} intensity={1.15} color="#7dd3fc" />

      {/* Soft anterior fill light */}
      <pointLight position={[0, 1.1, 2.2]} intensity={0.75} distance={6} decay={2} color="#e0f2fe" />

      {/* Local procedural IBL (works 100% offline with zero remote HDR requests) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.0}
          position={[2.5, 3, 2]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[4, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          position={[-3.5, 1.5, 1]}
          rotation={[0, Math.PI / 2.5, 0]}
          scale={[4, 3, 1]}
          color="#bae6fd"
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          position={[0, 2.4, -3.2]}
          scale={[3.5, 3.5, 1]}
          color="#38bdf8"
        />
      </Environment>

      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={0.42}
        scale={2.4}
        blur={2.4}
        far={1.6}
        resolution={256}
        frames={1}
        color="#020617"
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        enablePan
        panSpeed={0.85}
        rotateSpeed={0.78}
        zoomSpeed={0.95}
        minDistance={0.14}
        maxDistance={5.5}
        maxPolarAngle={Math.PI * 0.94}
        target={[0, 0.9, 0]}
      />
    </>
  );
}
