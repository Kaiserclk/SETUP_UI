import { motion } from "framer-motion";
import { useWizardStore } from "@/store/wizardStore";
import { useT } from "@/i18n";
import { prefersReducedMotion } from "@/utils/performance";
import type { WizardStep } from "@/types";

/** 侧边导航节点定义（与 SU7 官网 HUD 风格一致，标签随语言切换） */
const NAV_NODES: { step: WizardStep; labelKey: "welcome" | "navLidar" | "navCamera" | "navBoard" | "navVoice" | "navConfirm" }[] = [
  { step: "WELCOME", labelKey: "welcome" },
  { step: "LIDAR_SELECTION", labelKey: "navLidar" },
  { step: "CAMERA_SELECTION", labelKey: "navCamera" },
  { step: "BASE_BOARD", labelKey: "navBoard" },
  { step: "VOICE_SELECTION", labelKey: "navVoice" },
  { step: "CONFIRM", labelKey: "navConfirm" },
];

/** 节点状态过渡 — 平滑、克制，无弹跳 */
const NODE_TRANSITION = { duration: 0.4, ease: [0.25, 1, 0.5, 1] as const };

/**
 * 右侧垂直导航 — 1px 细线 + 圆点节点
 * 选中节点：橙黄色细圆环 + 同色实心中心点（同心圆标记）+ 放大白色标签
 * 普通节点：10px 白色实心圆点 + 浅灰标签（标签位于圆点左侧）
 */
export function SideNav() {
  const step = useWizardStore((s) => s.step);
  const selectedLidarId = useWizardStore((s) => s.selectedLidarId);
  const setStep = useWizardStore((s) => s.setStep);
  const t = useT();
  const reduced = prefersReducedMotion();

  /** 点击节点跳转 — 雷达未选择时仅禁止跳过雷达步骤（雷达页及之前的节点仍可点击） */
  const handleClick = (target: WizardStep) => {
    if (target === step) return;
    const currentIdx = NAV_NODES.findIndex((n) => n.step === step);
    const targetIdx = NAV_NODES.findIndex((n) => n.step === target);
    const lidarIdx = NAV_NODES.findIndex((n) => n.step === "LIDAR_SELECTION");
    if (!selectedLidarId && targetIdx > lidarIdx) return;
    setStep(target, targetIdx > currentIdx ? "forward" : "backward");
  };

  return (
    <nav
      className="fixed right-[30px] top-0 bottom-0 z-20 flex flex-col justify-center pointer-events-none"
      aria-label="章节导航"
    >
      {/* 垂直主线 — 从顶部导航区域贯穿到接近底部，两端轻微淡出 */}
      <div
        className="absolute w-px"
        style={{
          top: "96px",
          bottom: "32px",
          right: "4.5px",
          background:
            "linear-gradient(to bottom, transparent 0%, rgba(255, 255, 255, 0.15) 8%, rgba(255, 255, 255, 0.15) 92%, transparent 100%)",
        }}
      />

      <div className="relative flex flex-col gap-14">
        {NAV_NODES.map(({ step: nodeStep, labelKey }) => {
          const isActive = step === nodeStep;
          const label = labelKey === "welcome" ? "welcome" : t(labelKey);
          return (
            <button
              key={nodeStep}
              type="button"
              onClick={() => handleClick(nodeStep)}
              aria-current={isActive ? "step" : undefined}
              className="pointer-events-auto group flex items-center justify-end bg-transparent border-0 p-0 cursor-pointer"
            >
              {/* 标签 — 位于圆点左侧，选中时放大提亮 */}
              <motion.span
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.55 }}
                transition={NODE_TRANSITION}
                className={`
                  mr-3 tracking-[0.2em] whitespace-nowrap transition-all duration-300 ease-out
                  ${isActive ? "text-sm font-medium text-white" : "text-xs text-white/40 group-hover:text-white/65"}
                `}
              >
                {label}
              </motion.span>

              {/* 节点圆点 — 与垂直主线重合 */}
              <span className="relative flex items-center justify-center w-[10px] h-[10px]">
                {/* 橙黄色细圆环 — 外径 16px，仅选中时出现，平滑淡入淡出 */}
                <motion.span
                  initial={false}
                  animate={{
                    opacity: isActive ? 1 : 0,
                    scale: isActive ? 1 : reduced ? 1 : 0.5,
                  }}
                  transition={NODE_TRANSITION}
                  className="absolute -inset-[3px] rounded-full border-[1.5px] border-[#f5a623]"
                  style={isActive ? { boxShadow: "0 0 12px rgba(245, 166, 35, 0.3)" } : undefined}
                />
                {/* 中心点 — 选中时橙黄实心 6px，未选中时 10px 白色实心 */}
                <motion.span
                  initial={false}
                  animate={{
                    scale: isActive ? 0.6 : 1,
                    backgroundColor: isActive ? "#f5a623" : "#ffffff",
                    opacity: isActive ? 1 : 0.8,
                  }}
                  transition={NODE_TRANSITION}
                  className="w-full h-full rounded-full"
                />
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
