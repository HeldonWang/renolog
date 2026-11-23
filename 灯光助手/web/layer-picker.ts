import {
  DEFAULT_LAYERS,
  DEFAULT_ROLE_FIXTURES,
  FIXTURE_KIND_LABELS,
  LAYER_KEYS,
  LAYER_LABELS,
  ROLE_FIXTURES,
  type FixtureKind,
  type LayerKey,
  type RoleFixtures
} from "@engine/calc/layers.ts";

const GLYPH: Record<LayerKey, string> = {
  ambient: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/></svg>`,
  accent: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="2.4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  mood: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="10" width="16" height="4" rx="2"/></svg>`
};

function selectedKinds(root: HTMLElement, role: LayerKey): FixtureKind[] {
  return Array.from(root.querySelectorAll<HTMLInputElement>(`input[name="kind-${role}"]:checked`)).map(
    (el) => el.value as FixtureKind
  );
}

function summaryText(kinds: FixtureKind[]): string {
  if (!kinds.length) return "选灯具";
  return kinds.map((kind) => FIXTURE_KIND_LABELS[kind]).join(" + ");
}

function refreshSummaries(root: HTMLElement): void {
  for (const role of LAYER_KEYS) {
    const label = root.querySelector<HTMLElement>(`[data-kind-summary="${role}"]`);
    if (label) label.textContent = summaryText(selectedKinds(root, role));
  }
}

function ensureKind(root: HTMLElement, role: LayerKey): void {
  if (selectedKinds(root, role).length) return;
  const fallback = DEFAULT_ROLE_FIXTURES[role][0];
  const box = root.querySelector<HTMLInputElement>(`input[name="kind-${role}"][value="${fallback}"]`);
  if (box) box.checked = true;
}

export function mountLayerPicker(host: HTMLElement): void {
  host.classList.add("layer-set");
  host.setAttribute("role", "group");
  host.setAttribute("aria-label", "照明角色和灯具");
  host.innerHTML = LAYER_KEYS.map((role) => {
    const meta = LAYER_LABELS[role];
    const defaultOn = DEFAULT_LAYERS.includes(role);
    const chips = ROLE_FIXTURES[role]
      .map((kind) => {
        const checked = defaultOn && DEFAULT_ROLE_FIXTURES[role].includes(kind) ? " checked" : "";
        return `<label class="kind-chip">
          <input type="checkbox" name="kind-${role}" value="${kind}"${checked} />
          <span>${FIXTURE_KIND_LABELS[kind]}</span>
        </label>`;
      })
      .join("");
    return `<article class="layer-card">
      <label class="layer-tile">
        <input type="checkbox" name="layer" value="${role}"${defaultOn ? " checked" : ""} />
        <span class="layer-tile-ui">
          <span class="layer-glyph" aria-hidden="true">${GLYPH[role]}</span>
          <span class="layer-copy"><strong>${meta.title}</strong><small>${meta.hint}</small></span>
        </span>
      </label>
      <details class="layer-kinds">
        <summary>
          <span data-kind-summary="${role}">${summaryText(DEFAULT_ROLE_FIXTURES[role])}</span>
        </summary>
        <div class="kind-chips" role="group" aria-label="${meta.title}用哪些灯">
          ${chips}
        </div>
      </details>
    </article>`;
  }).join("");

  host.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.name === "layer" && target.checked) {
      ensureKind(host, target.value as LayerKey);
    }
    if (target.name.startsWith("kind-")) {
      const role = target.name.slice(5) as LayerKey;
      if (target.checked) {
        const roleBox = host.querySelector<HTMLInputElement>(`input[name="layer"][value="${role}"]`);
        if (roleBox) roleBox.checked = true;
      }
      ensureKind(host, role);
    }
    refreshSummaries(host);
  });
  host.addEventListener("click", (event) => {
    const summary = (event.target as HTMLElement | null)?.closest("summary");
    if (summary) event.stopPropagation();
  });
  refreshSummaries(host);
}

export function readLayerPicker(host: HTMLElement = document.body): {
  layers: LayerKey[];
  roleFixtures: RoleFixtures;
} {
  const root = host.classList.contains("layer-set") ? host : (host.querySelector(".layer-set") ?? host);
  const layers = Array.from(root.querySelectorAll<HTMLInputElement>('input[name="layer"]:checked')).map(
    (el) => el.value as LayerKey
  );
  const roleFixtures: RoleFixtures = {};
  for (const role of LAYER_KEYS) {
    roleFixtures[role] = selectedKinds(root, role);
  }
  return { layers, roleFixtures };
}

export function refreshLayerPicker(host: HTMLElement): void {
  refreshSummaries(host);
}
