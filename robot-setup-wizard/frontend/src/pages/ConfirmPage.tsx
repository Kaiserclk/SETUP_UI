import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { useWizardStore } from "@/store/wizardStore";
import { api } from "@/utils/api";
import { useT, useLangStore } from "@/i18n";
import { prefersReducedMotion } from "@/utils/performance";
import type { Device, ApiError } from "@/types";

/** 设备摘要卡片 */
function DeviceSummary({
  label,
  device,
  icon,
  index,
}: {
  label: string;
  device: Device | null;
  icon: "lidar" | "camera";
  index: number;
}) {
  const reduced = prefersReducedMotion();
  const lang = useLangStore((s) => s.lang);

  const icons = {
    lidar: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    camera: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 7l2-3h4l2 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  };

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.15, ease: [0.16, 1, 0.3, 1] }}
      className="glass-panel p-5 rounded-2xl"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
          {icons[icon]}
        </div>
        <div>
          <p className="text-xs text-text-tertiary uppercase tracking-wider">{label}</p>
          {device && (
            <p className="text-sm font-semibold text-text-primary">{device.name[lang]}</p>
          )}
        </div>
      </div>
      {device && (
        <>
          <p className="text-xs text-text-secondary mb-3">{device.brand[lang]}</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {device.specs.slice(0, 4).map((spec) => (
              <div key={spec.label.zh}>
                <span className="text-[10px] text-text-tertiary">{spec.label[lang]}</span>
                <span className="text-xs font-medium text-text-secondary block">
                  {spec.value[lang]}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}

export function ConfirmPage() {
  const devices = useWizardStore((s) => s.devices);
  const selectedLidarId = useWizardStore((s) => s.selectedLidarId);
  const selectedCameraId = useWizardStore((s) => s.selectedCameraId);
  const selectedVoiceId = useWizardStore((s) => s.selectedVoiceId);
  const setStep = useWizardStore((s) => s.setStep);
  const setInitialized = useWizardStore((s) => s.setInitialized);
  const t = useT();

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedLidar = devices?.lidars.find((d) => d.id === selectedLidarId) ?? null;
  const selectedCamera = devices?.cameras.find((d) => d.id === selectedCameraId) ?? null;
  const selectedVoice =
    devices?.voices.find((d) => d.id === selectedVoiceId) ?? devices?.voices[0] ?? null;

  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await api.saveConfig({
        lidar: selectedLidarId ? { id: selectedLidarId } : undefined,
        camera: selectedCameraId ? { id: selectedCameraId } : undefined,
        voice: selectedVoice ? { id: selectedVoice.id } : undefined,
      });
      setInitialized(true);
      setStep("COMPLETE", "forward");
    } catch (err) {
      const apiErr = err as ApiError;
      setSaveError(
        apiErr.status === 0
          ? "无法连接机器人配置服务，请检查网络连接"
          : "配置保存失败，请检查机器人系统存储空间或网络状态。",
      );
    } finally {
      setSaving(false);
    }
  }, [
    saving,
    selectedLidarId,
    selectedCameraId,
    selectedVoice,
    setInitialized,
    setStep,
  ]);

  /** 键盘保存 — Enter / → 确认并保存 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (e.key === "Enter" || e.key === "ArrowRight") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSave]);

  return (
    <div className="h-full flex flex-col px-8 py-6 gap-6 min-h-0">
      {/* 错误提示 */}
      <AnimatePresence>
        {saveError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex-shrink-0"
          >
            <ErrorDisplay
              title="保存失败"
              message={saveError}
              onRetry={handleSave}
              retryLabel="重试保存"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 配置摘要 — 仅显示雷达与相机 */}
      <div className="flex-1 flex flex-col items-center justify-center min-h-0 overflow-y-auto">
        <div className="w-full max-w-2xl space-y-4">
          {/* 雷达 */}
          {selectedLidar && (
            <DeviceSummary label={t("lidar")} device={selectedLidar} icon="lidar" index={0} />
          )}

          {/* 相机 */}
          {selectedCamera && (
            <DeviceSummary label={t("camera")} device={selectedCamera} icon="camera" index={1} />
          )}
        </div>
      </div>

      {/* 底部提示 — 键盘保存 */}
      <div className="flex-shrink-0 flex items-center justify-center min-h-[32px]">
        {saving ? (
          <LoadingSpinner label={t("saving")} />
        ) : (
          <div className="flex items-center gap-2 text-text-tertiary">
            <kbd className="px-2 py-1 text-xs rounded border border-border-subtle bg-bg-elevated font-mono">
              Enter
            </kbd>
            <span className="text-xs">/</span>
            <kbd className="px-2 py-1 text-xs rounded border border-border-subtle bg-bg-elevated font-mono">
              →
            </kbd>
            <span className="text-xs">{t("confirmSave")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
