import {
  Suspense,
  useRef,
  useState,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  useGLTF,
  Html,
  useProgress,
} from "@react-three/drei";
import * as THREE from "three";
import { getSceneConfig, prefersReducedMotion } from "@/utils/performance";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// 使用本地 Draco 解码器，避免依赖外网 CDN（机器人局域网可能无外网）
useGLTF.setDecoderPath("/draco/");

/** 归一化目标尺寸 — 所有模型统一缩放到该尺寸，保证显示大小一致 */
const TARGET_SIZE = 2;

/**
 * 逐模型朝向修正（Euler 弧度）。
 * CAD 导出轴向不统一，这里在归一化前把模型摆正：
 * - T-mini Plus：原始顶部朝下 → 绕 X 翻转 180° 使顶部朝上
 * - NUWA HP60C：镜头面朝下 → 绕 X 旋转 -90° 使镜面正面朝向屏幕
 * - usb_camera：背面朝屏幕 → 绕 Y 旋转 180° 使镜面正面朝向屏幕
 */
function getOrientationCorrection(path: string): [number, number, number] {
  if (path.includes("T-mini")) return [Math.PI, 0, 0];
  if (path.includes("NUWA")) return [-Math.PI / 2, 0, 0];
  if (path.includes("usb_camera")) return [0, Math.PI, 0];
  return [0, 0, 0];
}

// ---------------------------------------------------------------------------
// 模型网格 — 单个 GLB 模型 + 归一化 + 入场/退场动画
// ---------------------------------------------------------------------------

type ModelState = "entering" | "exiting" | "stable";

