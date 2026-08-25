import { motion } from "framer-motion";
import { useWizardStore } from "@/store/wizardStore";
import { useLangStore, useT } from "@/i18n";
import { prefersReducedMotion } from "@/utils/performance";

/** 根据机器人型号选择产品图片（A1 系列 → A1Pro，其余 → M1Pro） */
function robotImageOf(robotType: string): string {
  return /a1/i.test(robotType) ? "/models/ROSMASTERA1PRO.webp" : "/models/ROSMASTERM1PRO.webp";
}

export function WelcomePage() {
  const robotType = useWizardStore((s) => s.robotType);
  const lang = useLangStore((s) => s.lang);
  const setLang = useLangStore((s) => s.setLang);
  const t = useT();
  const reduced = prefersReducedMotion();

  return (
    <div className="h-full flex flex-col items-center px-8 relative overflow-hidden">
      {/* 背景装饰 */}
      <div className="absolute inset-0 bg-radial-glow pointer-events-none" />
      <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />

      {/* 顶部产品标题 — 仅欢迎页展示，保留大量负空间 */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center pt-10 flex-shrink-0"
      >
        <h1 className="font-misans text-4xl md:text-[70px] font-bold text-white uppercase tracking-[0.2em] leading-none">
          {robotType}
        </h1>
        <p className="mt-4 font-misans text-[15px] md:text-[27px] font-semibold text-accent tracking-[0.4em]">
          {t("welcomeSubtitle")}
        </p>
        <p className="mt-3 max-w-3xl text-center font-misans text-[15px] md:text-[14px] font-normal text-text-secondary/80 tracking-[0.2em]">
          {t("welcomeHint").replace("{name}", robotType)}
        </p>
      </motion.div>

      {/* 产品图片 — 透明底渲染图，随机器人型号切换 */}
      <div className="flex-1 w-full min-h-0 max-w-6xl flex items-center justify-center">
        <motion.img
          key={robotImageOf(robotType)}
          src={robotImageOf(robotType)}
          alt={robotType}
          initial={reduced ? false : { opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="h-[80%] w-auto max-w-full object-contain select-none pointer-events-none -mt-12"
          draggable={false}
        />
      </div>

      {/* 底部 — 中英文切换 */}
      <motion.div
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.8 }}
        className="absolute bottom-8 flex items-center gap-4"
      >
        <button
          type="button"
          onClick={() => setLang("en")}
          className={`text-sm tracking-wider transition-colors duration-300 cursor-pointer bg-transparent border-0 p-0 ${
            lang === "en"
              ? "text-white font-medium"
              : "text-text-tertiary hover:text-text-secondary"
          }`}
        >
          English
        </button>
        <span className="w-px h-4 bg-border-medium" />
        <button
          type="button"
          onClick={() => setLang("zh")}
          className={`text-sm tracking-wider transition-colors duration-300 cursor-pointer bg-transparent border-0 p-0 ${
            lang === "zh"
              ? "text-white font-medium"
              : "text-text-tertiary hover:text-text-secondary"
          }`}
        >
          中文
        </button>
      </motion.div>
    </div>
  );
}
