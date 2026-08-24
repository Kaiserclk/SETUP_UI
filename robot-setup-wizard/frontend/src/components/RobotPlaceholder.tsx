import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer, Float, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";
import { getSceneConfig, prefersReducedMotion } from "@/utils/performance";
import { ErrorBoundary } from "@/components/ErrorBoundary";

/** 占位 3D 模型 — 旋转的几何体，后续替换为真实机器人 GLB */
function PlaceholderMesh() {
  const ref = useRef<THREE.Mesh>(null);
  const reduced = prefersReducedMotion();
  const sceneConfig = getSceneConfig();

  useFrame((state) => {
    if (!ref.current || reduced) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 0.3;
    ref.current.rotation.x = Math.sin(t * 0.2) * 0.1;
  });

  return (
    <Float speed={reduced ? 0 : 1.5} rotationIntensity={reduced ? 0 : 0.3} floatIntensity={reduced ? 0 : 0.5}>
      <mesh ref={ref} castShadow={sceneConfig.shadows} receiveShadow={sceneConfig.shadows}>
        <icosahedronGeometry args={[1, 1]} />
        <MeshDistortMaterial
          color="#f5a623"
          roughness={0.2}
          metalness={0.8}
          distort={0.3}
          speed={reduced ? 0 : 2}
        />
      </mesh>
      {/* 外层线框 */}
      <mesh scale={1.3}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#f5a623" wireframe transparent opacity={0.15} />
      </mesh>
    </Float>
  );
}

function PlaceholderScene() {
  const sceneConfig = getSceneConfig();
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 8, 5]} intensity={0.8} castShadow={sceneConfig.shadows} />
      <directionalLight position={[-5, 3, -5]} intensity={0.3} />
      {sceneConfig.environment && (
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={3} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
          <Lightformer intensity={2} position={[-4, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color="#dbeafe" />
          <Lightformer intensity={2} position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} color="#e0e7ff" />
        </Environment>
      )}
      <ErrorBoundary fallback={null}>
        <PlaceholderMesh />
      </ErrorBoundary>
      {sceneConfig.shadows && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]} receiveShadow>
          <circleGeometry args={[3, 64]} />
          <shadowMaterial opacity={0.2} />
        </mesh>
      )}
    </>
  );
}

interface RobotPlaceholderProps {
  className?: string;
}

/** 机器人 3D 占位组件 — 后续替换为真实 GLB 模型 */
export function RobotPlaceholder({ className = "" }: RobotPlaceholderProps) {
  const sceneConfig = getSceneConfig();
  const reduced = prefersReducedMotion();

  const [webglAvailable] = useState(() => {
    try {
      const canvas = document.createElement("canvas");
      return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      return false;
    }
  });

  if (!webglAvailable) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div className="text-center">
          <div className="w-24 h-24 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="14" y="10" width="20" height="28" rx="4" stroke="#f5a623" strokeWidth="2" />
              <circle cx="24" cy="20" r="3" fill="#f5a623" />
              <rect x="18" y="28" width="12" height="2" rx="1" fill="#f5a623" opacity="0.5" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <Canvas
        shadows={sceneConfig.shadows}
        dpr={sceneConfig.dpr}
        camera={{ position: [0, 0.5, 4], fov: 40 }}
        gl={{ antialias: sceneConfig.antialias, alpha: true }}
        style={{ background: "transparent" }}
      >
        <PlaceholderScene />
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={2.5}
          maxDistance={6}
          autoRotate={!reduced}
          autoRotateSpeed={sceneConfig.autoRotateSpeed}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
    </div>
  );
}

