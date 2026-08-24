import { motion } from "framer-motion";
import { useWizardStore } from "@/store/wizardStore";
import { useLangStore, useT } from "@/i18n";
import { BOARDS, DEFAULT_BOARD } from "@/data/boards";
import { prefersReducedMotion } from "@/utils/performance";

/**
 * 主板（主控计算平台）展示页 — 参考雷达/相机页风格：
 * 参数与介绍置于上方，中央展示主板图片（不渲染 3D 模型）。
 * 型号不做手动选择，直接读取 robot_config device.machine.type。
 */
export function BoardPage() {
  const robotConfig = useWizardStore((s) => s.robotConfig);
  const lang = useLangStore((s) => s.lang);
  const t = useT();
  const reduced = prefersReducedMotion();

  const machineType = robotConfig?.device?.machine?.type ?? "";
  const board = BOARDS[machineType] ?? DEFAULT_BOARD;

  return (
    <div className="h-full flex flex-col relative min-h-0">
      {/* 顶部提示 + 参数/简介 — 置于图片上方 */}
      <div className="flex-shrink-0 pt-6 pb-2 px-24 z-10">
        <p className="text-center font-misans text-base md:text-lg text-white">
          {t("boardPrompt")}
        </p>

        <motion.div
          key={board.name}
          initial={reduced ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 flex flex-col items-center text-center"
        >
          <p className="text-xs text-text-secondary/80 tracking-[0.3em]">
            {t("boardEyebrow")} · {lang === "zh" ? board.heroLabel.zh : board.heroLabel.en}
          </p>
          <p className="mt-2 font-misans text-3xl md:text-[40px] text-accent leading-none">
            {board.heroValue}
          </p>
          <p className="mt-3 font-misans text-base md:text-lg text-white">
            {board.name}
          </p>
          <p className="mt-2 text-sm text-text-secondary max-w-xl">
            {lang === "zh" ? board.description.zh : board.description.en}
          </p>

          {/* 次要参数行 */}
          <div className="mt-4 flex items-center gap-8">
            {board.specs.map((spec) => (
              <div key={spec.value} className="flex flex-col items-center gap-1">
                <span className="text-[10px] text-text-tertiary tracking-wider">
                  {lang === "zh" ? spec.zh : spec.en}
                </span>
                <span className="text-xs font-medium text-text-primary font-mono">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* 主板图片 — 居中展示 */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-24 pb-8">
        <motion.img
          key={board.image}
          src={board.image}
          alt={board.name}
          initial={reduced ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-full max-h-full object-contain select-none pointer-events-none"
          style={{
            filter: "drop-shadow(0 20px 60px rgba(0, 0, 0, 0.6))",
            // 径向遮罩 — 将素材自带背景边缘融入页面黑底
            maskImage:
              "radial-gradient(80% 80% at 50% 50%, #000 45%, transparent 92%)",
            WebkitMaskImage:
              "radial-gradient(80% 80% at 50% 50%, #000 45%, transparent 92%)",
          }}
          draggable={false}
        />
      </div>
    </div>
  );
}
