import { DeviceShowcase } from "@/components/DeviceShowcase";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { useWizardStore } from "@/store/wizardStore";
import { useT } from "@/i18n";

export function CameraPage() {
  const devices = useWizardStore((s) => s.devices);
  const selectedId = useWizardStore((s) => s.selectedCameraId);
  const selectCamera = useWizardStore((s) => s.selectCamera);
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

  if (!devices || devices.cameras.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <ErrorDisplay
          title="暂无可用相机"
          message="未检测到可配置的相机设备"
        />
      </div>
    );
  }

  return (
    <div className="h-full min-h-0">
      <DeviceShowcase
        devices={devices.cameras}
        selectedId={selectedId}
        onSelect={selectCamera}
        eyebrow={t("cameraEyebrow")}
        prompt={t("selectCamera")}
        fitMargin={1.8}
        cameraElevation={-0.35}
        maxPolarAngle={Math.PI / 1.5}
      />
    </div>
  );
}
