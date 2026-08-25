import { DeviceShowcase } from "@/components/DeviceShowcase";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { useWizardStore } from "@/store/wizardStore";
import { useT } from "@/i18n";

/**
 * 控制板页 — 无需用户手动选择，
 * 直接读取 robot_config.json 的 device.base_board（按 type / port 匹配设备，缺省取首个）。
 */
export function BaseBoardPage() {
  const devices = useWizardStore((s) => s.devices);
  const robotConfig = useWizardStore((s) => s.robotConfig);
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

  if (!devices || devices.boards.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <ErrorDisplay
          title="暂无可用控制板"
          message="未检测到可配置的控制板设备"
        />
      </div>
    );
  }

  const cfg = robotConfig?.device?.base_board;
  const board =
    devices.boards.find((d) => (cfg?.type && d.id === cfg.type) || (cfg?.port && d.port === cfg.port)) ??
    devices.boards[0];

  return (
    <div className="h-full min-h-0">
      <DeviceShowcase
        devices={[board]}
        selectedId={board.id}
        onSelect={() => {
          /* 控制板无需手动选择 */
        }}
        eyebrow={t("controlBoardEyebrow")}
        prompt={t("controlBoardPrompt")}
        cameraElevation={0.55}
      />
    </div>
  );
}
