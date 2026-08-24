#!/bin/bash
# ============================================================================
# Robot Setup Wizard — 一键启动脚本
# 机器人首次启动初始化配置服务
#
# 用法:
#   ./start.sh                # 默认 8080 端口
#   ./start.sh --port 80      # 指定端口
#   ./start.sh --port 80 --dev  # 开发模式（前后端分离）
# ============================================================================

set -e

# 项目根目录
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$SCRIPT_DIR"

# 默认参数
PORT=8080
DEV_MODE=false
SKIP_BUILD=false

# 解析命令行参数
while [[ $# -gt 0 ]]; do
  case $1 in
    --port)
      PORT="$2"
      shift 2
      ;;
    --dev)
      DEV_MODE=true
      shift
      ;;
    --skip-build)
      SKIP_BUILD=true
      shift
      ;;
    *)
      echo "未知参数: $1"
      echo "用法: ./start.sh [--port PORT] [--dev] [--skip-build]"
      exit 1
      ;;
  esac
done

echo ""
echo "=========================================="
echo "  Robot Setup Wizard"
echo "  机器人初始化配置服务"
echo "=========================================="
echo ""

# ---- 检查 Python 环境 ----
PYTHON=""
for cmd in python3 python; do
  if command -v "$cmd" &>/dev/null; then
    PYTHON="$cmd"
    break
  fi
done

if [ -z "$PYTHON" ]; then
  echo "[ERROR] 未找到 Python，请安装 Python 3.8+"
  exit 1
fi

echo "[1/4] Python: $($PYTHON --version)"

# ---- 检查端口占用 ----
if ss -tln 2>/dev/null | grep -q ":$PORT "; then
  echo "[ERROR] 端口 $PORT 已被占用："
  ss -tlnp 2>/dev/null | grep ":$PORT " | sed 's/^/        /'
  echo "        可改用其他端口: ./start.sh --port 8081"
  exit 1
fi

# ---- 安装后端依赖 ----
echo "[2/4] 检查后端依赖..."
cd "$PROJECT_DIR/backend"

# venv 缺失或不完整（如缺少 activate 脚本）时重新创建
if [ ! -f "venv/bin/activate" ]; then
  [ -d "venv" ] && rm -rf venv
  echo "  创建虚拟环境..."
  if command -v uv &>/dev/null; then
    uv venv venv || { echo "[ERROR] uv 创建虚拟环境失败"; exit 1; }
  elif $PYTHON -m venv venv 2>/dev/null && [ -f "venv/bin/activate" ]; then
    :
  else
    echo "[ERROR] 虚拟环境创建失败。"
    echo "        方案一: 安装 uv (推荐)  curl -LsSf https://astral.sh/uv/install.sh | sh"
    echo "        方案二: sudo apt install $(basename "$PYTHON")-venv"
    exit 1
  fi
fi

# 安装依赖：优先用 uv（更快，不依赖系统 ensurepip）
if command -v uv &>/dev/null; then
  uv pip install -q -p venv/bin/python -r requirements.txt
else
  source venv/bin/activate
  pip install -q -r requirements.txt 2>/dev/null || pip install -r requirements.txt
fi
echo "  后端依赖就绪"

# ---- 构建前端 (生产模式) ----
if [ "$DEV_MODE" = false ]; then
  if [ "$SKIP_BUILD" = false ] || [ ! -d "$PROJECT_DIR/frontend/dist" ]; then
    echo "[3/4] 构建前端..."
    cd "$PROJECT_DIR/frontend"

    # 检查 npm
    if ! command -v npm &>/dev/null; then
      echo "[ERROR] 未找到 npm，请安装 Node.js 18+"
      exit 1
    fi

    # 安装依赖
    if [ ! -d "node_modules" ]; then
      echo "  安装前端依赖..."
      npm install --silent 2>/dev/null || npm install
    fi

    # 构建
    echo "  构建生产版本..."
    npm run build
    echo "  前端构建完成"
  else
    echo "[3/4] 跳过前端构建（已存在 dist/）"
  fi

  # ---- 启动后端服务 ----
  echo "[4/4] 启动服务..."
  cd "$PROJECT_DIR/backend"
  ./venv/bin/python server.py --host 0.0.0.0 --port "$PORT"

else
  # ---- 开发模式：前后端分别启动 ----
  echo "[3/4] 开发模式 — 启动 Vite Dev Server..."
  cd "$PROJECT_DIR/frontend"

  if [ ! -d "node_modules" ]; then
    echo "  安装前端依赖..."
    npm install
  fi

  # 后台启动 Vite
  npm run dev &
  VITE_PID=$!
  echo "  Vite Dev Server: http://localhost:5173 (PID: $VITE_PID)"

  echo "[4/4] 启动后端服务..."
  cd "$PROJECT_DIR/backend"
  ./venv/bin/python server.py --host 0.0.0.0 --port "$PORT" &
  SERVER_PID=$!

  # 捕获退出信号
  trap "kill $VITE_PID $SERVER_PID 2>/dev/null; exit" INT TERM

  echo ""
  echo "  前端: http://localhost:5173"
  echo "  后端: http://localhost:$PORT"
  echo "  (按 Ctrl+C 退出)"
  echo ""

  wait
fi
