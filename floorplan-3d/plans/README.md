# 西北旺 902 户型实例

上游项目：[wy51ai/floorplan-3d](https://github.com/wy51ai/floorplan-3d)（MIT）。

本目录把「博洛尼 · 西北旺 902」做成默认户型：

| 文件 | 做什么 |
|---|---|
| `generate-902.mjs` | 用点位图房间框 + 主卧开间 **4460 mm** 生成毫米数据 |
| `nw-902.fragment.js` | 生成结果，已写入 `../index.html` |
| `nw-902.meta.json` | 外包络，给画布 `BOUNDS` 用 |

改房间后重新生成：

```bash
cd floorplan-3d/plans
node generate-902.mjs
```

再把 `nw-902.fragment.js` 里的 `WALLS` / `ROOMS` / `defaultFurniture` 贴回 `index.html`。

图幅约定与点位工作台相同：**左南、右北、上东、下西**。柜体尺寸来自全屋定制报价（C1–C9）。
