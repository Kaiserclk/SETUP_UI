# Robot Setup Wizard — 机器人初始化配置向导

机器人产品首次启动欢迎页 / 初始化配置向导。参考 Windows OOBE 和 Apple Setup Assistant 的沉浸式体验，但采用更现代、科技感的视觉风格。

## 功能概览

- 欢迎页 — 产品图片展示 + 品牌入口
- 激光雷达选择 — 3D 模型实时切换 + 设备卡片联动
- 相机选择 — 同雷达页交互逻辑
- 语音模块选择 — 同雷达页交互逻辑
- 控制板展示 — 读取 robot_config 的 base_board，无需手动选择
- 配置确认 — 配置摘要 + 保存
- 初始化完成 — 成功动画

## 技术栈

| 层 | 技术 |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| 3D | Three.js + React Three Fiber + Drei |
| 动画 | Framer Motion |
| 状态 | Zustand |
| 样式 | Tailwind CSS 3 |
| Backend | Python FastAPI + Uvicorn |

## 目录结构

```
robot-setup-wizard/
├── start.sh                    # 一键启动脚本
├── .gitignore
├── README.md
├── backend/
│   ├── server.py               # FastAPI 服务（API + 静态文件）
│   ├── requirements.txt
│   ├── config/
│   │   ├── robot_config.json   # 机器人配置（运行时修改）
│   │   └── devices.json         # 设备选项定义
│   └── assets/                 # GLB 3D 模型文件
│       ├── C1_lidar.glb
│       ├── T-mini_Plus.glb
│       ├── NUWA-HP60C.glb
│       ├── usb_camera.glb
│       ├── VoiceModule.glb
│       └── BaseBoard.glb
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── tailwind.config.js
    ├── index.html
    ├── public/
    │   └── models/             # 开发用 GLB 副本
    └── src/
        ├── App.tsx             # 主应用 + 路由动画
        ├── main.tsx
        ├── index.css           # 全局样式 + Tailwind
        ├── types/index.ts      # TypeScript 类型
        ├── store/wizardStore.ts # Zustand 状态管理
        ├── utils/
        │   ├── api.ts          # API 客户端
        │   └── performance.ts  # 性能检测与降级
        ├── components/
        │   ├── ModelViewer.tsx       # 3D 模型查看器（Canvas + 过渡动画）
        │   ├── DeviceModelStage.tsx  # 设备 3D 展示区
        │   ├── DeviceCard.tsx        # 设备选择卡片
        │   ├── ProgressBar.tsx       # 步骤进度指示
        │   ├── NavButtons.tsx        # 导航按钮
        │   ├── ErrorBoundary.tsx     # 错误边界
        │   ├── ErrorDisplay.tsx      # 错误提示
        │   ├── LoadingSpinner.tsx    # 加载指示器
        │   └── RobotPlaceholder.tsx # 机器人 3D 占位
        └── pages/
            ├── WelcomePage.tsx
            ├── LidarPage.tsx
            ├── CameraPage.tsx
            ├── VoicePage.tsx
            ├── BaseBoardPage.tsx
            ├── ConfirmPage.tsx
            └── CompletePage.tsx
```

## 本地开发

### 前置要求

- Python 3.8+
- Node.js 18+

### 开发模式（热更新）

```bash
# 终端 1 — 后端
cd robot-setup-wizard/backend
pip install -r requirements.txt
python server.py --port 8080

# 终端 2 — 前端
cd robot-setup-wizard/frontend
npm install
npm run dev
```

浏览器访问 http://localhost:5173

或使用一键脚本：

```bash
./start.sh --dev
```

### 生产模式

```bash
# 构建前端 + 启动服务
./start.sh

# 或手动构建
cd frontend && npm install && npm run build
cd ../backend && python server.py --port 8080
```

浏览器访问 http://localhost:8080 或 http://<机器人IP>:8080

## 部署到机器人

1. 将 `robot-setup-wizard/` 整个目录复制到机器人设备
2. 运行 `./start.sh`
3. 浏览器访问 `http://<机器人IP>:8080`

### 设置开机自启（可选）

