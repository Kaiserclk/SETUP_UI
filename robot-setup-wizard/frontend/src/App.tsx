import { useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useWizardStore, STEP_ORDER } from "@/store/wizardStore";
import { api } from "@/utils/api";
import { useT } from "@/i18n";
import { prefersReducedMotion } from "@/utils/performance";
import { SideNav } from "@/components/SideNav";
import { FullScreenLoader } from "@/components/LoadingSpinner";
import { ErrorDisplay } from "@/components/ErrorDisplay";

import { WelcomePage } from "@/pages/WelcomePage";
import { LidarPage } from "@/pages/LidarPage";
import { CameraPage } from "@/pages/CameraPage";
import { BoardPage } from "@/pages/BoardPage";
import { BaseBoardPage } from "@/pages/BaseBoardPage";
import { VoicePage } from "@/pages/VoicePage";
import { ConfirmPage } from "@/pages/ConfirmPage";
import { CompletePage } from "@/pages/CompletePage";

import type { WizardStep } from "@/types";

/** 页面切换动画参数 */
const PAGE_TRANSITION = 0.5; // 秒
const SLIDE_DISTANCE = 60; // 像素

const pageVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? SLIDE_DISTANCE : -SLIDE_DISTANCE,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -SLIDE_DISTANCE : SLIDE_DISTANCE,
    opacity: 0,
  }),
};

/** 渲染当前步骤对应的页面 */
function renderStep(step: WizardStep) {
  switch (step) {
    case "WELCOME":
      return <WelcomePage />;
    case "LIDAR_SELECTION":
      return <LidarPage />;
    case "CAMERA_SELECTION":
      return <CameraPage />;
    case "MACHINE":
      return <BoardPage />;
    case "BASE_BOARD":
      return <BaseBoardPage />;
    case "VOICE_SELECTION":
      return <VoicePage />;
    case "CONFIRM":
      return <ConfirmPage />;
    case "COMPLETE":
      return <CompletePage />;
    default:
      return <WelcomePage />;
  }
}

function App() {
  const step = useWizardStore((s) => s.step);
  const direction = useWizardStore((s) => s.direction);
  const next = useWizardStore((s) => s.next);
  const prev = useWizardStore((s) => s.prev);
  const dataLoaded = useWizardStore((s) => s.dataLoaded);
  const loading = useWizardStore((s) => s.loading);
  const error = useWizardStore((s) => s.error);
  const setDevices = useWizardStore((s) => s.setDevices);
  const setRobotConfig = useWizardStore((s) => s.setRobotConfig);
  const setRobotType = useWizardStore((s) => s.setRobotType);
  const setInitialized = useWizardStore((s) => s.setInitialized);
  const setDataLoaded = useWizardStore((s) => s.setDataLoaded);
  const setError = useWizardStore((s) => s.setError);
  const setLoading = useWizardStore((s) => s.setLoading);
  const selectedLidarId = useWizardStore((s) => s.selectedLidarId);
  const t = useT();

  const reduced = prefersReducedMotion();

  /** 初始数据加载 */
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [status, devices, config, robotInfo] = await Promise.all([
        api.getStatus(),
        api.getDevices(),
        api.getConfig(),
        api.getRobotInfo(),
      ]);

      setDevices(devices);
      setRobotConfig(config);
      setRobotType(robotInfo.robotType);
      setInitialized(status.initialized);

      // 如果已经初始化过，直接跳到完成页
      if (status.initialized) {
        useWizardStore.setState({ step: "COMPLETE" });
      }

      setDataLoaded(true);
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? (err as { message: string }).message
          : "数据加载失败";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [
    setLoading,
    setError,
    setDevices,
    setRobotConfig,
    setRobotType,
    setInitialized,
    setDataLoaded,
  ]);

  useEffect(() => {
    if (!dataLoaded) {
      loadData();
    }
  }, [dataLoaded, loadData]);

  /** 键盘导航 */
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // 忽略输入框中的键盘事件
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      const currentIdx = STEP_ORDER.indexOf(step);
      if (currentIdx < 0) return;

      if (e.key === "ArrowRight" || e.key === "Enter") {
        // CONFIRM 页由页面自身处理 Enter / →（保存并前进）
        if (step === "CONFIRM") return;
        // LIDAR_SELECTION 页需要选中后才能下一步
        if (step === "LIDAR_SELECTION" && !selectedLidarId) return;
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [step, next, prev, selectedLidarId]);

  // 初始加载中
  if (loading && !dataLoaded) {
    return (
      <div className="h-screen w-screen bg-bg-base flex items-center justify-center">
        <FullScreenLoader label={t("loading")} />
      </div>
    );
  }

  // 加载失败
  if (error && !dataLoaded) {
    return (
      <div className="h-screen w-screen bg-bg-base flex items-center justify-center px-8">
        <ErrorDisplay
          title="无法连接机器人配置服务"
          message={error}
          onRetry={loadData}
          retryLabel="重新连接"
        />
      </div>
    );
  }

  const directionValue = direction === "forward" ? 1 : -1;

  return (
    <div className="h-screen w-screen flex flex-col bg-bg-base overflow-hidden">
      {/* 背景装饰 */}
      <div className="fixed inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="fixed inset-0 bg-radial-glow pointer-events-none" />

      {/* 右侧垂直导航 */}
      <SideNav />

      {/* 主内容区 */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait" custom={directionValue}>
          <motion.div
            key={step}
            custom={directionValue}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: reduced ? 0.01 : PAGE_TRANSITION,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-0 h-full"
          >
            {renderStep(step)}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
