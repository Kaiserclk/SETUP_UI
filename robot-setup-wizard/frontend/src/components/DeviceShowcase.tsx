import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ModelViewer, preloadModel } from "@/components/ModelViewer";
import { useT, useLangStore } from "@/i18n";
import type { Device } from "@/types";
import { prefersReducedMotion } from "@/utils/performance";

interface DeviceShowcaseProps {
  devices: Device[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** 顶部类别小字，如 "激光雷达 LIDAR" */
  eyebrow: string;
  /** 页面最上方白色提示，如 "请选择您的雷达型号" */
  prompt: string;
  /** autoFit 边距系数（越大模型初始显示越小，默认 1.45） */
  fitMargin?: number;
  /** 相机初始仰角比例（越大越偏向俯视斜视，默认 0.22；负值为仰视） */
  cameraElevation?: number;
  /** 轨道控制器最大极角（仰视视角需放宽，默认 Math.PI / 1.8） */
  maxPolarAngle?: number;
}

/**
 * 设备详情页 — 参考 SU7 官网风格：
 * - 参数与简介居中置于模型上方（首项参数橙色放大突出）
 * - 型号切换按钮位于页面左侧（圆圈编号 + 名称）
 * - 模型下方为"检测设备连接"按钮（当前仅 UI，后端逻辑后续接入）
 */
export function DeviceShowcase({
  devices,
  selectedId,
  onSelect,
  eyebrow,
  prompt,
  fitMargin = 1.45,
  cameraElevation = 0.22,
  maxPolarAngle = Math.PI / 1.8,
}: DeviceShowcaseProps) {
  const reduced = prefersReducedMotion();
  const t = useT();
  const lang = useLangStore((s) => s.lang);
  const [hintVisible, setHintVisible] = useState(false);
  const hintTimer = useRef<number | null>(null);

  const device = devices.find((d) => d.id === selectedId) ?? devices[0];

  // 预加载所有模型，切换更顺滑
  useEffect(() => {
    devices.forEach((d) => {
      if (d.modelPath) preloadModel(d.modelPath);
    });
  }, [devices]);

  useEffect(
    () => () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
    },
    [],
  );

  if (!device) return null;

  const [hero, ...restSpecs] = device.specs;

  /** 检测设备连接 — 仅 UI 占位，后端逻辑后续实现 */
  const handleDetect = () => {
    setHintVisible(true);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintVisible(false), 2500);
  };

  return (
    <div className="h-full flex flex-col relative min-h-0">
      {/* 顶部提示 + 参数/简介 — 置于模型上方 */}
      <div className="flex-shrink-0 pt-6 pb-2 px-24 z-10">
        {/* 页面最上方白色提示 */}
        <p className="text-center font-misans text-base md:text-lg text-white">
          {prompt}
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={device.id}
            initial={reduced ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 flex flex-col items-center text-center"
          >
            <p className="text-xs text-text-secondary/80 tracking-[0.3em]">
              {eyebrow} · {hero?.label[lang]}
            </p>
            <p className="mt-2 font-misans text-3xl md:text-[40px] text-accent leading-none">
              {hero?.value[lang]}
            </p>
            <p className="mt-3 font-misans text-base md:text-lg text-white">
              {device.name[lang]}
            </p>
            <p className="mt-2 text-sm text-text-secondary max-w-xl">
              {device.description[lang]}
            </p>

            {/* 次要参数行 */}
            <div className="mt-4 flex items-center gap-8">
              {restSpecs.map((spec) => (
                <div key={spec.label.zh} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-text-tertiary tracking-wider">
                    {spec.label[lang]}
                  </span>
                  <span className="text-xs font-medium text-text-primary font-mono">
                    {spec.value[lang]}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 3D 模型 — autoFit 切换设备时默认最大且完整显示 */}
      <div className="flex-1 min-h-0 relative">
        <ModelViewer
          modelPath={device.modelPath}
          className="w-full h-full"
          autoRotate={true}
          autoFit={true}
          fitMargin={fitMargin}
          cameraElevation={cameraElevation}
          maxPolarAngle={maxPolarAngle}
        />
      </div>

      {/* 左侧型号切换 — 圆圈编号 + 名称（单设备无需选择时隐藏） */}
      {devices.length > 1 && (
      <div className="absolute left-8 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-5">
        {devices.map((d, idx) => {
          const active = d.id === device.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelect(d.id)}
              aria-pressed={active}
              className="group flex items-center gap-3 bg-transparent border-0 p-0 cursor-pointer"
            >
              <span
                className={`
                  w-11 h-11 rounded-full border flex items-center justify-center
                  font-mono text-xs transition-all duration-300 ease-out
                  ${
                    active
                      ? "border-accent text-accent"
                      : "border-border-medium text-text-tertiary group-hover:border-border-strong group-hover:text-text-secondary"
                  }
                `}
                style={
                  active ? { boxShadow: "0 0 16px rgba(245, 166, 35, 0.25)" } : undefined
                }
              >
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span
                className={`
                  text-sm tracking-wide transition-colors duration-300 ease-out
                  ${active ? "text-white" : "text-text-tertiary group-hover:text-text-secondary"}
                `}
              >
                {d.name[lang]}
              </span>
            </button>
          );
        })}
      </div>
      )}

      {/* 底部 — 检测设备连接按钮（UI 占位） */}
      <div className="flex-shrink-0 pb-6 pt-2 flex flex-col items-center gap-2 z-10">
        <button
          type="button"
          onClick={handleDetect}
          className="btn-secondary flex items-center gap-2 px-8 py-3 text-sm"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M6 1v4M10 1v4M4 5h8v3a4 4 0 01-4 4 4 4 0 01-4-4V5z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M8 12v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {t("detect")}
        </button>
        <AnimatePresence>
          {hintVisible && (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="text-xs text-text-tertiary"
            >
              {t("detectSoon")}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
