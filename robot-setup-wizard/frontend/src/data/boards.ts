/** 主板（主控计算平台）展示数据 — 按 robot_config device.machine.type 匹配 */

export interface BoardSpec {
  zh: string;
  en: string;
  value: string;
}

export interface BoardInfo {
  name: string;
  /** 橙色突出参数值 */
  heroValue: string;
  heroLabel: { zh: string; en: string };
  description: { zh: string; en: string };
  specs: BoardSpec[];
  image: string;
}

export const BOARDS: Record<string, BoardInfo> = {
  OrinNano: {
    name: "NVIDIA Jetson Orin Nano",
    heroValue: "40 TOPS",
    heroLabel: { zh: "AI 算力", en: "AI Performance" },
    description: {
      zh: "面向具身智能的边缘 AI 计算平台，实时运行 ROS2、视觉感知与语音交互模型。",
      en: "Edge AI platform for embodied intelligence, running ROS2, vision and voice models in real time.",
    },
    specs: [
      { zh: "处理器", en: "CPU", value: "6-core Cortex-A78AE" },
      { zh: "图形核心", en: "GPU", value: "1024-core Ampere" },
      { zh: "内存", en: "Memory", value: "8GB LPDDR5" },
    ],
    image: "/boards/orin_nano.jpg",
  },
  OrinNx: {
    name: "NVIDIA Jetson Orin NX",
    heroValue: "100 TOPS",
    heroLabel: { zh: "AI 算力", en: "AI Performance" },
    description: {
      zh: "高性能边缘 AI 模组，支持多路相机与激光雷达融合感知及大模型端侧推理。",
      en: "High-performance edge AI module for multi-camera & LiDAR fusion and on-device LLM inference.",
    },
    specs: [
      { zh: "处理器", en: "CPU", value: "8-core Cortex-A78AE" },
      { zh: "图形核心", en: "GPU", value: "1024-core Ampere" },
      { zh: "内存", en: "Memory", value: "16GB LPDDR5" },
    ],
    // Jetson 系列载板外观相近，暂复用 Orin Nano 素材
    image: "/boards/orin_nano.jpg",
  },
  RaspberryPi5: {
    name: "Raspberry Pi 5",
    heroValue: "2.4 GHz",
    heroLabel: { zh: "主频", en: "Clock Speed" },
    description: {
      zh: "通用型单板计算机，生态成熟，适合轻量级 ROS2 应用与教学科研场景。",
      en: "General-purpose SBC with a mature ecosystem, ideal for lightweight ROS2 apps and research.",
    },
    specs: [
      { zh: "处理器", en: "CPU", value: "4-core Cortex-A76" },
      { zh: "图形核心", en: "GPU", value: "VideoCore VII" },
      { zh: "内存", en: "Memory", value: "8GB LPDDR4X" },
    ],
    image: "/boards/pi5.png",
  },
  RDKX5: {
    name: "D-Robotics RDK X5",
    heroValue: "10 TOPS",
    heroLabel: { zh: "AI 算力", en: "AI Performance" },
    description: {
      zh: "国产机器人开发者平台，端侧推理低时延，功耗表现优异。",
      en: "Domestic robotics developer platform with low-latency edge inference and excellent efficiency.",
    },
    specs: [
      { zh: "处理器", en: "CPU", value: "8-core Cortex-A55" },
      { zh: "智能加速", en: "BPU", value: "10 TOPS" },
      { zh: "内存", en: "Memory", value: "8GB LPDDR5" },
    ],
    image: "/boards/rdkx5.png",
  },
};

export const DEFAULT_BOARD = BOARDS.OrinNano;
