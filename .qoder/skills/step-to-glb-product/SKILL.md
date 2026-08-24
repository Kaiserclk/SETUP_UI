---
name: step-to-glb-product
description: 通过 Blender MCP 将 CAD STEP/STP 模型转换为适用于 Three.js/WebGL 产品展示的高质量 GLB 模型：清理内部结构（PCB/螺丝/支撑）、面数优化、产品级 PBR 材质（工程塑料/金属/玻璃）、选择性 Bevel、UV、三点灯光与渐变 HDR 环境、交互节点命名与锚点、Draco 压缩 GLB 导出与回导验证。当用户需要将 STEP/CAD 模型优化为网页 3D 产品展示模型、制作产品级材质光影、或导出产品级 GLB 时使用。
---

# CAD STEP → Web 产品级 GLB 优化流程

将工业 CAD 模型转换为 Apple/DJI 官网风格的产品展示模型。全程通过 Blender MCP `execute_blender_code` 分小步执行；每步打印关键数值（面数/标记边数/尺寸）验证后再继续。完整代码见 [reference.md](reference.md)。

## 流程清单

```
- [ ] 1. 环境准备：安装并启用 STEP 导入扩展
- [ ] 2. 导入 + 结构分析（loose parts / 径向轮廓）
- [ ] 3. 清理内部结构（PCB、螺丝、支撑）
- [ ] 4. 网格优化（去重、Decimate，核对面数预算）
- [ ] 5. 材质区域划分 + 分离为独立交互对象
- [ ] 6. 选择性 Bevel（带状选边，排除文字）
- [ ] 7. PBR 材质 + UV
- [ ] 8. 三点灯光 + 渐变环境 + 弧形背景 + 相机
- [ ] 9. 命名规范 + 交互锚点 Empty
- [ ] 10. Apply Transform + Draco GLB 导出
- [ ] 11. 回导验证 + 输出最终报告
```

## 1. 环境准备

Blender 5.x 无内置 STEP 导入器。CLI 安装扩展（仅一次）：

```bash
<blender可执行文件> -b -c extension install step_importer
```

运行会话中启用：`addon_utils.enable('bl_ext.blender_org.step_importer', default_set=True)`，
导入操作符：`bpy.ops.import_scene.step(filepath=..., up_axis='Y')`。

## 2. 结构分析

- 用 `bpy.ops.mesh.separate(type='LOOSE')` 拆分部件，按包围盒尺寸/位置识别：PCB（大薄板）、螺丝（小圆柱、成组对称）、内部核心、外壳（最大）、接口（伸出主体包围盒）。
- 用世界坐标径向轮廓（侧面面片 radius vs z）定位区域带：底座 / 过渡环 / 扫描窗口带 / 顶盖。
- **注意**：导入对象常带旋转，局部坐标≠世界坐标，一律用 `matrix_world` 变换 center/normal。

## 3-4. 清理与优化

- 保留：外壳、接口、镜片/窗口、安装特征；删除：PCB、螺丝、内部支撑。
- 清理：`remove_doubles(1e-5)` + `dissolve_degenerate(1e-6)` + `normals_make_consistent`。
- Decimate 仅用于盒状小件（ratio≈0.35）；主体曲面壳不要 collapse。
- 面数预算：雷达 10k–50k tris；相机 5k–30k tris。

## 5. 材质区域划分

按世界坐标规则给面赋 material_index（侧面 `abs(n.z)<0.4~0.5` + z 带 + 半径），
`separate(type='MATERIAL')` 拆成独立对象：`<产品>_BODY / _GLASS / _METAL_RING / _CONNECTOR`（网页交互对象必须独立存在）。

## 6. 选择性 Bevel（关键陷阱）

- **禁止直接用角度限制 Bevel**：CAD 细分边与浮雕文字含成千上万 >40° 边，面数会爆炸（实测 25k→61k）。
- 正确做法：bmesh `edge.calc_face_angle()` + 几何带（z 带/半径）写 `bevel_weight_edge` 属性，排除文字区（如顶面 z>37mm 且 r<21mm）；**先打印 marked 数量确认 <1000** 再应用。
- Bevel modifier：`limit_method='WEIGHT'`，width 0.15–0.2mm，segments 2，`use_clamp_overlap=True`；随后 `shade_auto_smooth(35°)`。尺寸不变。

## 7. PBR 材质参数

| 部件 | Base Color | Metallic | Roughness | 其他 |
|---|---|---|---|---|
| 工程塑料外壳 | 0.03–0.05（不纯黑） | 0–0.2 | 0.38–0.45 | Specular IOR Level≈0.35，不用 Coat |
| 金属件/阳极铝 | 0.13–0.3 | 0.8–1.0 | 0.15–0.3 | |
| 玻璃/镜片 | 0.015 深色 | 0 | 0.05–0.15 | Transmission 0.8–1，IOR 1.45 |

- 均匀材质用 PBR 因子即可，无需位图贴图（天然 ≤2K、GLB 最小）；每对象 `smart_project(66°, margin 0.02)` 展 UV 备用。
- EEVEE 预览玻璃需 `mat.use_raytrace_refraction = True`。

## 8. 灯光与环境（厘米级场景）

- 面光功率用个位数瓦特：Key 4–6W（size 0.2–0.35）、Fill 2–3W、Rim 3W。
- **陷阱**：Rim 光高角度大尺寸会把黑色顶盖反射成"银色"。Rim 必须低角度、背后、小尺寸；若顶盖发白，先关 Rim 渲染验证。
- 世界环境：垂直渐变（TexCoord.Generated → Separate Z → MapRange → ColorRamp，底 0.015 → 顶 0.06–0.12），提供柔和高光变化。
- 弧形背景板（cyclorama）+ AgX 视图变换。灯光/背景只留 Blender 场景，不导出 GLB。
- **视口截图不可靠**：用 `bpy.ops.render.render(write_still=True)` 输出文件后 Read 检查。

## 9-10. 命名 / 锚点 / 导出

- 锚点 Empty：`<产品>_ORIGIN`（安装基准=世界原点）、`<产品>_WINDOW_CENTER`（镜头定位）。
- 导出前 `transform_apply(location/rotation/scale)` 统一原点。
- 导出：`export_format='GLB'`、`use_selection=True`、`export_apply=True`、Draco level 6、`export_yup=True`、不导出灯光/相机/动画。
- **陷阱**：Draco 导出报 `libdraco.so.9 not found` → 先 `ctypes.CDLL('<blender>/lib/libdraco.so.9', mode=RTLD_GLOBAL)` 预加载再导出。

## 11. 验证与报告

回导 GLB 对比：对象列表、triangles、材质参数、UV 一致后删除验证副本。
报告模板：模型名称 / Object 列表(含 tris) / 材质列表(参数) / 总 triangles / GLB 大小 / Three.js 交互节点名。

## 附加资源

- 各步骤完整可执行代码：[reference.md](reference.md)
