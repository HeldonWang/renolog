import { planRoom } from "@engine/calc/room-plan.ts";
import { roomFromPlan, sumHouse, type HouseRoom } from "@engine/calc/house.ts";
import { ROOM_PRESETS } from "@engine/knowledge/home-practice.ts";
import { $, mountChrome, toast } from "./nav.ts";
import { mountLayerPicker, readLayerPicker } from "./layer-picker.ts";

mountChrome("house");

const layerHost = $("layerPicker");
mountLayerPicker(layerHost);

const KEY = "light-house-v1";
const presetSel = $<HTMLSelectElement>("preset");
for (const preset of ROOM_PRESETS) {
  const opt = document.createElement("option");
  opt.value = preset.id;
  opt.textContent = preset.label;
  presetSel.append(opt);
}

function loadRooms(): HouseRoom[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as HouseRoom[];
  } catch {
    return [];
  }
}

function saveRooms(rooms: HouseRoom[]): void {
  localStorage.setItem(KEY, JSON.stringify(rooms));
}

function render(): void {
  const rooms = loadRooms();
  const sum = sumHouse(rooms);
  const board = $("board");
  if (!rooms.length) {
    board.innerHTML = `<div class="plan-empty">
      <div class="plan-empty-title">还没有房间</div>
      <p class="section-lead" style="margin-bottom:0">先选一个预填，点加入。902 的客餐厅、卧室都可以直接加。</p>
    </div>`;
    return;
  }
  board.innerHTML = `
    <div class="calc-card cc-forest">
      <div class="cc-head">整屋汇总</div>
      <div class="cc-grid">
        <div class="result-box"><div class="rb-num">${sum.rooms}</div><div class="rb-label">房间</div></div>
        <div class="result-box rb-hero"><div class="rb-num">${sum.totalLumens.toLocaleString("zh-CN")}<small> lm</small></div><div class="rb-label">总流明</div></div>
        <div class="result-box"><div class="rb-num">${sum.totalWatts}<small> W</small></div><div class="rb-label">总功率</div></div>
        <div class="result-box"><div class="rb-num">${sum.downlightCount}</div><div class="rb-label">筒灯只数</div></div>
      </div>
    </div>
    <div class="calc-card cc-olive">
      <div class="cc-head">房间清单</div>
      <table class="cc-table">
        <tr><th>房间</th><th>尺寸</th><th>流明</th><th>筒灯</th><th>灯带</th><th></th></tr>
        ${rooms
          .map(
            (room) => `<tr>
              <td>${room.name}</td>
              <td>${room.lengthM}×${room.widthM} m</td>
              <td>${room.totalLumens.toLocaleString("zh-CN")}</td>
              <td>${room.downlightCount}</td>
              <td>${room.stripMeters || "—"}</td>
              <td><button class="btn btn-ghost" data-del="${room.id}" type="button">去掉</button></td>
            </tr>`
          )
          .join("")}
      </table>
      <p class="cc-note">灯带合计 ${sum.stripMeters} m。</p>
    </div>`;
  board.querySelectorAll<HTMLButtonElement>("[data-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      saveRooms(loadRooms().filter((room) => room.id !== btn.dataset.del));
      render();
    });
  });
}

$<HTMLFormElement>("addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const preset = ROOM_PRESETS.find((item) => item.id === presetSel.value);
  if (!preset) return;
  const picked = readLayerPicker(layerHost);
  const layers = picked.layers;
  const plan = planRoom({
    lengthM: preset.lengthM,
    widthM: preset.widthM,
    ceilingM: preset.ceilingM,
    room: preset.room,
    layers: layers.length ? layers : ["ambient"],
    roleFixtures: picked.roleFixtures
  });
  const rooms = loadRooms();
  rooms.push(
    roomFromPlan({
      id: `${preset.id}-${Date.now()}`,
      name: preset.label,
      lengthM: preset.lengthM,
      widthM: preset.widthM,
      plan
    })
  );
  saveRooms(rooms);
  toast(`已加入 ${preset.label}`);
  render();
});

$<HTMLInputElement>("planFile").addEventListener("change", () => {
  const file = $<HTMLInputElement>("planFile").files?.[0];
  const box = $("preview");
  const img = $<HTMLImageElement>("previewImg");
  const meta = document.getElementById("fileMeta");
  const dropEl = document.getElementById("fileDrop");
  dropEl?.classList.toggle("is-filled", Boolean(file));
  if (meta) meta.textContent = file ? file.name : "拖进来，或点这里选";
  if (!file) {
    box.hidden = true;
    return;
  }
  if (file.type === "application/pdf") {
    box.hidden = false;
    img.alt = file.name;
    img.removeAttribute("src");
    img.style.display = "none";
    box.querySelector("p")?.remove();
    const p = document.createElement("p");
    p.className = "cc-note";
    p.style.padding = "16px";
    p.textContent = `已挂上 ${file.name}。`;
    box.append(p);
    return;
  }
  img.style.display = "block";
  box.querySelector("p")?.remove();
  img.src = URL.createObjectURL(file);
  box.hidden = false;
});

const drop = document.getElementById("fileDrop");
if (drop) {
  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("is-over");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("is-over");
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const input = $<HTMLInputElement>("planFile");
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event("change"));
  });
}

render();