function ModelMesh({
  path,
  state = "entering",
  onAnimationEnd,
  targetSize = TARGET_SIZE,
  onBounds,
}: {
  path: string;
  state?: ModelState;
  onAnimationEnd?: () => void;
  /** 归一化目标尺寸（默认 TARGET_SIZE） */
  targetSize?: number;
  /** 归一化后的模型尺寸回报（用于相机自适应） */
  onBounds?: (size: THREE.Vector3) => void;
}) {
  const gltf = useGLTF(path);
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = prefersReducedMotion();
  const sceneConfig = getSceneConfig();

  // 克隆场景 + 朝向修正 + 归一化缩放 + 居中，避免修改缓存中的原始对象
  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);

    // --- 朝向修正 --- 先摆正再计算包围盒，保证缩放/居中基于正确姿态
    const [rx, ry, rz] = getOrientationCorrection(path);
    clone.rotation.set(rx, ry, rz);
    clone.updateMatrixWorld(true);

    // --- 尺寸归一化 ---
    // CAD 导出的模型为真实世界尺度（厘米级），直接渲染会过小。
    // 计算包围盒并统一缩放到 TARGET_SIZE，保证所有设备显示大小一致。
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const normScale = targetSize / maxDim;

    clone.scale.setScalar(normScale);
    // 缩放后中心位于 center*normScale，反向偏移使其居中于原点
    clone.position.set(
      -center.x * normScale,
      -center.y * normScale,
      -center.z * normScale,
    );

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = sceneConfig.shadows;
        child.receiveShadow = sceneConfig.shadows;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((mat: THREE.Material) => {
          mat.transparent = true;
          mat.opacity = reducedMotion ? 1 : state === "entering" ? 0 : 1;
        });
      }
    });
    return clone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf, path, state, reducedMotion, targetSize]);

  // 回报归一化尺寸，供相机自适应使用
  useEffect(() => {
    if (!onBounds) return;
    const box = new THREE.Box3().setFromObject(clonedScene);
    onBounds(box.getSize(new THREE.Vector3()));
  }, [clonedScene, onBounds]);

  // 动画进度
  const progress = useRef(reducedMotion ? 1 : 0);
  const done = useRef(false);

  useFrame((_, delta) => {
    if (!groupRef.current || done.current) return;

    const speed = 1 / 0.6; // 600ms
    progress.current = Math.min(1, progress.current + delta * speed);
    const t = progress.current;
    // Ease Out Cubic
    const eased = 1 - Math.pow(1 - t, 3);

    if (state === "entering") {
      const scale = 0.85 + 0.15 * eased;
      groupRef.current.scale.setScalar(scale);
      groupRef.current.rotation.y = 0.15 * (1 - eased);
      clonedScene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((mat: THREE.Material) => {
            mat.opacity = eased;
          });
        }
      });
    } else if (state === "exiting") {
      const scale = 1 - 0.15 * eased;
      groupRef.current.scale.setScalar(scale);
      groupRef.current.rotation.y = -0.15 * eased;
      clonedScene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((mat: THREE.Material) => {
            mat.opacity = 1 - eased;
          });
        }
      });
    }

    if (t >= 1) {
      done.current = true;
      onAnimationEnd?.();
    }
  });

  return (
    <group ref={groupRef} scale={state === "entering" ? 0.85 : 1}>
      <primitive object={clonedScene} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// 模型过渡管理 — 旧模型淡出 + 新模型淡入
// ---------------------------------------------------------------------------

function ModelTransition({
  modelPath,
  targetSize,
  onBounds,
}: {
  modelPath: string;
  targetSize: number;
  onBounds?: (size: THREE.Vector3) => void;
}) {
  // 单模型渲染：切换时仅挂载新模型并播放入场动画。
  // 避免新旧两个模型同时渲染造成 GPU 峰值（软件/低端 WebGL 下易导致上下文丢失、模型不显示）。
  return (
    <Suspense fallback={null}>
      <ModelMesh
        key={modelPath}
        path={modelPath}
        state="entering"
        targetSize={targetSize}
        onBounds={onBounds}
      />
    </Suspense>
  );
}

// ---------------------------------------------------------------------------
// Canvas 内部组件
// ---------------------------------------------------------------------------

/**
 * 相机自适应 — 根据模型归一化尺寸 + 视口宽高比计算“刚好完整显示”的距离，
 * 并将其设为初始距离与最小缩放距离：
 * - 加载完成后默认即为最大且不截断的展示尺寸
 * - 滚轮放大到极限时模型仍完整可见（不会左右裁切）
 */
function AutoFitCamera({
  bounds,
  margin = 1.08,
  elevation = 0.22,
}: {
  bounds: THREE.Vector3 | null;
  margin?: number;
  /** 相机仰角比例（y = dist * elevation，越大越偏向俯视斜视） */
  elevation?: number;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as {
    minDistance: number;
    update: () => void;
  } | null;
  const size = useThree((s) => s.size);

  // 仅在模型加载/切换（bounds 变化）时重置视角。
  // 不依赖 size：容器尺寸变化（如底部提示语出现/消失、窗口缩放）
  // 不应打断用户已调整的旋转视角。
  useEffect(() => {
    if (!bounds) return;
    const aspect = size.width / Math.max(1, size.height);
    const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
    // 模型自动旋转时水平投影最坏情况 = sqrt(x²+z²)
    const w = Math.sqrt(bounds.x ** 2 + bounds.z ** 2) * margin;
    const h = bounds.y * margin;
    const dist = Math.min(
      6.5,
      Math.max(1.4, Math.max(w / (2 * tanHalf * aspect), h / (2 * tanHalf))),
    );
    camera.position.set(0, dist * elevation, dist);
    if (controls) {
      controls.minDistance = dist;
      controls.update();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds, camera, controls, margin, elevation]);

  return null;
}

/** 加载指示器 (3D 场景内) */
function CanvasLoader() {
  const { progress } = useProgress();
  return (
    <Html center zIndexRange={[10, 0]}>
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        <span className="text-xs text-text-secondary font-mono">
          {Math.round(progress)}%
        </span>
      </div>
    </Html>
  );
}

/** 3D 模型加载失败的 fallback (3D 场景内) */
function CanvasModelFallback() {
  return (
    <Html center zIndexRange={[10, 0]}>
      <div className="flex flex-col items-center gap-2 text-center">
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <path
            d="M24 6L42 38H6L24 6Z"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="23" y="18" width="2" height="10" fill="#f59e0b" rx="1" />
          <circle cx="24" cy="32" r="1.5" fill="#f59e0b" />
        </svg>
        <p className="text-sm text-text-secondary">设备模型加载失败</p>
        <p className="text-xs text-text-tertiary">您仍可选择该设备</p>
      </div>
    </Html>
  );
}

function SceneContent({
  modelPath,
  targetSize,
  onBounds,
}: {
  modelPath: string;
  targetSize: number;
  onBounds?: (size: THREE.Vector3) => void;
}) {
  const sceneConfig = getSceneConfig();
  const { gl } = useThree();

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.15;
  }, [gl]);

  return (
    <>
      {/* 环境光 */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.8}
        castShadow={sceneConfig.shadows}
        shadow-mapSize={[512, 512]}
      />
      <directionalLight position={[-5, 4, -3]} intensity={0.8} />
      <directionalLight position={[0, -3, 2]} intensity={0.4} />

      {/* HDRI 环境 — 使用 Lightformer 程序化生成，完全离线，无需外部 CDN */}
      {sceneConfig.environment && (
        <Environment resolution={128} frames={1}>
          {/* 顶部大面积柔光 */}
          <Lightformer intensity={4} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
          {/* 左右侧补光条 */}
          <Lightformer intensity={2.5} position={[-4, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color="#dbeafe" />
          <Lightformer intensity={2.5} position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} color="#e0e7ff" />
          {/* 前方补光，突出亮面高光 */}
          <Lightformer intensity={2} position={[0, 1, 4]} scale={[6, 3, 1]} color="#ffffff" />
          {/* 底部弱反射 */}
          <Lightformer intensity={0.6} position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[6, 6, 1]} color="#334155" />
        </Environment>
      )}

      {/* 模型 — 已在 ModelMesh 内归一化并居中，无需 Bounds/Center */}
      <ErrorBoundary fallback={<CanvasModelFallback />}>
        <ModelTransition
          modelPath={modelPath}
          targetSize={targetSize}
          onBounds={onBounds}
        />
      </ErrorBoundary>

      {/* 阴影 — 模型归一化后约 -targetSize/2..targetSize/2，阴影置于其下方 */}
      {sceneConfig.shadows && (
        <ContactShadows
          position={[0, -targetSize * 0.6, 0]}
          opacity={0.35}
          blur={2.5}
          far={3}
          resolution={512}
          color="#000000"
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// 主组件
// ---------------------------------------------------------------------------

interface ModelViewerProps {
  /** GLB 模型路径 */
  modelPath: string;
  /** 容器样式类 */
  className?: string;
  /** 是否自动旋转 */
  autoRotate?: boolean;
  /** 是否在模型加载时显示 Loading */
  showLoader?: boolean;
  /** 相机初始位置（默认 [0, 0.6, 4]） */
  cameraPosition?: [number, number, number];
  /** 模型归一化目标尺寸（默认 2，越大模型显示越大） */
  targetSize?: number;
  /** 轨道控制器最小距离（默认 2.5） */
  minDistance?: number;
  /** 相机自适应：加载后默认最大且完整显示，滚轮放大不截断 */
  autoFit?: boolean;
  /** autoFit 边距系数（越大模型初始显示越小，默认 1.08） */
  fitMargin?: number;
  /** autoFit 相机仰角比例（越大越偏向俯视斜视，默认 0.22；负值为仰视） */
  cameraElevation?: number;
  /** 轨道控制器最大极角（允许向下 orbit 的范围，默认 Math.PI / 1.8） */
  maxPolarAngle?: number;
  /** 子元素（如自定义 overlay） */
  children?: ReactNode;
}

export function ModelViewer({
  modelPath,
  className = "",
  autoRotate = true,
  showLoader = true,
  cameraPosition = [0, 0.6, 4],
  targetSize = TARGET_SIZE,
  minDistance = 2.5,
  autoFit = false,
  fitMargin = 1.08,
  cameraElevation = 0.22,
  maxPolarAngle = Math.PI / 1.8,
  children,
}: ModelViewerProps) {
  const sceneConfig = getSceneConfig();
  const reducedMotion = prefersReducedMotion();

  // 模型归一化尺寸（autoFit 时用于相机自适应）
  const [bounds, setBounds] = useState<THREE.Vector3 | null>(null);

  // Canvas 重建键 — WebGL 上下文丢失时自增以强制重新挂载恢复
  const [canvasKey, setCanvasKey] = useState(0);

  // WebGL 可用性检测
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
        <div className="text-center text-text-tertiary">
          <p className="text-sm">设备不支持 WebGL 3D 渲染</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <Canvas
        key={canvasKey}
        shadows={sceneConfig.shadows}
        dpr={sceneConfig.dpr}
        camera={{ position: cameraPosition, fov: 40 }}
        gl={{
          antialias: sceneConfig.antialias,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ background: "transparent" }}
        onCreated={({ gl }) => {
          // 监听上下文丢失：阻止默认恢复流程，直接重建 Canvas 以保证模型始终可见
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            console.warn("[ModelViewer] WebGL context lost, remounting canvas...");
            setTimeout(() => setCanvasKey((k) => k + 1), 50);
          });
        }}
      >
        <Suspense fallback={showLoader ? <CanvasLoader /> : null}>
          <SceneContent
            modelPath={modelPath}
            targetSize={targetSize}
            onBounds={autoFit ? setBounds : undefined}
          />
        </Suspense>

        {autoFit && (
          <AutoFitCamera bounds={bounds} margin={fitMargin} elevation={cameraElevation} />
        )}

        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={true}
          minDistance={minDistance}
          maxDistance={7}
          autoRotate={autoRotate && !reducedMotion}
          autoRotateSpeed={sceneConfig.autoRotateSpeed}
          enableDamping
          dampingFactor={0.05}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={maxPolarAngle}
        />
      </Canvas>
      {children}
    </div>
  );
}

// 预加载模型（按需调用）
export function preloadModel(path: string) {
  useGLTF.preload(path);
}
