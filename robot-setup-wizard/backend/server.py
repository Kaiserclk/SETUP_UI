"""
Robot Setup Wizard — Backend Server
机器人初始化配置向导后端服务

启动方式:
  python server.py              # 默认 8080 端口
  python server.py --port 80   # 指定端口
  python server.py --host 0.0.0.0 --port 8080
"""

import argparse
import json
import socket
import sys
from pathlib import Path
from typing import Any

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# 路径常量
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
CONFIG_DIR = BASE_DIR / "config"
ASSETS_DIR = BASE_DIR / "assets"
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

ROBOT_CONFIG_PATH = CONFIG_DIR / "robot_config.json"
DEVICES_PATH = CONFIG_DIR / "devices.json"

# ---------------------------------------------------------------------------
# 数据模型
# ---------------------------------------------------------------------------


class DeviceSelection(BaseModel):
    id: str


class SaveConfigRequest(BaseModel):
    lidar: DeviceSelection | None = None
    camera: DeviceSelection | None = None
    voice: DeviceSelection | None = None


# ---------------------------------------------------------------------------
# 工具函数
# ---------------------------------------------------------------------------


def load_json(path: Path) -> dict[str, Any]:
    """安全读取 JSON 文件"""
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"[WARN] 配置文件不存在: {path}")
        return {}
    except json.JSONDecodeError as e:
        print(f"[ERROR] JSON 解析失败: {path}: {e}")
        return {}


def save_json(path: Path, data: dict[str, Any]) -> None:
    """安全写入 JSON 文件"""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".tmp")
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    tmp_path.replace(path)


