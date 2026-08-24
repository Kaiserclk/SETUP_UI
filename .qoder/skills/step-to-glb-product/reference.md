# reference.md — 完整代码片段

所有片段通过 Blender MCP `execute_blender_code` 执行。`P` = 产品前缀（如 `LIDAR`/`CAMERA`）。

## 1. 启用扩展并导入

```python
import bpy, addon_utils
addon_utils.enable('bl_ext.blender_org.step_importer', default_set=True)
bpy.ops.import_scene.step(filepath=STEP_PATH, up_axis='Y', rotation_deg='0',
                          placement='ORIGIN', origin_offset='KEEP')
```

## 2. 拆分 loose parts 并打印包围盒（识别 PCB/螺丝/外壳/接口）

```python
import bpy
from mathutils import Vector
obj = bpy.data.objects[NAME]
bpy.context.view_layer.objects.active = obj
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.context.selected_objects:
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    xs=[v.x for v in bb]; ys=[v.y for v in bb]; zs=[v.z for v in bb]
    print(o.name, len(o.data.polygons),
          [round(min(xs)*1000,1), round(max(xs)*1000,1)],
          [round(min(zs)*1000,1), round(max(zs)*1000,1)])
# 识别规则：最大=外壳；伸出主体 xy 范围=接口；大薄板=PCB；小且成组对称=螺丝 → 删除
```

## 3. 世界坐标径向轮廓（定位窗口带/金属环/顶盖 z 区间）

```python
import bpy, math
from collections import defaultdict
obj = bpy.data.objects[NAME]; me = obj.data
mw = obj.matrix_world; mwn = mw.inverted().transposed().to_3x3()
prof = defaultdict(list)
for p in me.polygons:
    n = (mwn @ p.normal).normalized()
    if abs(n.z) < 0.3:
        c = mw @ p.center
        prof[round(c.z*1000)].append(round(math.hypot(c.x, c.y)*1000, 2))
for z in sorted(prof):
    print(z, min(prof[z]), max(prof[z]), len(prof[z]))
```

## 4. 网格清理与 Decimate

```python
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-5)
bpy.ops.mesh.dissolve_degenerate(threshold=1e-6)
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')
# 仅盒状小件：mod = obj.modifiers.new('dec','DECIMATE'); mod.ratio=0.35; apply
```

## 5. 材质区域划分 + 分离独立对象

```python
import bpy, math
me.materials.clear()
me.materials.append(M_PLASTIC); me.materials.append(M_GLASS); me.materials.append(M_METAL)
for p in me.polygons:
    n = (mwn @ p.normal).normalized(); c = mw @ p.center
    r = math.hypot(c.x, c.y); z = c.z*1000
    if   abs(n.z) < 0.4 and r < R_WIN and Z_WIN0 <= z <= Z_WIN1: p.material_index = 1  # 窗口玻璃带
    elif abs(n.z) < 0.5 and Z_RING0 <= z < Z_RING1 and r < R_RING: p.material_index = 2  # 金属环
    else: p.material_index = 0
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
# 按 slot 材质重命名为 P_BODY / P_GLASS / P_METAL_RING
```

## 6. 选择性 Bevel（bevel_weight_edge 带状选边）

```python
import bpy, bmesh, math
me = obj.data; mw = obj.matrix_world
attr = me.attributes.get('bevel_weight_edge') or \
       me.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE')
bm = bmesh.new(); bm.from_mesh(me); marked = 0
for e in bm.edges:
    w = 0.0
    if len(e.link_faces) == 2:
        try: ang = math.degrees(e.calc_face_angle())
        except Exception: ang = 0
        c = mw @ ((e.verts[0].co + e.verts[1].co) * 0.5)
        r = math.hypot(c.x, c.y); z = c.z*1000
        if ang > 50 and ((z < 1.5 and r > 24) or (Z_SHOULDER0 <= z <= Z_SHOULDER1)):
            w = 1.0                                   # 底缘 + 顶肩真实硬边
        elif ang > 12 and Z_CHAM0 <= z <= Z_CHAM1 and r > 22:
            w = 1.0                                   # 顶盖倒角环高光
        # 文字区（顶面 z>37 且 r<21、侧面浮雕带）一律排除
        if w: marked += 1
    attr.data[e.index].value = w
bm.free()
print('marked:', marked)   # 必须 < 1000，否则收紧条件
mod = obj.modifiers.new('Bevel','BEVEL')
mod.width = 0.0002; mod.segments = 2
mod.limit_method = 'WEIGHT'; mod.use_clamp_overlap = True
bpy.ops.object.modifier_apply(modifier='Bevel')
bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
```

