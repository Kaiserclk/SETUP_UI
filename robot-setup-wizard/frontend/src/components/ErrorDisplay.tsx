import { motion } from "framer-motion";
import { prefersReducedMotion } from "@/utils/performance";

interface ErrorDisplayProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorDisplay({
  title = "出错了",
  message,
  onRetry,
  retryLabel = "重试",
}: ErrorDisplayProps) {
  const reduced = prefersReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="glass-panel p-8 rounded-2xl max-w-md mx-auto text-center"
    >
      <div className="flex justify-center mb-4">
        <div className="w-14 h-14 rounded-full bg-warning/10 flex items-center justify-center">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path
              d="M14 4L26 24H2L14 4Z"
              stroke="#f59e0b"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <rect x="13" y="11" width="2" height="6" fill="#f59e0b" rx="1" />
            <circle cx="14" cy="20" r="1" fill="#f59e0b" />
          </svg>
        </div>
      </div>
      <h3 className="text-lg font-semibold text-text-primary mb-2">{title}</h3>
      <p className="text-sm text-text-secondary mb-6">{message}</p>
      {onRetry && (
        <motion.button
          type="button"
          onClick={onRetry}
          whileHover={reduced ? undefined : { scale: 1.02 }}
          whileTap={reduced ? undefined : { scale: 0.98 }}
          className="btn-primary"
        >
          {retryLabel}
        </motion.button>
      )}
    </motion.div>
  );
}
