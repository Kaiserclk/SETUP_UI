import { DeviceShowcase } from "@/components/DeviceShowcase";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { useWizardStore } from "@/store/wizardStore";
import { useT } from "@/i18n";

export function VoicePage() {
  const devices = useWizardStore((s) => s.devices);
  const selectedId = useWizardStore((s) => s.selectedVoiceId);
  const selectVoice = useWizardStore((s) => s.selectVoice);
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

  if (!devices || devices.voices.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <ErrorDisplay
          title="暂无可用语音模块"
          message="未检测到可配置的语音模块设备"
        />
      </div>
    );
  }

  return (
    <div className="h-full min-h-0">
      <DeviceShowcase
        devices={devices.voices}
        selectedId={selectedId ?? devices.voices[0].id}
        onSelect={selectVoice}
        eyebrow={t("voiceEyebrow")}
        prompt={t("selectVoice")}
        cameraElevation={0.55}
      />
    </div>
  );
}