## 7. PBR 材质与 UV

```python
import bpy, math
def setup_mat(m, base, metallic, rough, transmission=0.0, ior=1.45):
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
    b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if transmission: 
        b.inputs['Transmission Weight'].default_value = transmission
        b.inputs['IOR'].default_value = ior
    return m
setup_mat(M_PLASTIC, (0.032,0.032,0.035), 0.0, 0.42)
setup_mat(M_GLASS,   (0.015,0.015,0.018), 0.0, 0.08, 0.85, 1.45)
setup_mat(M_METAL,   (0.13,0.14,0.16),    1.0, 0.28)
M_PLASTIC.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.35
M_GLASS.use_raytrace_refraction = True   # EEVEE 预览折射
# 每对象 UV：
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
bpy.ops.object.mode_set(mode='OBJECT')
```

## 8. 灯光 / 世界 / 背景 / 相机 / 渲染

```python
import bpy, bmesh, math
from mathutils import Vector
def add_area(name, loc, size, power, color=(1,1,1), target=(0,0,0.02)):
    ld = bpy.data.lights.new(name,'AREA'); ld.size=size; ld.energy=power; ld.color=color
    ob = bpy.data.objects.new(name, ld); bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    d = (Vector(target)-Vector(loc)).normalized()
    ob.rotation_euler = d.to_track_quat('-Z','Y').to_euler(); return ob
add_area('KEY_LIGHT',  ( 0.38,-0.28,0.22), 0.2, 5)          # 主光：小、侧向
add_area('FILL_LIGHT', (-0.35,-0.2,0.15), 0.8, 3, (0.95,0.97,1.0))
add_area('RIM_LIGHT',  (-0.08, 0.42,0.10), 0.12, 3)         # 低角度背后小轮廓光
# 世界垂直渐变
w = bpy.context.scene.world; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputWorld'); bg = nt.nodes.new('ShaderNodeBackground')
ramp = nt.nodes.new('ShaderNodeValToRGB'); mr = nt.nodes.new('ShaderNodeMapRange')
sep = nt.nodes.new('ShaderNodeSeparateXYZ'); tc = nt.nodes.new('ShaderNodeTexCoord')
ramp.color_ramp.elements[0].color = (0.015,0.015,0.017,1)
ramp.color_ramp.elements[1].color = (0.06,0.065,0.075,1)
nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
# 弧形背景板（bmesh 剖面挤出，略）；相机 70mm、距离≈0.2m 对准 (0,0,0.02)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'          # 5.x 名称（非 EEVEE_NEXT）
sc.eevee.use_raytracing = True; sc.eevee.taa_render_samples = 128
sc.view_settings.view_transform = 'AgX'
sc.render.filepath = OUT_PNG
bpy.ops.render.render(write_still=True)     # 用文件检查，不信任视口截图
```

## 9. 锚点 + Apply Transform

```python
emp = bpy.data.objects.new(P+'_ORIGIN', None)
emp.empty_display_type = 'PLAIN_AXES'; emp.location = (0,0,0)   # 安装基准
bpy.context.scene.collection.objects.link(emp)
# 选中全部网格：
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
```

## 10. Draco GLB 导出（含 libdraco 预加载）

```python
import bpy, ctypes, os
try: ctypes.CDLL(BLENDER_LIB+'/libdraco.so.9', mode=ctypes.RTLD_GLOBAL)
except OSError: pass
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH, export_format='GLB', use_selection=True,
    export_apply=True, export_yup=True, export_materials='EXPORT',
    export_animations=False, export_cameras=False, export_lights=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6)
print(os.path.getsize(GLB_PATH))
```

## 11. 回导验证

```python
before = set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath=GLB_PATH)
for o in [o for o in bpy.data.objects if o.name not in before]:
    if o.type=='MESH':
        print(o.name, sum(len(p.vertices)-2 for p in o.data.polygons),
              [m.name for m in o.data.materials], [l.name for l in o.data.uv_layers])
    else:
        print(o.name, tuple(o.location))
# 对比源场景数值一致后删除验证副本
```