def get_local_ip() -> str:
    """获取本机局域网 IP 地址"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def find_lidar_port(device_id: str, devices: dict, robot_config: dict) -> str:
    """根据设备 ID 查找端口"""
    port_list = robot_config.get("device", {}).get("lidar", {}).get("port_list", {})
    port = port_list.get(device_id)
    if port:
        return port
    for lidar in devices.get("lidars", []):
        if lidar["id"] == device_id:
            return lidar.get("port", "")
    return ""


def find_camera_port(device_id: str, devices: dict, robot_config: dict) -> str:
    """根据设备 ID 查找端口"""
    port_list = robot_config.get("device", {}).get("camera", {}).get("port_list", {})
    port = port_list.get(device_id)
    if port:
        return port
    for cam in devices.get("cameras", []):
        if cam["id"] == device_id:
            return cam.get("port", "")
    return ""


def find_voice_port(device_id: str, devices: dict) -> str:
    """根据设备 ID 查找语音模块端口"""
    for voice in devices.get("voices", []):
        if voice["id"] == device_id:
            return voice.get("port", "")
    return ""


# ---------------------------------------------------------------------------
# FastAPI 应用
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Robot Setup Wizard API",
    description="机器人首次启动初始化配置服务",
    version="1.0.0",
)

# CORS — 开发模式下允许 Vite dev server 跨域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 静态资源 — GLB 模型文件（使用 /models 路径，避免与 Vite 构建的 /assets 前端资源冲突）
if ASSETS_DIR.exists():
    app.mount("/models", StaticFiles(directory=str(ASSETS_DIR)), name="models")

# 预览图片
PREVIEW_DIR = BASE_DIR.parent / "glb_output"
if PREVIEW_DIR.exists():
    app.mount("/previews", StaticFiles(directory=str(PREVIEW_DIR)), name="previews")


# ---------------------------------------------------------------------------
# API 路由
# ---------------------------------------------------------------------------

@app.get("/api/devices")
async def get_devices():
    """获取可选设备列表"""
    devices = load_json(DEVICES_PATH)
    if not devices:
        raise HTTPException(status_code=500, detail="设备配置文件加载失败")
    return devices


@app.get("/api/config")
async def get_config():
    """获取当前机器人配置"""
    config = load_json(ROBOT_CONFIG_PATH)
    if not config:
        raise HTTPException(status_code=500, detail="机器人配置文件加载失败")
    return config


@app.post("/api/config")
async def save_config(req: SaveConfigRequest):
    """保存机器人配置"""
    config = load_json(ROBOT_CONFIG_PATH)
    if not config:
        config = {}

    devices = load_json(DEVICES_PATH)

    # 更新雷达配置
    if req.lidar:
        lidar_id = req.lidar.id
        lidar_ids = [d["id"] for d in devices.get("lidars", [])]
        if lidar_id not in lidar_ids:
            raise HTTPException(status_code=400, detail=f"未知雷达型号: {lidar_id}")
        config.setdefault("device", {}).setdefault("lidar", {})
        config["device"]["lidar"]["type"] = lidar_id
        port = find_lidar_port(lidar_id, devices, config)
        if port:
            config["device"]["lidar"]["port"] = port

    # 更新相机配置
    if req.camera:
        cam_id = req.camera.id
        cam_ids = [d["id"] for d in devices.get("cameras", [])]
        if cam_id not in cam_ids:
            raise HTTPException(status_code=400, detail=f"未知相机型号: {cam_id}")
        config.setdefault("device", {}).setdefault("camera", {})
        config["device"]["camera"]["type"] = cam_id
        port = find_camera_port(cam_id, devices, config)
        if port:
            config["device"]["camera"]["port"] = port

    # 更新语音模块配置
    if req.voice:
        voice_id = req.voice.id
        voice_ids = [d["id"] for d in devices.get("voices", [])]
        if voice_id not in voice_ids:
            raise HTTPException(status_code=400, detail=f"未知语音模块型号: {voice_id}")
        config.setdefault("device", {}).setdefault("voice_moudle", {})
        config["device"]["voice_moudle"]["type"] = voice_id
        port = find_voice_port(voice_id, devices)
        if port:
            config["device"]["voice_moudle"]["port"] = port

    # 标记为已完成首次设置
    config["FIRST_SETUP"] = "true"

    try:
        save_json(ROBOT_CONFIG_PATH, config)
    except OSError as e:
        raise HTTPException(
            status_code=500,
            detail=f"配置文件写入失败: {e}",
        )

    return {"success": True}


@app.get("/api/status")
async def get_status():
    """检查初始化状态"""
    config = load_json(ROBOT_CONFIG_PATH)
    initialized = config.get("FIRST_SETUP", "false") == "true"
    return {"initialized": initialized}


@app.get("/api/info")
async def get_robot_info():
    """获取机器人基础信息"""
    config = load_json(ROBOT_CONFIG_PATH)
    return {
        "robotType": config.get("ROBOT_TYPE", "ROSMASTER M1Pro"),
        "systemVersion": config.get("System_Image_Version", ""),
        "language": config.get("language", "zh"),
    }


# ---------------------------------------------------------------------------
# 前端静态文件服务 (生产模式)
# ---------------------------------------------------------------------------

if FRONTEND_DIST.exists():
    app.mount(
        "/",
        StaticFiles(directory=str(FRONTEND_DIST), html=True),
        name="frontend",
    )
else:
    @app.get("/")
    async def root():
        return JSONResponse(
            {
                "status": "running",
                "message": "前端尚未构建，请先运行 npm run build",
                "api_docs": "/docs",
                "devices": "/api/devices",
            }
        )


# ---------------------------------------------------------------------------
# 启动入口
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Robot Setup Wizard Server")
    parser.add_argument("--host", default="0.0.0.0", help="监听地址 (默认 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8080, help="监听端口 (默认 8080)")
    args = parser.parse_args()

    local_ip = get_local_ip()
    print("\n" + "=" * 60)
    print("  Robot Setup Wizard — 机器人初始化配置服务")
    print("=" * 60)
    print(f"  监听地址:  {args.host}:{args.port}")
    print(f"  局域网访问: http://{local_ip}:{args.port}")
    if FRONTEND_DIST.exists():
        print(f"  前端状态:  已构建 (dist/)")
    else:
        print(f"  前端状态:  未构建 — 请运行 cd frontend && npm run build")
    print(f"  API 文档:   http://{local_ip}:{args.port}/docs")
    print("=" * 60 + "\n")

    uvicorn.run(
        app,
        host=args.host,
        port=args.port,
        log_level="info",
    )


if __name__ == "__main__":
    main()
