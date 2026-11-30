# 西北旺 902 户型实例

上游项目：[wy51ai/floorplan-3d](https://github.com/wy51ai/floorplan-3d)（MIT）。

本目录把「博洛尼 · 西北旺 902」做成默认户型：

| 文件 | 做什么 |
|---|---|
| `generate-902.mjs` | 按图纸毫米链手写墙格（每道墙一次），并在门窗处挖洞 |
| `nw-902.fragment.js` | 生成结果，已写入 `../index.html` |
| `nw-902.meta.json` | 外包络，给画布 `BOUNDS` 用 |

改房间后重新生成：

```bash
cd floorplan-3d/plans
node generate-902.mjs
```

再把 `nw-902.fragment.js` 里的 `WALLS` / `ROOMS` / `defaultFurniture` 贴回 `index.html`。

图幅约定与点位工作台相同：**左南、右北、上东、下西**。柜体尺寸来自全屋定制报价（C1–C9）。

- 墙体不要用「每个房间画一圈」的办法，否则相邻房间会叠出双墙。
- 户型不是整块大方盒子：西侧有凹口，客餐厅是 L 形，次卧只有北端 3270。
- 入户在玄关西墙（凹口），向东（室内）平开。
- 套内净面积不含墙，会比选料单建筑面积略小；比例应对齐：客餐厅最大，然后主卧、多功能、次卧。
- 柜体默认色：爱格 **U702 奶雾灰** `#c9c4bb`，阳台柜 **H1714 林肯胡桃** `#8a6a4a`。
