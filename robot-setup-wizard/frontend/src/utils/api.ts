import type { SaveConfigRequest, DevicesResponse, RobotConfig, StatusResponse, ApiError } from "@/types";

const BASE_URL = "";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`${BASE_URL}${url}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) {
      let detail = "请求失败";
      try {
        const body = await res.json();
        detail = body.detail || body.message || detail;
      } catch {
        /* ignore */
      }
      throw { message: detail, status: res.status } as ApiError;
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err && typeof err === "object" && "status" in err) throw err;
    throw {
      message: "无法连接机器人配置服务，请检查网络连接",
      status: 0,
    } as ApiError;
  }
}

export const api = {
  getDevices: () => request<DevicesResponse>("/api/devices"),
  getConfig: () => request<RobotConfig>("/api/config"),
  getStatus: () => request<StatusResponse>("/api/status"),
  getRobotInfo: () =>
    request<{ robotType: string; systemVersion: string; language: string }>("/api/info"),
  saveConfig: (data: SaveConfigRequest) =>
    request<{ success: boolean }>("/api/config", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};
