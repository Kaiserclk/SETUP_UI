import { create } from "zustand";

/** 界面语言 */
export type Lang = "zh" | "en";

/** 界面文案 — 中英文对照（设备数据类文案来自后端，不在此列） */
export const messages = {
  zh: {
    welcomeSubtitle: "高性能具身智能ros2机器人",
    welcomeHint: "欢迎使用{name},请按照提示完成机器人的初始化配置",
    navLidar: "雷达",
    navCamera: "相机",
    navVoice: "语音模块",
    navBoard: "控制板",
    navConfirm: "确认配置",
    controlBoardPrompt: "底盘控制外设",
    controlBoardEyebrow: "控制板 BASE BOARD",
    selectLidar: "请选择您的激光雷达型号",
    selectCamera: "请选择您的相机型号",
    selectVoice: "语音功能外设",
    lidarEyebrow: "激光雷达 LIDAR",
    cameraEyebrow: "相机 CAMERA",
    voiceEyebrow: "语音模块 VOICE",
    detect: "检测设备连接",
    detectSoon: "连接检测功能即将上线，敬请期待",
    lidar: "激光雷达",
    camera: "相机",
    confirmSave: "确认并保存",
    saving: "正在保存配置...",
    saved: "配置已保存",
    enterSystem: "进入机器人系统",
    loading: "正在加载设备信息...",
  },
  en: {
    welcomeSubtitle: "High-Performance Embodied ROS2 Robot",
    welcomeHint: "Welcome to {name}, please follow the prompts to complete the robot's initial setup",
    navLidar: "LiDAR",
    navCamera: "Camera",
    navVoice: "Voice Module",
    navBoard: "Base Board",
    navConfirm: "Confirm",
    controlBoardPrompt: "Chassis control peripherals",
    controlBoardEyebrow: "BASE BOARD",
    selectLidar: "Please select your LiDAR model",
    selectCamera: "Please select your camera model",
    selectVoice: "Voice function peripherals",
    lidarEyebrow: "LIDAR",
    cameraEyebrow: "CAMERA",
    voiceEyebrow: "VOICE MODULE",
    detect: "Detect Connection",
    detectSoon: "Connection detection coming soon",
    lidar: "LiDAR",
    camera: "Camera",
    confirmSave: "Confirm & Save",
    saving: "Saving configuration...",
    saved: "Configuration Saved",
    enterSystem: "Enter Robot System",
    loading: "Loading device info...",
  },
} as const;

export type MessageKey = keyof (typeof messages)["zh"];

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLangStore = create<LangState>((set) => ({
  lang: "zh",
  setLang: (lang) => set({ lang }),
}));

/** 获取当前语言的翻译函数 */
export function useT() {
  const lang = useLangStore((s) => s.lang);
  return (key: MessageKey) => messages[lang][key];
}
