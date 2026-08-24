import { motion } from "framer-motion";
import { prefersReducedMotion } from "@/utils/performance";

interface LoadingSpinnerProps {
  size?: number;
  label?: string;
}

export function LoadingSpinner({ size = 40, label }: LoadingSpinnerProps) {
  const reduced = prefersReducedMotion();
  return (
    <div className="flex flex-col items-center gap-3">
      <motion.div
        animate={reduced ? undefined : { rotate: 360 }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: "linear",
        }}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          border: "2px solid rgba(245, 166, 35, 0.2)",
          borderTopColor: "#f5a623",
        }}
      />
      {label && <span className="text-sm text-text-secondary">{label}</span>}
    </div>
  );
}

/** 全屏 Loading 遮罩 */
export function FullScreenLoader({ label = "加载中..." }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg-base/80 backdrop-blur-sm">
      <LoadingSpinner size={48} label={label} />
    </div>
  );
}
