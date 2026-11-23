(function (root) {
  const P = root.PlanTypes.P;
  const clone = root.PlanUtil.clone;

  const DEFAULT_PLAN = {
    id: "nw-902",
    name: "西北旺 902 · 博洛尼布置",
    image: "assets/floorplan_plan.png",
    w: 1824,
    h: 1221,
    bundled: true,
    opacity: 1,
    compassXY: [108, 215],
    compass: {
      top: "东", right: "北", bottom: "西", left: "南",
      caption: "图右为北 · 左为南 · 上东下西 · 阳台朝南，入户在西"
    }
  };

  const FACTORY_POINTS = [
    P("curtain", 348, 500, { id: "c1", tag: "窗帘机", spec: "开合帘电机 · 盒侧五孔朝墙", where: "主卧休闲阳台（南）。电机放轨道一端；盒侧 10–15cm 五孔朝墙，布帘能挡住。" }),
    P("curtain", 348, 850, { id: "c2", tag: "窗帘机", spec: "开合帘电机 · 盒侧五孔朝墙", where: "客餐厅厅阳台（南）。原图晾衣架是家具示意，智能窗帘装这扇推拉门；盒侧五孔朝墙。" }),
    P("curtain", 1678, 490, { id: "c3", tag: "窗帘机", spec: "开合帘电机 · 盒侧五孔朝墙", where: "次卧北窗 / 凹槽。轨道沿窗；电机端预留五孔朝墙。" }),
    P("curtain", 1678, 830, { id: "c4", tag: "窗帘机", spec: "开合帘电机 · 盒侧五孔朝墙", where: "多功能北窗。窗帘靠窗，晾衣机靠天花，不要装反；电机端五孔朝墙。" }),
    P("switch3", 1210, 978, { id: "s1", tag: "入户三开", spec: "零火三开 · 超深底盒", where: "入户门内侧，优先已留零线的底盒。第1键玄关感应灯，第2键客餐厅主灯，第3键走道感应灯。" }),
    P("switch3", 1090, 905, { id: "s2", tag: "客餐厅三开", spec: "零火三开 · 超深底盒", where: "玄关进客餐厅口。第1键主灯（可与入户联动），第2键灯带只发信号、不断电，第3键餐厅灯预留。" }),
    P("switch2", 860, 642, { id: "s3", tag: "主卧双开", spec: "零火双开 · 超深底盒", where: "主卧门口（西墙靠主卫，从客厅进门处）。第1键普通主灯通断，第2键灯带无线、吊顶常通电。" }),
    P("switch2", 1380, 648, { id: "s4", tag: "次卧双开", spec: "零火双开 · 超深底盒", where: "次卧门口内侧。第1键普通主灯通断，第2键灯带无线（驱动可后加）。" }),
    P("switch1", 1188, 648, { id: "s5", tag: "厨房单开", spec: "零火单开 · 超深底盒", where: "厨房门口朝餐厅，只通断厨顶灯。烟灶冰箱不要走这路。" }),
    P("switch2", 945, 625, { id: "s6", tag: "主卫双开", spec: "零火双开 · 超深底盒", where: "主卫门口。第1键顶灯（套餐），第2键风暖。镜前可并进第2键或单独常通电。" }),
    P("switch2", 1228, 868, { id: "s7", tag: "次卫双开", spec: "零火双开 · 超深底盒", where: "次卫门口朝玄关。第1键顶灯（套餐），第2键风暖。" }),
    P("switch1", 1570, 900, { id: "s8", tag: "洗衣单开", spec: "零火单开 · 超深底盒", where: "洗衣区顶灯通断。晾衣机天花常通电三线头，不要接在这个开关后面。" }),
    P("panel", 1372, 725, { id: "p1", tag: "控制屏", gangs: 2, spec: "多功能大屏 · 切场景", where: "多功能间门口。这间无主灯：切阅读/工作/全关；筒射和灯带常通电，屏只发信号。" }),
    P("panel", 1288, 968, { id: "p2", tag: "控制屏", gangs: 0, spec: "入户小屏 · 回家/离家", where: "玄关（西侧入户）墙。回家 / 离家 / 全关灯窗帘。不接灯回路，底盒留零火供电。" }),
    P("panel", 790, 400, { id: "p3", tag: "控制屏", gangs: 0, spec: "床头小屏 · 睡觉/窗帘", where: "主卧东墙床头柜：夜灯、窗帘、睡觉。床靠东墙（图上方），不要装到西侧客厅电视墙。" }),
    P("panel", 1488, 648, { id: "p4", tag: "控制屏", gangs: 0, spec: "次卧小屏 · 灯与窗帘", where: "次卧门口旁内侧。切灯与窗帘。底盒留零火，不拉传统双控线。" }),
    P("night", 1260, 1015, { id: "n1", spec: "踢脚感应灯 · 高约 35cm", where: "玄关鞋柜底部或踢脚，高约 35cm。开门回家亮一会儿。" }),
    P("night", 1205, 918, { id: "n2", spec: "踢脚感应灯 · 高约 35cm", where: "次卫门外走道，高约 35cm。夜起上厕所不用摸黑。" }),
    P("night", 500, 392, { id: "n3", spec: "踢脚感应灯 · 高约 35cm", where: "主卧南侧床头柜墙（靠阳台），高 35cm。不要装到床面上。" }),
    P("pres", 690, 805, { id: "pr1", spec: "人在传感器 · 插电 1.8–2.2m", where: "客厅对角线高位插电，面向沙发/餐桌。避开空调出风和电视正对。" }),
    P("pres", 975, 470, { id: "pr2", spec: "人在传感器 · 插电约 2.0m", where: "主卫台盆/马桶侧约 2.0m 插电，避开淋浴和花洒。人在灯不灭。" }),
    P("pres", 1270, 765, { id: "pr3", spec: "人在传感器 · 插电约 2.0m", where: "次卫镜柜旁约 2.0m 插电，避开花洒。人在灯不灭。" }),
    P("leak", 1248, 418, { id: "l1", spec: "水浸传感器 · 柜内地面", where: "厨房水槽柜内地面，不要放进地漏。" }),
    P("leak", 1655, 955, { id: "l2", spec: "水浸传感器 · 洗衣机旁地面", where: "洗衣区洗衣机旁地面，不要放进地漏。" }),
    P("leak", 1088, 585, { id: "l3", spec: "水浸传感器 · 淋浴外侧地面", where: "主卫淋浴区外侧地面，不要放进地漏。" }),
    P("gas", 1310, 395, { id: "g1", spec: "天然气报警 · 灶具斜上方", where: "灶具斜上方 0.3–1m，预留电源。不要装进吊柜里。" }),
    P("smoke", 1198, 468, { id: "sm1", spec: "烟雾报警 · 天花", where: "厨房天花，不要正对烟机出风。" }),
    P("router", 1178, 1000, { id: "r1", spec: "路由（内置中枢）· 开放格", where: "弱电箱旁开放格，网线+供电。不要锁进铁箱，否则全屋信号会被挡住。" }),
    P("dry", 1642, 868, { id: "d1", spec: "电动晾衣架 · 天花常通电三线头", where: "多功能北侧洗衣区天花正中，常通电零火地三线头。不要接在洗衣单开后面。" }),
    P("reserve", 368, 500, { id: "rs1", tag: "五孔", spec: "窗帘电机五孔 · 朝墙", where: "休闲阳台（南）窗帘电机旁 10–15cm，插座朝墙，布帘能挡住。" }),
    P("reserve", 368, 850, { id: "rs2", tag: "五孔", spec: "窗帘电机五孔 · 朝墙", where: "厅阳台（南）窗帘电机旁 10–15cm，插座朝墙。" }),
    P("reserve", 1658, 490, { id: "rs3", tag: "五孔", spec: "窗帘电机五孔 · 朝墙", where: "次卧北窗电机旁 10–15cm，插座朝墙。" }),
    P("reserve", 1658, 830, { id: "rs4", tag: "五孔", spec: "窗帘电机五孔 · 朝墙", where: "多功能北窗电机旁 10–15cm，插座朝墙。" }),
    P("reserve", 1210, 1048, { id: "rs5", tag: "门锁电", spec: "门锁电源预留 · 可后加", where: "入户门锁先不买。西侧门侧留电源，以后加锁不用刨墙。" }),
    P("reserve", 980, 712, { id: "rs6", tag: "轨道插", spec: "餐边柜轨道插预留", where: "餐厅东墙餐边柜轨道插座。先留线，柜体定了再装。" }),
    P("reserve", 1270, 800, { id: "rs7", tag: "可后加", spec: "次卫水浸预留 · 可后加", where: "次卫水浸可后加，先留位置。现在只买 3 个：厨房、洗衣、主卫。" }),
    P("main", 780, 820, { id: "m1", tag: "客餐厅主灯", spec: "普通吊灯 · 开关通断", where: "客餐厅一盏普通主灯。入户三开第2键、客餐厅三开第1键通断。不要买智能吸顶灯再被开关断电。" }),
    P("main", 670, 520, { id: "m2", tag: "主卧主灯", spec: "普通吊灯/吸顶灯 · 开关通断", where: "主卧普通主灯，门口双开第1键通断。不要买智能灯。" }),
    P("main", 1475, 500, { id: "m3", tag: "次卧主灯", spec: "普通吊灯/吸顶灯 · 开关通断", where: "次卧普通主灯，门口双开第1键通断。不要买智能灯。" }),
    P("strip", 620, 700, { id: "st1", tag: "客餐厅灯带", where: "客餐厅灯槽 1 路能调亮暗即可。吊顶常通电，驱动放检修口旁；墙面第2键只发信号、不断电。不必每米一个点。" }),
    P("strip", 670, 450, { id: "st2", tag: "主卧灯带", where: "主卧灯槽 1 路。吊顶常通电，驱动放检修口旁；门口双开第2键无线。" }),
    P("strip", 1480, 430, { id: "st3", tag: "次卧灯带", where: "次卧灯槽 1 路，驱动可后加。吊顶仍先留常通电。" }),
    P("strip", 1450, 760, { id: "st4", tag: "书房灯带", where: "多功能间灯带 1 路，常通电。和大屏一起切阅读/工作，不要过开关断电。" }),
    P("spot", 1395, 755, { id: "sp1", tag: "筒1", spec: "筒射 · 常通电", where: "多功能书桌区筒射之一。6 只一组，吊顶常通电，屏切场景，不要过开关断电。" }),
    P("spot", 1470, 755, { id: "sp2", tag: "筒2", spec: "筒射 · 常通电", where: "多功能书桌区筒射之一。6 只一组，常通电。" }),
    P("spot", 1545, 755, { id: "sp3", tag: "筒3", spec: "筒射 · 常通电", where: "多功能书桌区筒射之一。6 只一组，常通电。" }),
    P("spot", 1395, 845, { id: "sp4", tag: "筒4", spec: "筒射 · 常通电", where: "多功能书桌区筒射之一。6 只一组，常通电。" }),
    P("spot", 1470, 845, { id: "sp5", tag: "筒5", spec: "筒射 · 常通电", where: "多功能书桌区筒射之一。6 只一组，常通电。" }),
    P("spot", 1545, 845, { id: "sp6", tag: "筒6", spec: "筒射 · 常通电", where: "多功能书桌区 6 只筒射的一只。常通电。洗衣区不要排进这 6 只。" }),
    P("main", 1255, 530, { id: "w1", tag: "厨顶灯", spec: "铝扣板顶灯（套餐）", where: "厨房顶灯，套餐内。门口单开通断。" }),
    P("main", 1040, 430, { id: "w2", tag: "主卫顶灯", spec: "铝扣板顶灯（套餐）", where: "主卫顶灯，套餐内。门口双开第1键通断。" }),
    P("main", 1255, 730, { id: "w3", tag: "次卫顶灯", spec: "铝扣板顶灯（套餐）", where: "次卫顶灯，套餐内。门口双开第1键通断。" }),
    P("main", 1605, 830, { id: "w4", tag: "洗衣顶灯", spec: "铝扣板顶灯（套餐）", where: "洗衣区顶灯，套餐内。洗衣单开通断。" }),
    P("heater", 1100, 430, { id: "h1", tag: "主卫风暖", spec: "法狮龙五合一（套餐）", where: "主卫法狮龙五合一。走门口双开第2键。" }),
    P("heater", 1300, 730, { id: "h2", tag: "次卫风暖", spec: "法狮龙五合一（套餐）", where: "次卫法狮龙五合一。走门口双开第2键。" }),
    P("mirror", 960, 430, { id: "mi1", tag: "主卫镜前", spec: "镜前灯（套餐）", where: "主卫台盆上方。可并进双开第2键，或单独常通电。" }),
    P("mirror", 1200, 720, { id: "mi2", tag: "次卫镜前", spec: "镜前灯（套餐）", where: "次卫台盆上方。可并进双开第2键，或单独常通电。" })
  ];

  const ROOMS = [
    "休闲阳台", "厅阳台", "主卧", "主卫", "厨房", "次卧", "次卫", "客餐厅", "玄关", "多功能", "走道"
  ];

  const ROOM_BOXES = [
    { name: "休闲阳台", x1: 240, y1: 300, x2: 430, y2: 640 },
    { name: "厅阳台", x1: 240, y1: 700, x2: 430, y2: 1020 },
    { name: "主卫", x1: 860, y1: 350, x2: 1140, y2: 610 },
    { name: "厨房", x1: 1140, y1: 350, x2: 1380, y2: 630 },
    { name: "次卫", x1: 1140, y1: 640, x2: 1380, y2: 890 },
    { name: "玄关", x1: 1080, y1: 910, x2: 1420, y2: 1140 },
    { name: "主卧", x1: 420, y1: 300, x2: 900, y2: 660 },
    { name: "次卧", x1: 1360, y1: 300, x2: 1780, y2: 650 },
    { name: "多功能", x1: 1360, y1: 650, x2: 1780, y2: 1020 },
    { name: "客餐厅", x1: 420, y1: 660, x2: 1140, y2: 960 },
    { name: "走道", x1: 1000, y1: 850, x2: 1400, y2: 980 }
  ];

  const ROOM_BY_ID = {
    c1: "休闲阳台", rs1: "休闲阳台",
    c2: "厅阳台", rs2: "厅阳台",
    s3: "主卧", p3: "主卧", n3: "主卧", m2: "主卧", st2: "主卧",
    s6: "主卫", pr2: "主卫", l3: "主卫", w2: "主卫", h1: "主卫", mi1: "主卫",
    s5: "厨房", l1: "厨房", g1: "厨房", sm1: "厨房", w1: "厨房",
    s4: "次卧", p4: "次卧", c3: "次卧", rs3: "次卧", m3: "次卧", st3: "次卧",
    s7: "次卫", pr3: "次卫", w3: "次卫", h2: "次卫", mi2: "次卫", rs7: "次卫",
    s2: "客餐厅", m1: "客餐厅", st1: "客餐厅", pr1: "客餐厅", rs6: "客餐厅",
    s1: "玄关", p2: "玄关", n1: "玄关", n2: "走道", r1: "玄关", rs5: "玄关",
    p1: "多功能", c4: "多功能", rs4: "多功能", d1: "多功能", s8: "多功能",
    st4: "多功能", sp1: "多功能", sp2: "多功能", sp3: "多功能",
    sp4: "多功能", sp5: "多功能", sp6: "多功能", w4: "多功能", l2: "多功能"
  };

  const STRIP_GEOM = {
    st1: { x: 780, y: 810, len: 620, hei: 220, thick: 4, rot: 0 },
    st2: { x: 660, y: 480, len: 380, hei: 260, thick: 4, rot: 0 },
    st3: { x: 1570, y: 475, len: 320, hei: 250, thick: 4, rot: 0 },
    st4: { x: 1570, y: 835, len: 320, hei: 250, thick: 4, rot: 0 }
  };

  FACTORY_POINTS.forEach(function (d) {
    if (ROOM_BY_ID[d.id]) d.room = ROOM_BY_ID[d.id];
    if (d.type === "strip" && STRIP_GEOM[d.id]) Object.assign(d, STRIP_GEOM[d.id]);
  });

  function guessRoom(x, y) {
    let best = "";
    let bestArea = Infinity;
    for (let i = 0; i < ROOM_BOXES.length; i++) {
      const b = ROOM_BOXES[i];
      if (x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2) {
        const area = (b.x2 - b.x1) * (b.y2 - b.y1);
        if (area < bestArea) {
          best = b.name;
          bestArea = area;
        }
      }
    }
    return best;
  }

  function pxToM(px) {
    return Math.round((Number(px) || 0) * 0.922) / 100;
  }

  function stripSpec(d) {
    const perim = 2 * ((Number(d.len) || 160) + (Number(d.hei) || 160));
    return "灯槽约 " + pxToM(perim) + "m，常通电";
  }

  function linearSpec(d) {
    return "线性灯约 " + pxToM(d.len || 180) + "m，常通电";
  }

  function isAutoStripSpec(spec) {
    const s = String(spec || "").trim();
    const def = (root.PlanTypes.TYPES.strip && root.PlanTypes.TYPES.strip.spec) || "";
    return !s || /^灯槽约/.test(s) || s === def;
  }

  function isAutoLinearSpec(spec) {
    const s = String(spec || "").trim();
    const def = (root.PlanTypes.TYPES.linear && root.PlanTypes.TYPES.linear.spec) || "";
    return !s || /^线性灯约/.test(s) || s === def;
  }

  function refreshShapeSpec(d) {
    if (!d) return;
    if (d.type === "strip" && isAutoStripSpec(d.spec)) d.spec = stripSpec(d);
    if (d.type === "linear" && isAutoLinearSpec(d.spec)) d.spec = linearSpec(d);
  }

  FACTORY_POINTS.forEach(function (d) {
    if (d.type === "strip") d.spec = stripSpec(d);
  });

  function deviceLabel(d, types) {
    const t = (types && types[d.type]) || {};
    let label = t.label || d.type;
    if (d.tag && d.tag !== label) label = label + "（" + d.tag + "）";
    if (d.intel === false) label += " · 非智能";
    return label;
  }

  function inventoryMarkdown(plan, devices, types, notes) {
    const title = (plan && plan.name) || "房间清单";
    const now = new Date();
    const p = function (n) { return (n < 10 ? "0" : "") + n; };
    const when = now.getFullYear() + "-" + p(now.getMonth() + 1) + "-" + p(now.getDate()) + " " + p(now.getHours()) + ":" + p(now.getMinutes());
    const names = ROOMS.concat(["未分房间"]);
    const groups = {};
    names.forEach(function (n) { groups[n] = []; });
    (devices || []).forEach(function (d) {
      const room = d.room && names.indexOf(d.room) >= 0 ? d.room : "未分房间";
      groups[room].push(d);
    });
    let md = "# " + title + " · 房间清单\n\n";
    md += "更新：" + when + "\n\n";
    md += "> 对照现场施工。规格可改。灯带按虚线方框周长估算，线性灯按虚线长度估算，最终以现场实测为准。\n\n";
    names.forEach(function (room) {
      const rows = groups[room];
      if (!rows.length) return;
      md += "## " + room + "\n\n";
      md += "| 设备类型 | 数量 | 规格 | 说明 |\n|---|---|---|---|\n";
      rows.forEach(function (d) {
        const t = types[d.type] || {};
        let spec = d.spec || t.spec || "";
        if (d.type === "strip") spec = spec || stripSpec(d);
        if (d.type === "linear") spec = spec || linearSpec(d);
        const note = String(d.where || "").replace(/\|/g, "/").replace(/\n/g, " ");
        md += "| " + deviceLabel(d, types).replace(/\|/g, "/") + " | " + (d.qty || 1) + " | " + String(spec).replace(/\|/g, "/") + " | " + note + " |\n";
      });
      md += "\n";
    });
    const sum = {};
    const rank = {};
    (devices || []).forEach(function (d) {
      const kind = root.PlanTypes.sumKind ? root.PlanTypes.sumKind(d) : ((types[d.type] || {}).label || d.type);
      const q = root.PlanTypes.qtyOf ? root.PlanTypes.qtyOf(d) : (Number(d.qty) || 1);
      sum[kind] = (sum[kind] || 0) + q;
      if (rank[kind] == null) rank[kind] = root.PlanTypes.kindRank ? root.PlanTypes.kindRank(d) : 9;
    });
    const tally = root.PlanTypes.tallyPoints ? root.PlanTypes.tallyPoints(devices) : { switches: 0, smartSw: 0, dumbSw: 0, sockets: 0, panels: 0 };
    md += "## 点位合计\n\n";
    md += "- 开关点位 **" + tally.switches + "**（智能 " + tally.smartSw + " · 普通 " + tally.dumbSw + "）\n";
    md += "- 插座 **" + tally.sockets + "**（只算图上标了的五孔 / 轨道插 / 电视电，套餐墙插不在这张图里）\n";
    md += "- 控制屏 " + tally.panels + "\n\n";
    md += "## 采购合计\n\n| 设备类型 | 数量 |\n|---|---:|\n";
    Object.keys(sum).sort(function (a, b) {
      if (rank[a] !== rank[b]) return rank[a] - rank[b];
      return a.localeCompare(b, "zh");
    }).forEach(function (k) {
      md += "| " + k.replace(/\|/g, "/") + " | " + sum[k] + " |\n";
    });
    md += "\n";
    const notesText = String(notes || "").trim();
    if (notesText) {
      md += "## 想法\n\n" + notesText + "\n\n";
    }
    return md;
  }

  const OLD_GENERIC_SPEC = {
    "零火四开": 1,
    "零火三开": 1,
    "零火双开": 1,
    "零火单开": 1,
    "场景大屏": 1,
    "场景小屏": 1,
    "开合帘电机": 1,
    "电动晾衣架，常通电三线头": 1,
    "踢脚感应灯，高约 35cm": 1,
    "人在传感器，高 1.8–2.2m": 1,
    "水浸传感器": 1,
    "天然气报警": 1,
    "烟雾报警": 1,
    "路由（内置中枢）": 1,
    "五孔，高 30cm": 1,
    "预留底盒 / 电源": 1,
    "普通吸顶或吊灯，开关通断": 1,
    "灯槽灯带，常通电": 1,
    "筒射，常通电": 1,
    "铝扣板顶灯（套餐）": 1,
    "法狮龙五合一": 1,
    "镜前灯": 1
  };

  function applyCopy(devices) {
    const byId = {};
    FACTORY_POINTS.forEach(function (p) { byId[p.id] = p; });
    const types = root.PlanTypes.TYPES || {};
    (devices || []).forEach(function (d) {
      const src = byId[d.id];
      if (src) {
        if (src.where) d.where = src.where;
        if (d.type === "strip" || d.type === "linear") {
          refreshShapeSpec(d);
        } else if (src.spec) {
          d.spec = src.spec;
        }
        return;
      }
      const t = types[d.type];
      if (!t) return;
      const spec = String(d.spec || "").trim();
      if (!spec || OLD_GENERIC_SPEC[spec]) {
        if (d.type === "strip" || d.type === "linear") refreshShapeSpec(d);
        else if (t.spec) d.spec = t.spec;
      }
      if (!String(d.where || "").trim() && t.where) d.where = t.where;
    });
    return devices;
  }

  function gang(key, label, lightIds, mode) {
    return { key: key, label: label, lightIds: lightIds.slice(), mode: mode || "switched" };
  }

  const FACTORY_CIRCUITS = [
    { id: "ckt-s1", switchId: "s1", gangs: [
      gang(1, "玄关感应灯", ["n1"], "switched"),
      gang(2, "客餐厅主灯", ["m1"], "switched"),
      gang(3, "走道感应灯", ["n2"], "switched")
    ]},
    { id: "ckt-s2", switchId: "s2", gangs: [
      gang(1, "客餐厅主灯（与入户联动）", ["m1"], "switched"),
      gang(2, "客餐厅灯带", ["st1"], "wireless"),
      gang(3, "餐厅灯（预留）", [], "switched")
    ]},
    { id: "ckt-s3", switchId: "s3", gangs: [
      gang(1, "主卧主灯", ["m2"], "switched"),
      gang(2, "主卧灯带", ["st2"], "wireless")
    ]},
    { id: "ckt-s4", switchId: "s4", gangs: [
      gang(1, "次卧主灯", ["m3"], "switched"),
      gang(2, "次卧灯带", ["st3"], "wireless")
    ]},
    { id: "ckt-s5", switchId: "s5", gangs: [
      gang(1, "厨顶灯", ["w1"], "switched")
    ]},
    { id: "ckt-s6", switchId: "s6", gangs: [
      gang(1, "主卫顶灯", ["w2"], "switched"),
      gang(2, "主卫风暖", ["h1"], "switched")
    ]},
    { id: "ckt-s7", switchId: "s7", gangs: [
      gang(1, "次卫顶灯", ["w3"], "switched"),
      gang(2, "次卫风暖", ["h2"], "switched")
    ]},
    { id: "ckt-s8", switchId: "s8", gangs: [
      gang(1, "洗衣顶灯", ["w4"], "switched")
    ]},
    { id: "ckt-p1", switchId: "p1", gangs: [
      gang(1, "筒射（常通电，屏切场景）", ["sp1", "sp2", "sp3", "sp4", "sp5", "sp6"], "wireless"),
      gang(2, "书房灯带", ["st4"], "wireless")
    ]}
  ];

  root.PlanFactory = {
    DEFAULT_PLAN: clone(DEFAULT_PLAN),
    FACTORY_POINTS: FACTORY_POINTS,
    FACTORY_CIRCUITS: FACTORY_CIRCUITS,
    ROOMS: ROOMS,
    STRIP_GEOM: STRIP_GEOM,
    guessRoom: guessRoom,
    pxToM: pxToM,
    stripSpec: stripSpec,
    linearSpec: linearSpec,
    isAutoStripSpec: isAutoStripSpec,
    isAutoLinearSpec: isAutoLinearSpec,
    refreshShapeSpec: refreshShapeSpec,
    deviceLabel: deviceLabel,
    inventoryMarkdown: inventoryMarkdown,
    COPY_REV: 2,
    applyCopy: applyCopy,
    pointsFor: function (planId) {
      return planId === "nw-902" ? clone(FACTORY_POINTS) : [];
    },
    circuitsFor: function (planId) {
      return planId === "nw-902" ? clone(FACTORY_CIRCUITS) : [];
    }
  };
})(window);
