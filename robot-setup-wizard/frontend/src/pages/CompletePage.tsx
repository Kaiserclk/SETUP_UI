import { motion } from "framer-motion";
import { RobotPlaceholder } from "@/components/RobotPlaceholder";
import { useWizardStore } from "@/store/wizardStore";
import { useT, useLangStore } from "@/i18n";
import { prefersReducedMotion } from "@/utils/performance";

export function CompletePage() {
  const selectedLidarId = useWizardStore((s) => s.selectedLidarId);
  const selectedCameraId = useWizardStore((s) => s.selectedCameraId);
  const devices = useWizardStore((s) => s.devices);
  const reset = useWizardStore((s) => s.reset);
  const reduced = prefersReducedMotion();
  const t = useT();
  const lang = useLangStore((s) => s.lang);

  const selectedLidar = devices?.lidars.find((d) => d.id === selectedLidarId);
  const selectedCamera = devices?.cameras.find((d) => d.id === selectedCameraId);

  return (
    <div className="h-full flex flex-col items-center justify-center px-8 relative overflow-hidden">
      {/* 背景装饰 */}
      <div
 className="absolute inset-0 pointer-events-none"
 style={{
          background:
            "radial-gradient(ellipse at center, rgba(34, 197, 94, 0.08) 0%, transparent 70%)",
        }}
      />

      {/* 成功图标 */}
      <motion.div
        initial={reduced ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: "spring",
          stiffness: 200,
          damping: 15,
          delay: 0.2,
        }}
        className="absolute top-12 left-1/2 -translate-x-1/2 z-20"
      >
        <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center glow-success">
          <motion.svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            fill="none"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.5, ease: "easeOut" }}
          >
            <motion.path
              d="M8 16L14 22L24 10"
              stroke="#22c55e"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        </div>
      </motion.div>

      {/* 3D 模型 — 成功动画 */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 40, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 1.2,
          ease: [0.16, 1, 0.3, 1],
          delay: 0.1,
        }}
        className="w-full max-w-md h-56 mt-8"
      >
        <RobotPlaceholder className="w-full h-full" />
      </motion.div>

      {/* 标题 */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="text-center mt-6"
      >
        <motion.div
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.7 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 border border-success/30 mb-4"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-success" />
          <span className="text-xs font-medium text-success">{t("saved")}</span>
        </motion.div>
      </motion.div>

      {/* 配置摘要 */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="mt-6 flex items-center gap-3 text-sm text-text-tertiary"
      >
        {selectedLidar && <span>{selectedLidar.name[lang]}</span>}
        {selectedLidar && selectedCamera && (
          <span className="text-border-strong">·</span>
        )}
        {selectedCamera && <span>{selectedCamera.name[lang]}</span>}
      </motion.div>

      {/* 按钮 */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="mt-10"
      >
        <motion.button
          type="button"
          onClick={() => {
            // 在真实部署中可以跳转到机器人系统主页
            reset();
          }}
          whileHover={reduced ? undefined : { scale: 1.03 }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          className="btn-primary text-base px-10 py-3.5"
        >
          {t("enterSystem")}
        </motion.button>
      </motion.div>
    </div>
  );
}
