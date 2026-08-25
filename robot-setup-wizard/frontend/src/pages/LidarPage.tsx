import { DeviceShowcase } from "@/components/DeviceShowcase";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { useWizardStore } from "@/store/wizardStore";
import { useT } from "@/i18n";

export function LidarPage() {
  const devices = useWizardStore((s) => s.devices);
  const selectedId = useWizardStore((s) => s.selectedLidarId);
  const selectLidar = useWizardStore((s) => s.selectLidar);
  const error = useWizardStore((s) => s.error);
  const t = useT();

  if (error && !devices) {
    return (
      <div className="h-full flex items-center justify-center">
        <ErrorDisplay
          title="无法加载设备列表"
          message={error}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  if (!devices || devices.lidars.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <ErrorDisplay
          title="暂无可用雷达"
          message="未检测到可配置的激光雷达设备"
        />
      </div>
    );
  }

  return (
    <div className="h-full min-h-0">
      <DeviceShowcase
        devices={devices.lidars}
        selectedId={selectedId}
        onSelect={selectLidar}
        eyebrow={t("lidarEyebrow")}
        prompt={t("selectLidar")}
        fitMargin={1.8}
        cameraElevation={0.55}
      />
    </div>
  );
}
