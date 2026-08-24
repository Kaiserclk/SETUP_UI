import { create } from "zustand";
import type {
  WizardStep,
  TransitionDirection,
  DevicesResponse,
  RobotConfig,
} from "@/types";

/** 向导步骤顺序（不含 WELCOME / SAVING） */
export const STEP_ORDER: WizardStep[] = [
  "WELCOME",
  "LIDAR_SELECTION",
  "CAMERA_SELECTION",
  "MACHINE",
  "BASE_BOARD",
  "VOICE_SELECTION",
  "CONFIRM",
  "COMPLETE",
];

/** 带进度的步骤（用于显示 Step X/Y） */
export const PROGRESS_STEPS: WizardStep[] = [
  "LIDAR_SELECTION",
  "CAMERA_SELECTION",
  "BASE_BOARD",
  "VOICE_SELECTION",
  "CONFIRM",
  "COMPLETE",
];

interface WizardState {
  // --- 状态 ---
  step: WizardStep;
  direction: TransitionDirection;
  devices: DevicesResponse | null;
  robotConfig: RobotConfig | null;
  robotType: string;
  selectedLidarId: string | null;
  selectedCameraId: string | null;
  selectedVoiceId: string | null;
  hoveredDeviceId: string | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  dataLoaded: boolean;

  // --- Actions ---
  setStep: (step: WizardStep, direction?: TransitionDirection) => void;
  setDevices: (devices: DevicesResponse) => void;
  setRobotConfig: (config: RobotConfig) => void;
  setRobotType: (type: string) => void;
  selectLidar: (id: string) => void;
  selectCamera: (id: string) => void;
  selectVoice: (id: string) => void;
  setHoveredDevice: (id: string | null) => void;
  setInitialized: (val: boolean) => void;
  setLoading: (val: boolean) => void;
  setError: (err: string | null) => void;
  setDataLoaded: (val: boolean) => void;
  next: () => void;
  prev: () => void;
  reset: () => void;
}

export const useWizardStore = create<WizardState>((set, get) => ({
  step: "WELCOME",
  direction: "forward",
  devices: null,
  robotConfig: null,
  robotType: "ROSMASTER M1Pro",
  selectedLidarId: null,
  selectedCameraId: null,
  selectedVoiceId: null,
  hoveredDeviceId: null,
  initialized: false,
  loading: false,
  error: null,
  dataLoaded: false,

  setStep: (step, direction = "forward") => set({ step, direction }),

  setDevices: (devices) => set({ devices }),

  setRobotConfig: (config) =>
    set({
      robotConfig: config,
      selectedLidarId: config.device?.lidar?.type ?? null,
      selectedCameraId: config.device?.camera?.type ?? null,
      selectedVoiceId: config.device?.voice_moudle?.type ?? null,
    }),

  setRobotType: (type) => set({ robotType: type }),

  selectLidar: (id) => set({ selectedLidarId: id }),
  selectCamera: (id) => set({ selectedCameraId: id }),
  selectVoice: (id) => set({ selectedVoiceId: id }),

  setHoveredDevice: (id) => set({ hoveredDeviceId: id }),

  setInitialized: (val) => set({ initialized: val }),
  setLoading: (val) => set({ loading: val }),
  setError: (err) => set({ error: err }),
  setDataLoaded: (val) => set({ dataLoaded: val }),

  next: () => {
    const { step } = get();
    const idx = STEP_ORDER.indexOf(step);
    if (idx >= 0 && idx < STEP_ORDER.length - 1) {
      set({ step: STEP_ORDER[idx + 1], direction: "forward" });
    }
  },

  prev: () => {
    const { step } = get();
    const idx = STEP_ORDER.indexOf(step);
    if (idx > 0) {
      set({ step: STEP_ORDER[idx - 1], direction: "backward" });
    }
  },

  reset: () =>
    set({
      step: "WELCOME",
      direction: "forward",
      selectedLidarId: null,
      selectedCameraId: null,
      selectedVoiceId: null,
      hoveredDeviceId: null,
      error: null,
      loading: false,
    }),
}));