```bash
# 创建 systemd 服务
sudo tee /etc/systemd/system/robot-setup.service << 'EOF'
[Unit]
Description=Robot Setup Wizard
After=network.target

[Service]
ExecStart=/path/to/robot-setup-wizard/start.sh --port 80 --skip-build
WorkingDirectory=/path/to/robot-setup-wizard
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable robot-setup
sudo systemctl start robot-setup
```

## API 文档

### 获取设备配置选项

```http
GET /api/devices
```

```json
{
  "lidars": [...],
  "cameras": [...],
  "voices": [...]
}
```

### 获取当前配置

```http
GET /api/config
```

### 保存配置

```http
POST /api/config
Content-Type: application/json

{
  "lidar": { "id": "c1" },
  "camera": { "id": "nuwa" },
  "voice": { "id": "voice_module" }
}
```

### 检查初始化状态

```http
GET /api/status
```

```json
{ "initialized": false }
```

### 获取机器人信息

```http
GET /api/info
```

## 添加新设备

### 1. 添加 GLB 模型

将 `.glb` 文件放入 `backend/assets/` 和 `frontend/public/models/`

### 2. 更新设备配置

编辑 `backend/config/devices.json`：

```json
{
  "lidars": [
    {
      "id": "new_lidar",
      "name": { "zh": "新雷达", "en": "New LiDAR" },
      "brand": { "zh": "厂商", "en": "Manufacturer" },
      "description": { "zh": "描述", "en": "Description" },
      "modelPath": "/assets/new_lidar.glb",
      "port": "/dev/new_lidar",
      "specs": [
        { "label": { "zh": "参数", "en": "Spec" }, "value": { "zh": "值", "en": "Value" } }
      ]
    }
  ]
}
```

### 3. 更新端口映射

编辑 `backend/config/robot_config.json`，在对应设备的 `port_list` 中添加端口：

```json
"lidar": {
  "type_list": ["c1", "tmini", "new_lidar"],
  "port_list": {
    "c1": "/dev/rplidar",
    "tmini": "/dev/lidar",
    "new_lidar": "/dev/new_lidar"
  }
}
```

## 替换 3D 模型

### 欢迎页产品图片

欢迎页根据机器人型号（`ROBOT_TYPE`）自动切换产品图片：含 `A1` → `ROSMASTERA1PRO.webp`，其余 → `ROSMASTERM1PRO.webp`。

图片位于 `backend/assets/`（通过 `/models` 路径访问），由同目录透明底 PNG 缩放生成 WebP 以优化首屏加载：

```bash
python3 -c "
from PIL import Image
for name in ['ROSMASTERA1PRO','ROSMASTERM1PRO']:
    im = Image.open(f'{name}.png').convert('RGBA')
    w, h = im.size
    im2 = im.resize((int(w*1600/h), 1600), Image.LANCZOS)
    im2.save(f'{name}.webp', 'WEBP', quality=88, method=6)
"
```

替换产品图时：更新透明底 PNG 后重新生成 WebP，或直接替换同名的 `.webp` 文件。

### 设备模型

GLB 文件路径在 `devices.json` 的 `modelPath` 字段配置，直接替换文件即可。

## 键盘操作

| 按键 | 功能 |
|---|---|
| `→` | 下一步 |
| `←` | 返回上一步 |
| `Enter` | 确认页确认并保存 |
| 鼠标拖拽 | 旋转 3D 模型 |
| 鼠标滚轮 | 缩放 3D 模型 |

## 动画规范

| 动画 | 时长 | 缓动 |
|---|---|---|
| 页面切换 | 500ms | Cubic Bezier (0.16, 1, 0.3, 1) |
| 卡片 Hover | 200ms | Ease Out Expo |
| 3D 模型切换 | 600ms | Ease Out Cubic |
| 完成动画 | 1200ms | Cubic Bezier |

支持 `prefers-reduced-motion`，系统开启减少动画时自动降级。

## 性能优化

- 3D 模型按需加载，切换设备时才加载对应 GLB
- 同页设备模型预加载（preload）
- Three.js 资源缓存，避免重复加载
- 低性能设备自动降级（DPR 降低、关闭阴影、关闭环境光）
- WebGL 不可用时显示 fallback UI

## 浏览器支持

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

需要 WebGL 支持。
