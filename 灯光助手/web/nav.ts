export type PageId =
  | "home"
  | "downlight"
  | "lmW"
  | "luxLm"
  | "strip"
  | "voltage"
  | "circuit"
  | "house"
  | "glossary"
  | "expert"
  | "settings";

export const TOOLS: Array<{
  id: PageId;
  href: string;
  title: string;
  desc: string;
  cta: string;
  group: "calc" | "plan" | "meta";
}> = [
  { id: "home", href: "/#calculator", title: "房间照明", desc: "按房间尺寸算出总流明，再按基础光、重点光、氛围光拆开。", cta: "计算", group: "calc" },
  { id: "downlight", href: "/downlight.html", title: "筒灯布点", desc: "按层高和光束角排出间距、只数和开孔 75 / 90 mm。", cta: "布点", group: "calc" },
  { id: "lmW", href: "/lumens-watts.html", title: "流明 ↔ 瓦数", desc: "包装上的瓦是耗电。用光效把流明和瓦数互相换。", cta: "换算", group: "calc" },
  { id: "luxLm", href: "/lux-lumens.html", title: "照度 ↔ 流明", desc: "地面要多少 lux，房间一共要多少 lm。带 CU / MF。", cta: "换算", group: "calc" },
  { id: "strip", href: "/strip.html", title: "灯带电源", desc: "24V 灯带长度 × 每米瓦数，电源留 1.2 倍余量。", cta: "计算", group: "calc" },
  { id: "voltage", href: "/voltage.html", title: "电压降", desc: "低压灯带走多远会变暗。看线径、长度和压降百分比。", cta: "计算", group: "calc" },
  { id: "circuit", href: "/circuit.html", title: "回路负荷", desc: "220V 空开按 80% 规则，这一路还能加多少瓦。", cta: "计算", group: "calc" },
  { id: "house", href: "/house.html", title: "整屋方案", desc: "一间一间加入，汇总流明和灯具。可挂户型图。", cta: "规划", group: "plan" },
  { id: "glossary", href: "/glossary.html", title: "术语", desc: "流明、lux、CU、MF、开孔、常通电。", cta: "查阅", group: "meta" },
  { id: "expert", href: "/expert.html", title: "灯师傅", desc: "家装照明顾问。数字走计算器。", cta: "咨询", group: "meta" },
  { id: "settings", href: "/settings.html", title: "设置", desc: "填写本机接口。密钥写在 .env。", cta: "设置", group: "meta" }
];

const LOGO = `<span class="logo-mark" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="7.1" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="12" cy="12" r="3.15" stroke="currentColor" stroke-width="1.4"/>
    <circle cx="12" cy="12" r="1.15" fill="#e8c37a"/>
    <path d="M12 3.1v1.7M12 19.2v1.7M3.1 12h1.7M19.2 12h1.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
  </svg>
</span>`;

function icon(name: "sun" | "moon" | "menu" | "close"): string {
  if (name === "sun") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/></svg>`;
  }
  if (name === "moon") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M16.5 13.5A6.5 6.5 0 0 1 10 5.2 7 7 0 1 0 18.8 14a6.4 6.4 0 0 1-2.3-.5Z"/></svg>`;
  }
  if (name === "close") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h10"/></svg>`;
}

