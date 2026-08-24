/**
 * 性能检测与降级策略
 * 用于低性能设备自动降级
 */

export type PerformanceTier = "high" | "medium" | "low";

let cachedTier: PerformanceTier | null = null;

export function detectPerformanceTier(): PerformanceTier {
  if (cachedTier) return cachedTier;

  // 检查硬件并发数
  const cores = navigator.hardwareConcurrency || 4;

  // 检查设备内存
  const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;

  // 检查是否为移动设备
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // 检查是否支持 WebGL2
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
  const hasWebGL = !!gl;

  // 释放上下文
  if (gl) {
    const ext = gl.getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
  }

  let tier: PerformanceTier = "high";

  if (!hasWebGL) {
    tier = "low";
  } else if (isMobile || cores <= 2 || memory <= 2) {
    tier = "low";
  } else if (cores <= 4 || memory <= 4) {
    tier = "medium";
  }

  cachedTier = tier;
  console.log(`[Performance] tier=${tier}, cores=${cores}, memory=${memory}GB, webgl=${hasWebGL}`);
  return tier;
}

/** 根据性能等级获取 3D 场景配置 */
export function getSceneConfig() {
  const tier = detectPerformanceTier();
  switch (tier) {
    case "high":
      return {
        dpr: [1, 2] as [number, number],
        shadows: true,
        environment: "studio" as const,
        antialias: true,
        autoRotateSpeed: 0.5,
      };
    case "medium":
      return {
        dpr: [1, 1.5] as [number, number],
        shadows: true,
        environment: "studio" as const,
        antialias: true,
        autoRotateSpeed: 0.4,
      };
    case "low":
      return {
        dpr: [0.75, 1] as [number, number],
        shadows: false,
        environment: null as null,
        antialias: false,
        autoRotateSpeed: 0.3,
      };
  }
}

/** 检查用户是否开启了减少动画 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
