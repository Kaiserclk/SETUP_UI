/** 设备规格项（中英文） */
export interface LText {
  zh: string;
  en: string;
}

/** 设备规格项 */
export interface DeviceSpec {
  label: LText;
  value: LText;
}

/** 设备模型（雷达 / 相机 / 语音模块 / 控制板通用） */
export interface Device {
  id: string;
  name: LText;
  brand: LText;
  description: LText;
  modelPath: string;
  previewPath?: string;
  port: string;
  specs: DeviceSpec[];
}

/** /api/devices 返回结构 */
export interface DevicesResponse {
  lidars: Device[];
  cameras: Device[];
  voices: Device[];
  boards: Device[];
}

/** /api/config 返回结构 */
export interface RobotConfig {
  ROBOT_TYPE: string;
  FIRST_SETUP: string;
  language: string;
  device: {
    machine?: {
      type: string;
      type_list: string[];
    };
    lidar: DeviceConfig;
    camera: DeviceConfig;
    voice_moudle?: {
      type?: string;
      port?: string;
    };
    base_board?: {
      type?: string;
      port?: string;
    };
  };
  System_Image_Version: string;
  [key: string]: unknown;
}

interface DeviceConfig {
  type: string;
  type_list: string[];
  port: string;
  port_list: Record<string, string>;
}

/** /api/status 返回结构 */
export interface StatusResponse {
  initialized: boolean;
}

/** 向导步骤 */
export type WizardStep =
  | "WELCOME"
  | "LIDAR_SELECTION"
  | "CAMERA_SELECTION"
  | "BASE_BOARD"
  | "VOICE_SELECTION"
  | "CONFIRM"
  | "SAVING"
  | "COMPLETE";

/** 页面切换方向 */
export type TransitionDirection = "forward" | "backward";

/** 保存配置请求体 */
export interface SaveConfigRequest {
  lidar?: { id: string };
  camera?: { id: string };
  voice?: { id: string };
}

/** API 统一错误 */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