function gear(): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path stroke-linecap="round" d="M12 4.5v1.6M12 17.9v1.6M4.5 12h1.6M17.9 12h1.6M6.4 6.4l1.1 1.1M16.5 16.5l1.1 1.1M17.6 6.4l-1.1 1.1M7.5 16.5l-1.1 1.1"/></svg>`;
}

function headerHtml(active: PageId): string {
  const calcItems = TOOLS.filter((t) => t.group === "calc")
    .map(
      (t) =>
        `<a class="nav-dropdown-item${t.id === active ? " is-active" : ""}" href="${t.href}">${t.title}</a>`
    )
    .join("");
  const isCalc = TOOLS.some((t) => t.group === "calc" && t.id === active);
  return `
    <div class="header-inner">
      <a class="brand" href="/">
        ${LOGO}
        <span class="brand-name">灯光助手<small>家装照明计算</small></span>
      </a>
      <nav class="nav-desktop" aria-label="主导航">
        <div class="nav-item" data-nav>
          <button class="nav-item-trigger${isCalc ? " is-active" : ""}" type="button">计算器 <span class="nav-caret"></span></button>
          <div class="nav-dropdown">${calcItems}</div>
        </div>
        <div class="nav-item"><a class="nav-item-trigger${active === "house" ? " is-active" : ""}" href="/house.html">整屋</a></div>
        <div class="nav-item"><a class="nav-item-trigger${active === "glossary" ? " is-active" : ""}" href="/glossary.html">术语</a></div>
        <div class="nav-item"><a class="nav-item-trigger${active === "expert" ? " is-active" : ""}" href="/expert.html">灯师傅</a></div>
      </nav>
      <div class="header-actions">
        <button class="icon-btn" id="themeBtn" type="button" aria-label="切换深浅色">${icon("moon")}</button>
        <a class="icon-btn" href="/settings.html" aria-label="设置">${gear()}</a>
        <button class="icon-btn mobile-toggle" id="menuBtn" type="button" aria-label="菜单">${icon("menu")}</button>
      </div>
    </div>`;
}

function footerHtml(): string {
  const calc = TOOLS.filter((t) => t.group === "calc")
    .map((t) => `<a class="footer-nav-link" href="${t.href}">${t.title}</a>`)
    .join("");
  const more = TOOLS.filter((t) => t.group !== "calc")
    .map((t) => `<a class="footer-nav-link" href="${t.href}">${t.title}</a>`)
    .join("");
  return `
    <div class="footer-grid">
      <div>
        <div class="footer-brand-title">${LOGO} 灯光助手</div>
        <p class="footer-brand-desc">家装照明计算。220V，开孔 75 / 90 mm。</p>
      </div>
      <div class="footer-nav-grid">
        <div><div class="footer-nav-group-title">计算器</div>${calc}</div>
        <div><div class="footer-nav-group-title">方案</div>${more}</div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>本机 127.0.0.1:9030 · 西北旺 902</span>
      <span>流明法 · CU × MF</span>
    </div>`;
}

function mobileHtml(active: PageId): string {
  const links = TOOLS.map(
    (t) => `<a class="mobile-nav-link${t.id === active ? " is-active" : ""}" href="${t.href}">${t.title}</a>`
  ).join("");
  return `
    <div class="mobile-menu-panel">
      <div class="mobile-menu-header">
        <a class="brand" href="/">${LOGO}<span class="brand-name">灯光助手</span></a>
        <button class="icon-btn" id="menuClose" type="button" aria-label="关闭">${icon("close")}</button>
      </div>
      <div class="mobile-nav-label">全部模块</div>
      ${links}
    </div>`;
}

export function mountChrome(active: PageId): void {
  let header = document.querySelector(".site-header");
  if (!header) {
    header = document.createElement("header");
    header.className = "site-header";
    document.body.prepend(header);
  }
  header.innerHTML = headerHtml(active);

  let mobile = document.querySelector(".mobile-menu");
  if (!mobile) {
    mobile = document.createElement("div");
    mobile.className = "mobile-menu";
    header.after(mobile);
  }
  mobile.innerHTML = mobileHtml(active);

  let footer = document.querySelector(".site-footer");
  if (!footer) {
    footer = document.createElement("footer");
    footer.className = "site-footer";
    document.body.append(footer);
  }
  footer.innerHTML = footerHtml();

  bindChrome();
  bindReveal();
}

export const mountNav = mountChrome;

function bindChrome(): void {
  const header = document.querySelector(".site-header");
  const onScroll = () => header?.classList.toggle("scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  document.querySelectorAll("[data-nav]").forEach((item) => {
    const btn = item.querySelector("button");
    btn?.addEventListener("click", (e) => {
      e.stopPropagation();
      item.classList.toggle("open");
    });
  });
  document.addEventListener("click", () => {
    document.querySelectorAll("[data-nav].open").forEach((el) => el.classList.remove("open"));
  });

  const menu = document.querySelector(".mobile-menu");
  document.getElementById("menuBtn")?.addEventListener("click", () => menu?.classList.add("open"));
  document.getElementById("menuClose")?.addEventListener("click", () => menu?.classList.remove("open"));
  menu?.addEventListener("click", (e) => {
    if (e.target === menu) menu.classList.remove("open");
  });

  const themeBtn = document.getElementById("themeBtn");
  const apply = (dark: boolean) => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (themeBtn) themeBtn.innerHTML = dark ? icon("sun") : icon("moon");
  };
  apply(localStorage.getItem("light-theme") === "dark");
  themeBtn?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme !== "dark";
    localStorage.setItem("light-theme", next ? "dark" : "light");
    apply(next);
  });
}

export function bindReveal(): void {
  const nodes = Array.from(document.querySelectorAll(".reveal"));
  if (!nodes.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  nodes.forEach((el) => io.observe(el));
}

export function toast(text: string): void {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.append(el);
  }
  el.textContent = text;
  el.classList.add("show");
  window.setTimeout(() => el?.classList.remove("show"), 1800);
}

export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
