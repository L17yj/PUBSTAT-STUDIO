/* PubStat Studio Frontend Controller — Hermès Mega-Menus, Top-Synced Tables & Full Biostat Suite */

const TAB_ORDER = ["home", "data", "health", "stats", "plot", "review", "report"];
const LS_STATS_HISTORY = "pubstat_stats_history_v1";
const LS_PLOT_PRESETS = "pubstat_plot_presets_v1";
const LS_LAST_DATASET = "pubstat_last_dataset_id_v1";

const OP_CATEGORY_META = {
  upload: { label: "資料匯入", badge: "badge-slate" },
  configure: { label: "資料整備", badge: "badge-amber" },
  stats: { label: "統計檢定", badge: "badge-blue" },
  plot: { label: "圖表匯出", badge: "badge-green" },
};

const TEST_LABELS = {
  descriptive: "基本描述統計",
  table1: "基本特性表（Table 1）",
  normality_test: "常態性檢定",
  ttest_ind: "獨立樣本 t 檢定",
  ttest_paired: "成對樣本 t 檢定",
  oneway_anova: "單因子 ANOVA",
  twoway_anova: "雙因子 ANOVA",
  ancova: "共變數分析（ANCOVA）",
  rm_anova: "重複量數 ANOVA（RM-ANOVA）",
  mann_whitney: "Mann-Whitney U",
  wilcoxon: "Wilcoxon 符號等級",
  kruskal_wallis: "Kruskal-Wallis H",
  chi_square: "卡方／Fisher 檢定",
  correlation: "相關係數分析",
  linear_regression: "簡單線性迴歸",
  kaplan_meier: "Kaplan-Meier 存活分析",
  univariate_cox: "單變項 Cox 比例風險迴歸",
  cox_ph: "多變項 Cox 比例風險迴歸",
};

const PLOT_LABELS = {
  box_strip: "箱形＋原始散點",
  bar_points: "長條誤差＋散點",
  violin_strip: "小提琴密度圖",
  point_ci: "點估計誤差線",
  paired_slope: "成對前後測斜率",
  scatter_reg: "散佈線性迴歸",
  stacked_bar: "百分比堆疊長條",
  grouped_bar: "分組計數長條",
  hist_kde: "直方圖＋KDE",
  km_curve: "Kaplan-Meier 存活曲線",
  forest_plot: "森林圖（Forest Plot）",
};

const ROLE_LABELS = {
  continuous: "連續數值",
  categorical: "類別變項",
  binary: "二元變項",
  id: "識別碼",
  datetime: "日期時間",
};

function roleLabelZh(role) {
  return ROLE_LABELS[role] || role || "未分類";
}

const state = {
  activeTab: "home",
  transitionToken: 0,
  openMenu: null,
  menuCloseTimer: null,
  dataset: null,
  historicalDatasets: [],
  historicalOperations: [],
  opsFilterMode: "all", // "all" | "current"
  lastStatsResult: null,
  plotOptions: null,
  sigAnnotations: [],
  groupFilter: null,
  previewTimer: null,
  spotlightIdx: 0,
  spotlightRunning: true,
  spotlightTimer: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(val) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function fmtNum(val, digits = 3) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  return Number(val).toFixed(digits);
}

function showToast(msg, isError = false) {
  const toast = $("#toast");
  toast.textContent = msg;
  toast.style.background = isError
    ? "linear-gradient(135deg, #b52e24, #821d16)"
    : "linear-gradient(135deg, #192938, #273e54)";
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), isError ? 8500 : 3400);
}

const TAB_PORTAL_LABELS = {
  home: "STATION F-00 · DOOR ACTIVE — 驚嚇樓層總控",
  data: "STATION F-01 · DOOR ACTIVE — 門扇對接站與工廠輸送線",
  health: "STATION F-01B · DOOR ACTIVE — 資料健檢與缺失值清理區",
  stats: "STATION F-02 · DOOR ACTIVE — 統計推論檢定站",
  plot: "STATION F-03 · DOOR ACTIVE — 期刊級繪圖工作室",
  review: "STATION F-04 · DOOR ACTIVE — 資料檢視區（全分析彙整）",
  report: "STATION F-05 · DOOR ACTIVE — 可編輯分析報告區",
};

function isPortalFxEnabled() {
  const el = $("#portal-fx-toggle");
  return el ? el.checked : true;
}

function playPortalWarp(targetTab, onMidpoint) {
  const overlay = $("#portal-warp-overlay");
  const labelEl = $("#warp-label");
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!overlay || !isPortalFxEnabled() || reducedMotion) {
    onMidpoint();
    return;
  }

  if (labelEl) labelEl.textContent = TAB_PORTAL_LABELS[targetTab] || "STATION F · DOOR ACTIVE — 正在開啟對接門...";
  overlay.classList.remove("active", "opening");
  void overlay.offsetWidth;
  overlay.classList.add("active");
  playFactoryTone("chime");

  setTimeout(() => {
    overlay.classList.add("opening");
    spawnEnergySparkles(overlay.querySelector(".warp-door-frame") || overlay, 14);
  }, 55);

  setTimeout(() => {
    onMidpoint();
  }, 240);

  setTimeout(() => {
    overlay.classList.remove("active", "opening");
  }, 520);
}

/* =========================================================================
 * Monsters, Inc. 3D Interactive Engine:
 * - Cursor-tracking 3D Stat-Eye Mascot (with natural blink & bounce)
 * - Live 3D Energy Canister Meter (charges on Upload -> Stats -> Export!)
 * - 3D Perspective Tilt & Glare on Closet Door Cards & Plot Preview
 * - Celebratory Energy Sparkle Particle Bursts
 * - Optional Pure Web Audio API Factory Synth SFX
 * - Animated Overhead Monorail Door Vault & CODE 23-19 Alert
 * - Interactive Animated Data Conveyor Belt (Variables Mode & Rows Mode)
 * ========================================================================= */

let currentEnergyPct = 24;
let sfxEnabled = false;
let audioCtx = null;

const beltState = {
  mode: "vars", // "vars" | "rows"
  playing: true,
  hoverPaused: false,
  direction: 1, // 1 = forward, -1 = reverse
  speed: 1.0,
  rafId: null,
  lastTs: 0,
  dragging: false,
  dragStartX: 0,
  dragStartScroll: 0,
};

function _playGlassNote(ctx, freq, startTime, duration, volume = 0.055) {
  // Crisp warm harmonic glass/marimba chime (clean sine fundamental + subtle 2x overtone)
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  const gain2 = ctx.createGain();

  osc1.type = "sine";
  osc2.type = "sine";
  osc1.frequency.setValueAtTime(freq, startTime);
  osc2.frequency.setValueAtTime(freq * 2, startTime);

  gain1.gain.setValueAtTime(0.0001, startTime);
  gain1.gain.linearRampToValueAtTime(volume, startTime + 0.012);
  gain1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  gain2.gain.setValueAtTime(0.0001, startTime);
  gain2.gain.linearRampToValueAtTime(volume * 0.22, startTime + 0.008);
  gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.55);

  osc1.connect(gain1);
  osc2.connect(gain2);
  gain1.connect(ctx.destination);
  gain2.connect(ctx.destination);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.02);
  osc2.stop(startTime + duration + 0.02);
}

function playFactoryTone(kind = "chime") {
  if (!sfxEnabled) return;
  try {
    // Pure crisp glass "ding-ding" chime (no scream audio)
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    if (kind === "surge" || currentEnergyPct >= 100) {
      _playGlassNote(audioCtx, 880.0, now, 0.16, 0.055);
      _playGlassNote(audioCtx, 1174.66, now + 0.085, 0.24, 0.06);
    } else if (kind === "2319") {
      _playGlassNote(audioCtx, 659.25, now, 0.14, 0.06);
      _playGlassNote(audioCtx, 523.25, now + 0.11, 0.2, 0.06);
    } else {
      _playGlassNote(audioCtx, 987.77, now, 0.12, 0.045);
      _playGlassNote(audioCtx, 1318.51, now + 0.075, 0.18, 0.045);
    }
  } catch {
    /* ignore audio playback restrictions */
  }
}

function triggerCode2319(customText = "偵測到研究資料遺漏值警戒！怪獸淨化小隊已就位！") {
  const banner = $("#code-2319-banner");
  const textEl = $("#code-2319-text");
  if (textEl) textEl.textContent = customText;
  document.body.classList.remove("alert-2319");
  void document.body.offsetWidth;
  document.body.classList.add("alert-2319");
  banner?.classList.add("show");
  playFactoryTone("2319");
  spawnEnergySparkles($("#energy-canister-widget") || document.body, 16);
  clearTimeout(triggerCode2319._timer);
  triggerCode2319._timer = setTimeout(() => {
    banner?.classList.remove("show");
    document.body.classList.remove("alert-2319");
  }, 2600);
}

function initOverheadDoorVault() {
  const track = $("#overhead-door-track");
  if (!track) return;

  const doors = [
    { name: "STATION F-01", sub: "獨立樣本 t 檢定", icon: "✿", color: "#c46d80", action: "test", value: "ttest_ind" },
    { name: "STATION F-02", sub: "單因子 ANOVA", icon: "", color: "#9e6b43", action: "test", value: "oneway_anova" },
    { name: "STATION F-03", sub: "雙因子 ANOVA", icon: "", color: "#365f7a", action: "test", value: "twoway_anova" },
    { name: "STATION F-04", sub: "卡方 / Fisher", icon: "", color: "#7c5236", action: "test", value: "chi_square" },
    { name: "STATION F-05", sub: "Kruskal-Wallis", icon: "", color: "#a49279", action: "test", value: "kruskal_wallis" },
    { name: "STATION F-06", sub: "線性迴歸 OLS", icon: "", color: "#446e5b", action: "test", value: "linear_regression" },
    { name: "STATION F-07", sub: "Box + Strip 圖", icon: "", color: "#b98422", action: "plot", value: "box_strip" },
    { name: "STATION F-08", sub: "成對斜率圖", icon: "", color: "#5e4131", action: "plot", value: "paired_slope" },
  ];

  // Duplicate list twice for seamless infinite CSS overhead glide
  const allDoors = [...doors, ...doors];
  track.innerHTML = allDoors
    .map(
      (d) => `
      <button type="button" class="vault-mini-door" data-vault-action="${d.action}" data-vault-val="${d.value}">
        <span class="vault-door-swatch" style="background:${d.color};">${d.icon}</span>
        <span class="vault-door-copy">
          <span class="vault-door-title">${esc(d.name)}</span>
          <span class="vault-door-sub">${esc(d.sub)}</span>
        </span>
      </button>`
    )
    .join("");

  $$(".vault-mini-door").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.vaultAction;
      const val = btn.dataset.vaultVal;
      playFactoryTone("chime");
      spawnEnergySparkles(btn, 10);
      setEnergyLevel(Math.min(100, currentEnergyPct + 8), { surge: false });
      const stName = btn.querySelector(".vault-door-title")?.textContent || "DOOR";
      if (action === "test") {
        switchTab("stats");
        $("#test-type").value = val;
        renderStatsDynamicFields();
        showToast(`🚪 已鎖定 ${stName} → ${TEST_LABELS[val] || val}`);
      } else {
        switchTab("plot");
        $("#plot-type").value = val;
        if (state.dataset) schedulePlotPreview(120);
        showToast(`🚪 已鎖定 ${stName} → ${PLOT_LABELS[val] || val}`);
      }
    });
  });
}

function updateBeltTreadVisual() {
  const tread = $("#conveyor-tread");
  const statusText = $("#belt-status-text");
  const playBtn = $("#btn-belt-play");
  const revBtn = $("#btn-belt-reverse");
  const isActuallyMoving = beltState.playing && !beltState.hoverPaused && !beltState.dragging;

  if (tread) {
    tread.classList.toggle("paused", !isActuallyMoving);
    tread.classList.toggle("reversed", beltState.direction < 0);
    const treadBelt = tread.querySelector(".tread-belt");
    const dur = Math.max(0.35, 1.2 / beltState.speed);
    if (treadBelt) treadBelt.style.animationDuration = `${dur.toFixed(2)}s`;
    tread.querySelectorAll(".roller-gear").forEach((g) => {
      g.style.animationDuration = `${(dur * 1.45).toFixed(2)}s`;
    });
  }
  if (playBtn) playBtn.textContent = beltState.playing ? "⏸ 暫停輸送" : "▶ 啟動輸送";
  if (revBtn) revBtn.textContent = beltState.direction > 0 ? "⇄ 方向：正向" : "⇄ 方向：倒轉";
  if (statusText) {
    if (!beltState.playing) statusText.textContent = "輸送帶已手動暫停 · 可拖曳或點擊卡片";
    else if (beltState.hoverPaused) statusText.textContent = "偵測到檢閱焦點 · 已自動暫停方便操作";
    else statusText.textContent = `輸送帶運轉中 (${beltState.speed.toFixed(1)}x) · 滑鼠移入自動暫停`;
  }
}

function startConveyorLoop() {
  if (beltState.rafId) cancelAnimationFrame(beltState.rafId);
  beltState.lastTs = performance.now();

  const tick = (now) => {
    const dt = Math.min(0.05, (now - beltState.lastTs) / 1000);
    beltState.lastTs = now;

    const viewport = $("#conveyor-viewport");
    if (
      viewport &&
      state.activeTab === "data" &&
      state.dataset &&
      beltState.playing &&
      !beltState.hoverPaused &&
      !beltState.dragging
    ) {
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      if (maxScroll > 8) {
        const pxPerSec = 52 * beltState.speed * beltState.direction;
        let nextLeft = viewport.scrollLeft + pxPerSec * dt;
        if (beltState.direction > 0 && nextLeft >= maxScroll - 1) {
          nextLeft = 0;
        } else if (beltState.direction < 0 && nextLeft <= 1) {
          nextLeft = maxScroll;
        }
        viewport.scrollLeft = nextLeft;
      }
    }
    beltState.rafId = requestAnimationFrame(tick);
  };
  beltState.rafId = requestAnimationFrame(tick);
}

function renderDataConveyorBelt() {
  const track = $("#conveyor-track");
  const spotlight = $("#conveyor-spotlight");
  if (!track || !state.dataset) return;

  const data = state.dataset;
  const roleBadgeMap = {
    continuous: { cls: "badge-blue", text: "連續變項" },
    categorical: { cls: "badge-pink", text: "類別變項" },
    binary: { cls: "badge-green", text: "二元變項" },
    id: { cls: "badge-purple", text: "識別碼" },
    datetime: { cls: "badge-yellow", text: "日期時間" },
  };

  if (beltState.mode === "vars") {
    track.innerHTML = data.columns
      .map((c, idx) => {
        const rMeta = roleBadgeMap[c.role] || { cls: "badge-slate", text: c.role };
        const options = Object.entries(ROLE_LABELS)
          .map(([val, lbl]) => `<option value="${val}" ${c.role === val ? "selected" : ""}>${lbl}</option>`)
          .join("");
        const samples = c.sample_values.map((v) => esc(v)).join(" · ");
        return `
          <div class="belt-card role-${esc(c.role)}" data-belt-var-idx="${idx}">
            <div class="belt-card-head">
              <span class="belt-card-title" title="${esc(c.name)}">${esc(c.name)}</span>
              <span class="badge ${rMeta.cls}">${rMeta.text}</span>
            </div>
            <div class="belt-card-stats">
              <div class="belt-mini-stat">有效 n：<strong>${c.non_null_count}</strong></div>
              <div class="belt-mini-stat">遺漏：<strong style="color:${c.missing_count > 0 ? "#c9372c" : "#1fa866"};">${c.missing_count} (${c.missing_pct}%)</strong></div>
              <div class="belt-mini-stat">水準數：<strong>${c.n_unique}</strong></div>
              <div class="belt-mini-stat">偵測：<strong>${esc(roleLabelZh(c.auto_role))}</strong></div>
            </div>
            <div class="belt-samples-preview" title="${samples}">範例：${samples || "—"}</div>
            <select class="belt-role-select" data-col="${esc(c.name)}" aria-label="調整 ${esc(c.name)} 型態">
              ${options}
            </select>
          </div>
        `;
      })
      .join("");

    $$(".belt-role-select").forEach((sel) => {
      sel.addEventListener("click", (e) => e.stopPropagation());
      sel.addEventListener("focus", () => {
        beltState.hoverPaused = true;
        updateBeltTreadVisual();
      });
      sel.addEventListener("blur", () => {
        beltState.hoverPaused = false;
        updateBeltTreadVisual();
      });
      sel.addEventListener("change", (e) => {
        e.stopPropagation();
        playFactoryTone("chime");
        configureDataset({ role_overrides: { [sel.dataset.col]: sel.value } });
      });
    });

    $$(".belt-card[data-belt-var-idx]").forEach((card) => {
      card.addEventListener("click", () => {
        const col = data.columns[Number(card.dataset.beltVarIdx)];
        if (!col || !spotlight) return;
        playFactoryTone("chime");
        spotlight.classList.remove("hidden");
        spotlight.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap;">
            <div>
              <strong style="color:var(--steel-dark); font-size:0.96rem;">⚙️ 聚焦檢閱變項：${esc(col.name)}</strong>
              <span style="margin-left:0.5rem; font-size:0.8rem; color:var(--ink-muted);">
                型態：${esc(roleLabelZh(col.role))} ｜ 有效樣本：${col.non_null_count} ｜ 遺漏：${col.missing_count} (${col.missing_pct}%) ｜ 不重複水準：${col.n_unique}
              </span>
            </div>
            <button type="button" class="btn btn-secondary btn-xs" id="btn-close-spotlight">關閉檢閱</button>
          </div>
          <div style="margin-top:0.4rem; font-size:0.82rem; color:var(--ink);">
            觀測值範例：${col.sample_values.map((v) => `<span class="badge badge-blue" style="margin-right:4px;">${esc(v)}</span>`).join("")}
          </div>
        `;
        $("#btn-close-spotlight")?.addEventListener("click", () => spotlight.classList.add("hidden"));
      });
    });
  } else {
    const colNames = data.columns.map((c) => c.name);
    track.innerHTML = data.preview
      .map((row, idx) => {
        const naCount = colNames.filter((col) => row[col] === null || row[col] === undefined).length;
        const kvs = colNames
          .slice(0, 8)
          .map((col) => {
            const v = row[col];
            const isNa = v === null || v === undefined;
            return `<div class="belt-kv"><span class="belt-kv-k">${esc(col)}</span><span class="belt-kv-v ${isNa ? "is-na" : ""}">${isNa ? "NA" : esc(v)}</span></div>`;
          })
          .join("");
        return `
          <div class="belt-card pod-sample ${naCount > 0 ? "pod-has-missing" : ""}" data-belt-row-idx="${idx}">
            <div class="belt-card-head">
              <span class="belt-card-title">🔋 樣本能量罐 #${String(idx + 1).padStart(2, "0")}</span>
              ${naCount > 0 ? `<span class="badge badge-yellow">遺漏 ${naCount}</span>` : `<span class="badge badge-green">完整</span>`}
            </div>
            <div class="belt-row-kv-list">${kvs}</div>
          </div>
        `;
      })
      .join("");

    $$(".belt-card[data-belt-row-idx]").forEach((card) => {
      card.addEventListener("click", () => {
        const idx = Number(card.dataset.beltRowIdx);
        const row = data.preview[idx];
        if (!row || !spotlight) return;
        playFactoryTone("chime");
        spotlight.classList.remove("hidden");
        const pills = colNames
          .map((col) => {
            const v = row[col];
            const isNa = v === null || v === undefined;
            return `<span class="badge ${isNa ? "badge-yellow" : "badge-blue"}" style="margin:2px;">${esc(col)}: ${isNa ? "NA" : esc(v)}</span>`;
          })
          .join("");
        spotlight.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; margin-bottom:0.45rem;">
            <strong style="color:var(--steel-dark);">🔋 樣本能量罐 #${String(idx + 1).padStart(2, "0")} 完整觀測值</strong>
            <button type="button" class="btn btn-secondary btn-xs" id="btn-close-spotlight">關閉檢閱</button>
          </div>
          <div>${pills}</div>
        `;
        $("#btn-close-spotlight")?.addEventListener("click", () => spotlight.classList.add("hidden"));
      });
    });
  }

  // Also update compact mini variable conveyor ribbon on Stats Floor
  const miniWrap = $("#stats-mini-belt-wrap");
  const miniItems = $("#stats-mini-belt-items");
  if (miniWrap && miniItems) {
    miniWrap.classList.remove("hidden");
    miniItems.innerHTML = data.columns
      .map((c) => {
        const dotColor =
          c.role === "continuous"
            ? "#38b2d4"
            : c.role === "categorical"
            ? "#d4798c"
            : c.role === "binary"
            ? "#30e088"
            : "#f5c33c";
        return `<span class="mini-belt-chip" title="型態：${esc(c.role)}｜遺漏：${c.missing_count}"><span style="width:8px; height:8px; border-radius:50%; background:${dotColor};"></span>${esc(c.name)}${c.missing_count > 0 ? ` <span style="color:#f5c33c;">(${c.missing_count} NA)</span>` : ""}</span>`;
      })
      .join("");
  }

  updateBeltTreadVisual();
}

function initConveyorControls() {
  const viewport = $("#conveyor-viewport");

  $("#btn-belt-mode-vars")?.addEventListener("click", () => {
    beltState.mode = "vars";
    $("#btn-belt-mode-vars")?.classList.add("btn-gold", "active-belt-mode");
    $("#btn-belt-mode-vars")?.classList.remove("btn-secondary");
    $("#btn-belt-mode-rows")?.classList.remove("btn-gold", "active-belt-mode");
    $("#btn-belt-mode-rows")?.classList.add("btn-secondary");
    playFactoryTone("chime");
    renderDataConveyorBelt();
  });

  $("#btn-belt-mode-rows")?.addEventListener("click", () => {
    beltState.mode = "rows";
    $("#btn-belt-mode-rows")?.classList.add("btn-gold", "active-belt-mode");
    $("#btn-belt-mode-rows")?.classList.remove("btn-secondary");
    $("#btn-belt-mode-vars")?.classList.remove("btn-gold", "active-belt-mode");
    $("#btn-belt-mode-vars")?.classList.add("btn-secondary");
    playFactoryTone("chime");
    renderDataConveyorBelt();
  });

  $("#btn-belt-play")?.addEventListener("click", () => {
    beltState.playing = !beltState.playing;
    playFactoryTone("chime");
    updateBeltTreadVisual();
  });

  $("#btn-belt-reverse")?.addEventListener("click", () => {
    beltState.direction *= -1;
    playFactoryTone("chime");
    updateBeltTreadVisual();
  });

  $("#btn-belt-prev")?.addEventListener("click", () => {
    viewport?.scrollBy({ left: -320, behavior: "smooth" });
  });

  $("#btn-belt-next")?.addEventListener("click", () => {
    viewport?.scrollBy({ left: 320, behavior: "smooth" });
  });

  $("#belt-speed-range")?.addEventListener("input", (e) => {
    beltState.speed = parseFloat(e.target.value || "1.0");
    const lbl = $("#belt-speed-label");
    if (lbl) lbl.textContent = `${beltState.speed.toFixed(1)}x`;
    updateBeltTreadVisual();
  });

  if (viewport) {
    viewport.addEventListener("mouseenter", () => {
      beltState.hoverPaused = true;
      updateBeltTreadVisual();
    });
    viewport.addEventListener("mouseleave", () => {
      beltState.hoverPaused = false;
      beltState.dragging = false;
      updateBeltTreadVisual();
    });
    viewport.addEventListener("mousedown", (e) => {
      if (e.target.closest("select, button")) return;
      beltState.dragging = true;
      beltState.dragStartX = e.pageX - viewport.offsetLeft;
      beltState.dragStartScroll = viewport.scrollLeft;
      updateBeltTreadVisual();
    });
    window.addEventListener("mouseup", () => {
      if (beltState.dragging) {
        beltState.dragging = false;
        updateBeltTreadVisual();
      }
    });
    viewport.addEventListener("mousemove", (e) => {
      if (!beltState.dragging) return;
      e.preventDefault();
      const x = e.pageX - viewport.offsetLeft;
      viewport.scrollLeft = beltState.dragStartScroll - (x - beltState.dragStartX) * 1.3;
    });
  }

  startConveyorLoop();
}

function spawnEnergySparkles(originEl, count = 14) {
  const layer = $("#sparkle-layer");
  if (!layer || !originEl) return;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  const rect = originEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = ["#f5c33c", "#e2a218", "#30e088", "#38b2d4", "#fff0a8"];
  const glyphs = ["⚡", "✦", "◆", "●", "★"];

  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "sparkle-glyph";
    el.textContent = glyphs[i % glyphs.length];
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 42 + Math.random() * 78;
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
    el.style.color = colors[i % colors.length];
    el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    el.style.setProperty("--dy", `${Math.sin(angle) * dist - 18}px`);
    el.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 260)}deg`);
    layer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }
}

function setEnergyLevel(pct, { surge = false, sparkleFrom = null } = {}) {
  const prevPct = currentEnergyPct;
  const clamped = Math.max(12, Math.min(100, Math.round(pct)));
  currentEnergyPct = clamped;
  const fill = $("#canister-fill");
  const label = $("#canister-pct");
  const widget = $("#energy-canister-widget");

  if (fill) {
    fill.style.height = `${clamped}%`;
    fill.classList.toggle("full", clamped >= 95);
  }
  if (label) {
    label.textContent = clamped >= 100 ? "MAX!" : `${clamped}%`;
  }
  const justHitMax = prevPct < 100 && clamped >= 100;
  if ((surge || justHitMax) && widget) {
    widget.classList.remove("surge");
    void widget.offsetWidth;
    widget.classList.add("surge");
    playFactoryTone("surge");
    spawnEnergySparkles(sparkleFrom || widget, clamped >= 95 ? 20 : 12);
  }
}

function initMonsters3DInteractions() {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  initOverheadDoorVault();
  initConveyorControls();

  // SFX Toggle (Clean glass ding-ding chime only)
  $("#btn-sfx-toggle")?.addEventListener("click", (e) => {
    sfxEnabled = !sfxEnabled;
    const btn = e.currentTarget;
    btn.setAttribute("aria-pressed", String(sfxEnabled));
    btn.textContent = sfxEnabled ? "🔊 音效開" : "🔇 音效";
    if (sfxEnabled) playFactoryTone("surge");
    showToast(sfxEnabled ? "🔊 已開啟清脆玻璃叮叮音效" : "🔇 已關閉音效");
  });

  // CODE 23-19 Easter Egg & Hero Belt Jump
  $("#btn-trigger-2319")?.addEventListener("click", () => {
    const missTotal = state.dataset
      ? state.dataset.columns.reduce((acc, c) => acc + c.missing_count, 0)
      : 0;
    const msg =
      missTotal > 0
        ? `CODE 23-19！現行資料集共有 ${missTotal} 格遺漏值，請前往資料輸送帶檢閱處置！`
        : "CODE 23-19 演習！所有能量罐數值潔淨無污染，可以安心跑檢定！";
    triggerCode2319(msg);
  });

  $("#hero-btn-goto-belt")?.addEventListener("click", () => {
    playFactoryTone("chime");
    switchTab("data");
  });

  // 1. Authentic Caged Green Scare Floor Signal Lamp Interaction
  const signalLamp = $("#station-signal-lamp");
  signalLamp?.addEventListener("click", () => {
    signalLamp.classList.remove("lamp-pulse");
    void signalLamp.offsetWidth;
    signalLamp.classList.add("lamp-pulse");
    setTimeout(() => signalLamp.classList.remove("lamp-pulse"), 520);
    const nextPct = currentEnergyPct >= 100 ? 35 : Math.min(100, currentEnergyPct + 16);
    setEnergyLevel(nextPct, { surge: true, sparkleFrom: signalLamp });
    showToast(`⚡ Monsters, Inc. 廠徽啟動！能量瓶已充能至 ${nextPct}%`);
  });

  // 2. Clickable Energy Canister Widget
  $("#energy-canister-widget")?.addEventListener("click", (e) => {
    const nextPct = currentEnergyPct >= 100 ? 28 : Math.min(100, currentEnergyPct + 20);
    setEnergyLevel(nextPct, { surge: true, sparkleFrom: e.currentTarget });
    showToast(nextPct >= 100 ? "⚡ LAUGH POWER 滿載 100%！準備投稿頂級期刊！" : `⚡ 能量集氣罐充能至 ${nextPct}%`);
  });

  // 3. 3D Mouse-Tracking Perspective Tilt & Glare
  if (!reducedMotion) {
    $$(".js-tilt-3d").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 10;
        const ry = (px - 0.5) * 10;
        card.style.transform = `translateY(-5px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });

    const plotCanvas = $("#plot-canvas");
    if (plotCanvas) {
      plotCanvas.addEventListener("mousemove", (e) => {
        const tiltOn = $("#plot-3d-tilt-toggle")?.checked;
        const img = plotCanvas.querySelector("img");
        if (!img) return;
        if (!tiltOn) {
          img.style.transform = "";
          return;
        }
        const rect = plotCanvas.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 6;
        const ry = (px - 0.5) * 6;
        img.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.015)`;
      });
      plotCanvas.addEventListener("mouseleave", () => {
        const img = plotCanvas.querySelector("img");
        if (img) img.style.transform = "";
      });
    }
  }

  initScareFloorHeroAnimation();
  initCrewRosterDirectory();
  initPlotInspectorTabs();
}

function initPlotInspectorTabs() {
  const tabs = $$("#plot-inspector-tabs .inspector-tab");
  const sections = $$("#plot-inspector-body .control-section");
  const scrollBody = $("#plot-inspector-body");
  if (!tabs.length || !sections.length) return;

  function applyGroup(group) {
    tabs.forEach((btn) => {
      const active = btn.dataset.plotGroup === group;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    sections.forEach((sec) => {
      const show = group === "all" || sec.dataset.inspectorGroup === group;
      sec.classList.toggle("group-hidden", !show);
      if (show) sec.open = true;
    });
    if (scrollBody) scrollBody.scrollTop = 0;
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyGroup(btn.dataset.plotGroup || "core");
    });
  });

  applyGroup("core");
}

/* =========================================================================
 * 60 FPS 1:1 Monsters, Inc. Scare Floor & Overhead Door Vault Live Animation
 * (Replaces static hero image with authentic mechanical cinema sequence
 *  + optional zero-distortion local official MP4 / GIF / Image playback)
 * ========================================================================= */
const SCARE_FLOOR_DOORS = [
  {
    id: "boo",
    code: "F-01 · 阿布（BOO）",
    desc: "復古手繪小花木門開啟 — 對應 Seaborn 期刊繪圖工作室與資料入口",
    imgSrc: "static/assets/characters/boo.gif",
    workspaceLabel: "前往期刊繪圖室 →",
    workspaceAction: "plot",
    woodTop: "#ce7a8d",
    woodBot: "#a85468",
    trim: "#7e3849",
    accent: "#f7e8ec",
    hasDaisies: true,
    hasSpots: false,
  },
  {
    id: "sulley",
    code: "F-02 · 毛怪（SULLEY）",
    desc: "主控木門開啟 — 對應 SPSS / Prism 對標統計推論核心",
    imgSrc: "static/assets/characters/sulley.gif",
    workspaceLabel: "前往統計推論站 →",
    workspaceAction: "stats",
    woodTop: "#2486a8",
    woodBot: "#155975",
    trim: "#0e3b4f",
    accent: "#7f56ab",
    hasDaisies: false,
    hasSpots: true,
  },
  {
    id: "mike",
    code: "F-03 · 大眼仔（MIKE）",
    desc: "工廠品管檢驗門開啟 — 對應滾軸資料輸送帶、變項判定與有效樣本 n 核對",
    imgSrc: "static/assets/characters/mike.gif",
    workspaceLabel: "前往工廠輸送帶 →",
    workspaceAction: "data",
    woodTop: "#6ca63d",
    woodBot: "#487424",
    trim: "#2d4c14",
    accent: "#d6f2b6",
    hasDaisies: false,
    hasSpots: false,
  },
  {
    id: "roz",
    code: "F-04 · 羅茲（ROZ）",
    desc: "CDA 檔案總管門開啟 — 對應本機永久歷史資料集與分析稽核紀錄",
    imgSrc: "static/assets/characters/roz.gif",
    workspaceLabel: "開啟羅茲檔案室 →",
    workspaceAction: "history",
    woodTop: "#a47f3d",
    woodBot: "#735522",
    trim: "#4c3612",
    accent: "#c94a3b",
    hasDaisies: false,
    hasSpots: false,
  },
  {
    id: "celia",
    code: "F-05 · 西莉亞（CELIA）",
    desc: "大廳總機導覽門開啟 — 對應 11 種統計分析與 9 種圖表快捷導覽",
    imgSrc: "static/assets/characters/celia.gif",
    workspaceLabel: "展開檢定選單 ▾",
    workspaceAction: "stats-menu",
    woodTop: "#7e619e",
    woodBot: "#553d70",
    trim: "#39264d",
    accent: "#dfd2f2",
    hasDaisies: false,
    hasSpots: false,
  },
  {
    id: "randall",
    code: "F-06 · 藍道（RANDALL）",
    desc: "隱藏異常偵測門開啟 — 對應 Shapiro-Wilk、Levene 異質性與遺漏值檢核",
    imgSrc: "static/assets/characters/randall.gif",
    workspaceLabel: "前往統計檢定檢核 →",
    workspaceAction: "stats-diagnostics",
    woodTop: "#524685",
    woodBot: "#322959",
    trim: "#1f193b",
    accent: "#3ca7c9",
    hasDaisies: false,
    hasSpots: false,
  },
];

let triggerHeroDoorAnimation = null;

function initScareFloorHeroAnimation() {
  const canvas = $("#scare-floor-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const phaseEl = $("#hero-anim-phase");
  const liveBadgeEl = $("#cinema-live-badge");
  const charTagEl = $("#hero-anim-char-tag");
  const charDescEl = $("#hero-anim-char-desc");
  const standbyPrompt = $("#cinema-standby-prompt");
  const charReveal = $("#hero-char-reveal");
  const charRevealImg = $("#hero-char-reveal-img");
  const charRevealVideo = $("#hero-char-reveal-video");
  const customVideo = $("#hero-custom-video");
  const customImg = $("#hero-custom-img");
  const resetMediaBtn = $("#btn-hero-reset-media");
  const toggleBtn = $("#btn-anim-toggle");
  const closeDoorBtn = $("#btn-anim-close-door");
  const gotoWorkspaceBtn = $("#btn-anim-goto-workspace");

  // Preload all 6 official character images & auto-sync with backend disk GIFs
  const preloadedCharImgs = {};
  function refreshPreloadedChar(door) {
    const im = new Image();
    im.src = door.imgSrc;
    preloadedCharImgs[door.id] = im;
  }
  SCARE_FLOOR_DOORS.forEach((d) => {
    d.isAnimated = d.imgSrc.toLowerCase().includes(".gif");
    d.isVideo = false;
    refreshPreloadedChar(d);
  });

  function applyServerCharacterMedia(charMap) {
    if (!charMap) return;
    SCARE_FLOOR_DOORS.forEach((d) => {
      const info = charMap[d.id];
      if (!info || !info.url) return;
      d.imgSrc = info.url;
      d.isAnimated = Boolean(info.is_animated);
      d.isVideo = Boolean(info.is_video);
      refreshPreloadedChar(d);
      if (!d.isVideo) {
        $$(`[data-crew-avatar="${d.id}"] img`).forEach((imgEl) => {
          imgEl.src = info.url;
        });
      }
    });
  }

  window.__applyServerCharacterMedia = applyServerCharacterMedia;

  fetch("/api/characters/media")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.characters) applyServerCharacterMedia(data.characters);
      if (data && data.can_upload === false) {
        $$(".js-crew-gif-upload").forEach((btn) => btn.classList.add("hidden"));
      }
    })
    .catch(() => {});

  const footerHost = $("#footer-host-label");
  if (footerHost && window.location && window.location.host) {
    footerHost.textContent = window.location.host;
  }

  // State machine: "standby" | "opening" | "showcasing" | "closing"
  let mode = "standby";
  let doorIndex = 0;
  let playing = false; // Strictly stays idle until user clicks a designated wooden door!
  let customMediaActive = false;
  let animElapsed = 0;
  let closeElapsed = 0;
  let globalTime = 0;
  let lastTs = performance.now();
  let clampSparkFired = false;
  let revealShown = false;
  let customObjectUrl = null;

  const dustMotes = Array.from({ length: 36 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 0.9 + Math.random() * 2.1,
    vx: 6 + Math.random() * 14,
    vy: 3 + Math.random() * 9,
    alpha: 0.16 + Math.random() * 0.42,
  }));

  const sparks = [];
  function emitClampSparks(cx, cy) {
    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 135;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  const bgDoors = Array.from({ length: 10 }, (_, i) => ({
    x: i * 118,
    color: ["#8c5f3c", "#6c4b36", "#9a7a5c", "#4b697d", "#b28d6a"][i % 5],
  }));
  const fgDoors = Array.from({ length: 8 }, (_, i) => ({
    x: i * 155,
    color: ["#b0794d", "#c46d80", "#3a6885", "#8a5a3a", "#a89882", "#527a66", "#ba8d32", "#6b4735"][i % 8],
  }));

  function setStandbyUI() {
    mode = "standby";
    playing = false;
    revealShown = false;
    standbyPrompt?.classList.remove("hidden-standby");
    charReveal?.classList.remove("visible", "playing", "paused");
    toggleBtn?.classList.add("hidden");
    closeDoorBtn?.classList.add("hidden");
    gotoWorkspaceBtn?.classList.add("hidden");
    $$(".cinema-door-btn").forEach((b) => b.classList.remove("active"));
    if (liveBadgeEl) {
      liveBadgeEl.innerHTML = `<span class="status-lamp standby"></span>SCARE FLOOR F · STANDBY`;
    }
    if (phaseEl) phaseEl.textContent = "等待點選指定角色木門...";
    if (charTagEl) charTagEl.textContent = "DOOR BAY READY";
    if (charDescEl) charDescEl.textContent = "點擊下方任一木門（阿布／毛怪／大眼仔／羅茲／西莉亞／藍道）開始播放";
    drawFrame(0);
  }

  function openCharacterDoor(charId) {
    const idx = SCARE_FLOOR_DOORS.findIndex((d) => d.id === charId);
    if (idx < 0) return;
    if (customMediaActive) resetCustomMedia();

    doorIndex = idx;
    const door = SCARE_FLOOR_DOORS[doorIndex];
    mode = "opening";
    playing = true;
    animElapsed = 0;
    clampSparkFired = false;
    revealShown = false;

    standbyPrompt?.classList.add("hidden-standby");
    charReveal?.classList.remove("visible", "playing", "paused", "is-native-animated", "is-static-still");
    if (charRevealVideo) {
      charRevealVideo.pause();
      charRevealVideo.removeAttribute("src");
      charRevealVideo.classList.add("hidden");
    }
    if (charRevealImg) {
      charRevealImg.classList.remove("hidden");
      charRevealImg.src = "";
    }

    toggleBtn?.classList.remove("hidden");
    if (toggleBtn) toggleBtn.textContent = "⏸ 暫停動畫";
    closeDoorBtn?.classList.remove("hidden");
    gotoWorkspaceBtn?.classList.add("hidden");
    if (gotoWorkspaceBtn) {
      gotoWorkspaceBtn.textContent = door.workspaceLabel || "前往作業區 →";
      gotoWorkspaceBtn.dataset.workspaceAction = door.workspaceAction || "stats";
    }

    $$(".cinema-door-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.animChar === door.id);
    });
    if (liveBadgeEl) {
      liveBadgeEl.innerHTML = `<span class="status-lamp"></span>DOOR ACTIVE · PLAYING`;
    }
    if (charTagEl) charTagEl.textContent = door.code;
    if (charDescEl) charDescEl.textContent = door.desc;

    playFactoryTone("chime");
    setEnergyLevel(Math.min(100, currentEnergyPct + 10), { surge: false });
  }

  function closeCharacterDoor() {
    if (mode === "standby") return;
    mode = "closing";
    playing = true;
    closeElapsed = 0;
    revealShown = false;
    charReveal?.classList.remove("visible", "playing", "paused");
    gotoWorkspaceBtn?.classList.add("hidden");
    if (phaseEl) phaseEl.textContent = "DISPATCH RELEASE · 關閉木門回升門庫...";
    playFactoryTone("chime");
  }

  triggerHeroDoorAnimation = openCharacterDoor;

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // Draw character image clipped cleanly inside the open wooden doorframe (object-fit: cover, zero distortion!)
  function drawCoverImage(img, x, y, w, h) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    const ir = img.naturalWidth / img.naturalHeight;
    const br = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ir > br) {
      sw = img.naturalHeight * br;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / br;
      sy = (img.naturalHeight - sh) * 0.25;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return true;
  }

  function drawWoodenDoor(x, y, w, h, doorSpec, openAngleRad = 0) {
    ctx.save();
    // Reveal the character's REAL uploaded movie image inside the doorway as the wooden door swings open!
    if (openAngleRad > 0.02) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      const charImg = preloadedCharImgs[doorSpec.id];
      const drew = drawCoverImage(charImg, x, y, w, h);
      if (!drew) {
        const lightGrad = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 8, x + w * 0.5, y + h * 0.5, w * 1.15);
        lightGrad.addColorStop(0, "rgba(255, 248, 214, 0.98)");
        lightGrad.addColorStop(1, "rgba(210, 130, 20, 0.25)");
        ctx.fillStyle = lightGrad;
        ctx.fillRect(x, y, w, h);
      } else {
        // Subtle warm golden portal rim light around the doorway edge
        const rim = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, w * 0.2, x + w * 0.5, y + h * 0.5, w * 0.85);
        rim.addColorStop(0, "rgba(255, 244, 200, 0)");
        rim.addColorStop(1, "rgba(245, 195, 68, 0.28)");
        ctx.fillStyle = rim;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();

      // Warm light beam spilling across Scare Floor concrete
      ctx.save();
      ctx.globalAlpha = Math.min(0.42, openAngleRad * 0.36);
      const spillGrad = ctx.createLinearGradient(x + w * 0.5, y + h, x + w * 0.5, H);
      spillGrad.addColorStop(0, "rgba(255, 224, 132, 0.72)");
      spillGrad.addColorStop(1, "rgba(255, 210, 95, 0)");
      ctx.fillStyle = spillGrad;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h);
      ctx.lineTo(x + w - 4, y + h);
      ctx.lineTo(x + w + 85, H);
      ctx.lineTo(x - 55, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Perspective foreshortened hinged wooden door leaf (pivots on left edge x)
    const leafW = Math.max(8, w * Math.cos(openAngleRad));
    const tiltY = Math.sin(openAngleRad) * 14;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + leafW, y - tiltY * 0.35);
    ctx.lineTo(x + leafW, y + h + tiltY * 0.75);
    ctx.lineTo(x, y + h);
    ctx.closePath();

    const woodGrad = ctx.createLinearGradient(x, y, x, y + h);
    woodGrad.addColorStop(0, doorSpec.woodTop);
    woodGrad.addColorStop(1, doorSpec.woodBot);
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = doorSpec.trim;
    ctx.stroke();

    if (leafW > 28) {
      const padX = leafW * 0.14;
      const panelW = leafW - padX * 2;
      ctx.strokeStyle = "rgba(20, 14, 14, 0.32)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + padX, y + h * 0.08, panelW, h * 0.37);
      ctx.strokeRect(x + padX, y + h * 0.54, panelW, h * 0.37);

      if (doorSpec.hasDaisies) {
        [
          { fx: 0.42, fy: 0.27, r: 9 },
          { fx: 0.65, fy: 0.45, r: 10 },
          { fx: 0.36, fy: 0.72, r: 8.5 },
          { fx: 0.66, fy: 0.80, r: 9 },
        ].forEach((fl) => {
          const cx = x + leafW * fl.fx;
          const cy = y + h * fl.fy;
          ctx.fillStyle = "rgba(255, 246, 250, 0.88)";
          for (let p = 0; p < 6; p++) {
            const a = (Math.PI * 2 * p) / 6;
            ctx.beginPath();
            ctx.ellipse(
              cx + Math.cos(a) * fl.r * 0.65 * (leafW / w),
              cy + Math.sin(a) * fl.r * 0.65,
              fl.r * 0.36 * (leafW / w),
              fl.r * 0.36,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
          ctx.fillStyle = "#e8b44c";
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2, fl.r * 0.28 * (leafW / w)), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (doorSpec.hasSpots) {
        ctx.fillStyle = "rgba(130, 86, 176, 0.52)";
        [
          [0.32, 0.24, 11],
          [0.64, 0.33, 9],
          [0.45, 0.68, 12],
          [0.68, 0.78, 8],
        ].forEach(([sx, sy, sr]) => {
          ctx.beginPath();
          ctx.ellipse(x + leafW * sx, y + h * sy, sr * (leafW / w), sr * 0.78, 0.3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      const kx = x + leafW - Math.max(8, leafW * 0.12);
      const ky = y + h * 0.52;
      const knobGrad = ctx.createRadialGradient(kx - 2, ky - 2, 1, kx, ky, 7);
      knobGrad.addColorStop(0, "#fff2b3");
      knobGrad.addColorStop(0.55, "#d89c1a");
      knobGrad.addColorStop(1, "#724c05");
      ctx.fillStyle = knobGrad;
      ctx.beginPath();
      ctx.arc(kx, ky, Math.max(3, 6.2 * (leafW / w)), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawFrame(dt) {
    const isMoving = playing && mode !== "standby" && !customMediaActive;
    if (isMoving) {
      globalTime += dt;
    }

    const activeDoor = SCARE_FLOOR_DOORS[doorIndex];
    let doorVisible = false;
    let doorDropProgress = 0;
    let clampClose = 0;
    let lampActive = false;
    let openAngle = 0;
    let canisterCharge = 0.22;

    if (mode === "opening" || mode === "showcasing") {
      doorVisible = true;
      if (isMoving) animElapsed += dt;

      if (animElapsed < 1.0) {
        doorDropProgress = ease(animElapsed / 1.0);
        if (phaseEl) phaseEl.textContent = `OVERHEAD CRANE · 垂降 ${activeDoor.code.split("·")[0].trim()} 木門`;
      } else if (animElapsed < 1.55) {
        doorDropProgress = 1;
        clampClose = ease((animElapsed - 1.0) / 0.55);
        if (phaseEl) phaseEl.textContent = "HYDRAULIC CLAMPS · 液壓夾具鎖定門扇";
        if (!clampSparkFired && clampClose > 0.85) {
          clampSparkFired = true;
          emitClampSparks(326, 265);
          emitClampSparks(494, 265);
        }
      } else if (animElapsed < 2.5) {
        doorDropProgress = 1;
        clampClose = 1;
        lampActive = true;
        const swingP = Math.min(1, (animElapsed - 1.55) / 0.95);
        openAngle = ease(swingP) * 1.28;
        canisterCharge = 0.22 + ease(swingP) * 0.78;
        if (swingP > 0.35) {
          gotoWorkspaceBtn?.classList.remove("hidden");
        }
        if (phaseEl) phaseEl.textContent = `DOOR ACTIVE · 推開木門 — 能量充能 ${Math.round(canisterCharge * 100)}%`;
      } else {
        mode = "showcasing";
        doorDropProgress = 1;
        clampClose = 1;
        lampActive = true;
        openAngle = 1.28;
        canisterCharge = 1.0;
        gotoWorkspaceBtn?.classList.remove("hidden");
        if (!revealShown) {
          revealShown = true;
          const playUrl = `${activeDoor.imgSrc}${activeDoor.imgSrc.includes("?") ? "&" : "?"}play=${Date.now()}`;
          if (activeDoor.isVideo && charRevealVideo) {
            charRevealImg?.classList.add("hidden");
            charRevealVideo.src = playUrl;
            charRevealVideo.classList.remove("hidden");
            charRevealVideo.play().catch(() => {});
          } else if (charRevealImg) {
            charRevealVideo?.classList.add("hidden");
            charRevealImg.classList.remove("hidden");
            charRevealImg.alt = `${activeDoor.code} 電影動畫畫面`;
            charRevealImg.src = playUrl;
          }
          charReveal?.classList.add(
            "visible",
            "playing",
            activeDoor.isAnimated ? "is-native-animated" : "is-static-still"
          );
          if (toggleBtn && activeDoor.isAnimated && !activeDoor.isVideo) {
            toggleBtn.textContent = "🔄 重播木門與 GIF";
          }
          playFactoryTone("surge");
          if (phaseEl) phaseEl.textContent = `NOW PLAYING GIF · ${activeDoor.code}`;
        }
      }
    } else if (mode === "closing") {
      doorVisible = true;
      if (isMoving) closeElapsed += dt;
      if (closeElapsed < 0.55) {
        doorDropProgress = 1;
        clampClose = 1;
        openAngle = (1 - ease(closeElapsed / 0.55)) * 1.28;
        canisterCharge = 1 - (closeElapsed / 0.55) * 0.5;
      } else if (closeElapsed < 1.35) {
        const upP = (closeElapsed - 0.55) / 0.8;
        clampClose = Math.max(0, 1 - ease(Math.min(1, upP * 2.5)));
        doorDropProgress = 1 - ease(upP);
        canisterCharge = Math.max(0.22, 0.5 - upP * 0.28);
      } else {
        setStandbyUI();
        return;
      }
    }

    // 1. Background Industrial Steel Scare Floor Cathedral
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#101c28");
    bgGrad.addColorStop(0.55, "#1d3144");
    bgGrad.addColorStop(0.75, "#23374a");
    bgGrad.addColorStop(1, "#182430");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // High factory clerestory sunlit windows + volumetric light shafts
    for (let i = 0; i < 4; i++) {
      const wx = 120 + i * 215;
      ctx.fillStyle = "rgba(255, 236, 188, 0.17)";
      ctx.fillRect(wx, 14, 128, 36);
      const beamGrad = ctx.createLinearGradient(wx + 60, 48, wx - 40, H * 0.85);
      beamGrad.addColorStop(0, "rgba(255, 234, 175, 0.13)");
      beamGrad.addColorStop(1, "rgba(255, 234, 175, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(wx, 50);
      ctx.lineTo(wx + 128, 50);
      ctx.lineTo(wx + 35, H * 0.88);
      ctx.lineTo(wx - 95, H * 0.88);
      ctx.closePath();
      ctx.fill();
    }

    // Architectural Steel Support Columns
    [55, 270, 560, 865].forEach((cx) => {
      const colGrad = ctx.createLinearGradient(cx, 0, cx + 26, 0);
      colGrad.addColorStop(0, "#12202d");
      colGrad.addColorStop(0.5, "#263c50");
      colGrad.addColorStop(1, "#0f1a24");
      ctx.fillStyle = colGrad;
      ctx.fillRect(cx, 0, 26, 425);
    });

    // Polished Concrete Scare Floor Surface
    const floorGrad = ctx.createLinearGradient(0, 405, 0, H);
    floorGrad.addColorStop(0, "#314150");
    floorGrad.addColorStop(0.35, "#273542");
    floorGrad.addColorStop(1, "#18222c");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 405, W, H - 405);
    ctx.strokeStyle = "rgba(180, 200, 220, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 405);
    ctx.lineTo(W, 405);
    ctx.stroke();

    // 2. Background Distant Monorail Track + Doors (Move only once user triggers a door!)
    ctx.fillStyle = "#314557";
    ctx.fillRect(0, 96, W, 6);
    bgDoors.forEach((d) => {
      if (isMoving) {
        d.x -= dt * 28;
        if (d.x < -60) d.x = W + 40;
      }
      ctx.fillStyle = "#5b7082";
      ctx.fillRect(d.x + 15, 102, 4, 12);
      ctx.fillStyle = d.color;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(d.x, 114, 34, 52);
      ctx.strokeStyle = "rgba(12, 18, 25, 0.5)";
      ctx.strokeRect(d.x, 114, 34, 52);
      ctx.globalAlpha = 1;
    });

    // 3. Foreground Heavy Steel Overhead Monorail I-Beam + Wooden Doors
    const railGrad = ctx.createLinearGradient(0, 56, 0, 72);
    railGrad.addColorStop(0, "#8ba2b6");
    railGrad.addColorStop(0.45, "#495f73");
    railGrad.addColorStop(1, "#1d2b38");
    ctx.fillStyle = railGrad;
    ctx.fillRect(0, 58, W, 13);

    fgDoors.forEach((d, idx) => {
      if (isMoving) {
        d.x += dt * 44;
        if (d.x > W + 70) d.x = -80;
      }
      const sway = isMoving ? Math.sin(globalTime * 2.1 + idx) * 0.035 : 0;
      ctx.save();
      ctx.translate(d.x + 26, 70);
      ctx.rotate(sway);
      ctx.fillStyle = "#e2a218";
      ctx.fillRect(-10, -5, 20, 7);
      ctx.fillStyle = "#7c92a6";
      ctx.fillRect(-3, 2, 6, 15);
      ctx.fillStyle = d.color;
      ctx.fillRect(-24, 17, 48, 72);
      ctx.strokeStyle = "#1a2530";
      ctx.lineWidth = 2;
      ctx.strokeRect(-24, 17, 48, 72);
      ctx.strokeStyle = "rgba(20, 15, 15, 0.3)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-17, 24, 34, 24);
      ctx.strokeRect(-17, 54, 34, 26);
      ctx.fillStyle = "#f5c33c";
      ctx.beginPath();
      ctx.arc(16, 53, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 4. Yellow & Black Floor Caution Apron under Central Door Docking Station
    const dockX = 335;
    const dockY = 192;
    const dockW = 150;
    const dockH = 228;

    ctx.save();
    ctx.fillStyle = "#e2a218";
    ctx.beginPath();
    ctx.moveTo(dockX - 58, 422);
    ctx.lineTo(dockX + dockW + 58, 422);
    ctx.lineTo(dockX + dockW + 84, 466);
    ctx.lineTo(dockX - 84, 466);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1d2630";
    ctx.beginPath();
    ctx.moveTo(dockX - 38, 428);
    ctx.lineTo(dockX + dockW + 38, 428);
    ctx.lineTo(dockX + dockW + 58, 458);
    ctx.lineTo(dockX - 58, 458);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Back steel frame of Docking Station
    ctx.fillStyle = "#101820";
    ctx.fillRect(dockX - 6, dockY - 6, dockW + 12, dockH + 12);

    // 5. Overhead Crane + Active Character Wooden Door (shown when activated!)
    if (doorVisible) {
      const startY = 82;
      const curDoorY = startY + (dockY - startY) * doorDropProgress;
      ctx.fillStyle = "#6c8296";
      ctx.fillRect(dockX + dockW * 0.5 - 6, 70, 12, Math.max(8, curDoorY - 70));
      ctx.fillStyle = "#e2a218";
      ctx.fillRect(dockX + dockW * 0.5 - 20, curDoorY - 10, 40, 10);
      drawWoodenDoor(dockX, curDoorY, dockW, dockH, activeDoor, openAngle);
    } else {
      // Standby retracted crane hook & recessed empty bay
      ctx.fillStyle = "#6c8296";
      ctx.fillRect(dockX + dockW * 0.5 - 6, 70, 12, 24);
      ctx.fillStyle = "#e2a218";
      ctx.fillRect(dockX + dockW * 0.5 - 20, 92, 40, 10);
      ctx.strokeStyle = "rgba(140, 165, 190, 0.25)";
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(dockX + 10, dockY + 10, dockW - 20, dockH - 20);
      ctx.setLineDash([]);
    }

    // Heavy Riveted Steel Outer Docking Pillars
    const pillarGrad = ctx.createLinearGradient(dockX - 28, 0, dockX, 0);
    pillarGrad.addColorStop(0, "#243442");
    pillarGrad.addColorStop(0.5, "#596e81");
    pillarGrad.addColorStop(1, "#2a3b4a");
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(dockX - 28, dockY - 22, 26, dockH + 34);
    ctx.fillRect(dockX + dockW + 2, dockY - 22, 26, dockH + 34);
    ctx.fillRect(dockX - 28, dockY - 26, dockW + 56, 24);
    ctx.strokeStyle = "#859aad";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dockX - 28, dockY - 26, dockW + 56, dockH + 38);

    // Pneumatic Hydraulic Side Clamps
    const clampOffset = clampClose * 16;
    ctx.fillStyle = "#8fa4b8";
    [dockY + 42, dockY + 156].forEach((cy) => {
      ctx.fillRect(dockX - 38 + clampOffset, cy, 30, 20);
      ctx.strokeStyle = "#1b2834";
      ctx.strokeRect(dockX - 38 + clampOffset, cy, 30, 20);
      ctx.fillRect(dockX + dockW + 8 - clampOffset, cy, 30, 20);
      ctx.strokeRect(dockX + dockW + 8 - clampOffset, cy, 30, 20);
    });

    // Overhead Caged Glass Signal Lamp
    const lampCx = dockX + dockW * 0.5;
    const lampCy = dockY - 40;
    ctx.fillStyle = "#3c4f61";
    ctx.fillRect(lampCx - 16, dockY - 32, 32, 10);
    if (lampActive) {
      const halo = ctx.createRadialGradient(lampCx, lampCy, 4, lampCx, lampCy, 56);
      halo.addColorStop(0, "rgba(48, 224, 136, 0.85)");
      halo.addColorStop(0.45, "rgba(31, 168, 102, 0.35)");
      halo.addColorStop(1, "rgba(31, 168, 102, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lampCx, lampCy, 56, 0, Math.PI * 2);
      ctx.fill();
    }
    const bulbGrad = ctx.createRadialGradient(lampCx - 3, lampCy - 3, 2, lampCx, lampCy, 15);
    if (lampActive) {
      bulbGrad.addColorStop(0, "#dbffec");
      bulbGrad.addColorStop(0.55, "#28d47b");
      bulbGrad.addColorStop(1, "#0d7540");
    } else {
      bulbGrad.addColorStop(0, "#fff0bd");
      bulbGrad.addColorStop(0.6, "#d99616");
      bulbGrad.addColorStop(1, "#704a06");
    }
    ctx.fillStyle = bulbGrad;
    ctx.beginPath();
    ctx.arc(lampCx, lampCy, 14, Math.PI, 0);
    ctx.lineTo(lampCx + 14, lampCy + 8);
    ctx.lineTo(lampCx - 14, lampCy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#9ab0c4";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 6. Right-Side Brushed-Steel Energy Canister Rack + Analog Gauges
    const rackX = 638;
    const rackY = 235;
    const rackGrad = ctx.createLinearGradient(rackX, rackY + 115, rackX, rackY + 215);
    rackGrad.addColorStop(0, "#506476");
    rackGrad.addColorStop(0.4, "#314252");
    rackGrad.addColorStop(1, "#1b2733");
    ctx.fillStyle = rackGrad;
    ctx.fillRect(rackX, rackY + 112, 236, 100);
    ctx.strokeStyle = "#879cb0";
    ctx.lineWidth = 2;
    ctx.strokeRect(rackX, rackY + 112, 236, 100);

    for (let i = 0; i < 3; i++) {
      const cx = rackX + 24 + i * 74;
      const cy = rackY + 8;
      const cw = 42;
      const ch = 100;
      const individualCharge = Math.max(0.14, Math.min(1, canisterCharge + (i - 1) * 0.08));

      ctx.fillStyle = "#d99a16";
      ctx.fillRect(cx - 3, cy - 8, cw + 6, 12);
      ctx.fillRect(cx - 3, cy + ch - 2, cw + 6, 12);
      ctx.strokeStyle = "#6c4806";
      ctx.strokeRect(cx - 3, cy - 8, cw + 6, 12);
      ctx.strokeRect(cx - 3, cy + ch - 2, cw + 6, 12);

      ctx.fillStyle = "rgba(12, 22, 32, 0.85)";
      ctx.fillRect(cx, cy + 4, cw, ch - 6);

      const fillH = (ch - 8) * individualCharge;
      const fillY = cy + ch - 2 - fillH;
      const plasmaGrad = ctx.createLinearGradient(cx, fillY, cx + cw, fillY);
      plasmaGrad.addColorStop(0, "#d88a0c");
      plasmaGrad.addColorStop(0.5, "#fff2ad");
      plasmaGrad.addColorStop(1, "#e5a51a");
      ctx.fillStyle = plasmaGrad;
      ctx.fillRect(cx + 3, fillY, cw - 6, fillH);

      if (individualCharge > 0.55) {
        const g = ctx.createRadialGradient(cx + cw / 2, fillY + fillH / 2, 6, cx + cw / 2, fillY + fillH / 2, 48);
        g.addColorStop(0, "rgba(255, 220, 100, 0.35)");
        g.addColorStop(1, "rgba(255, 210, 80, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + cw / 2, fillY + fillH / 2, 48, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(cx + 5, cy + 6, 5, ch - 12);
      ctx.strokeStyle = "rgba(205, 222, 238, 0.55)";
      ctx.strokeRect(cx, cy + 4, cw, ch - 6);
    }

    // Two Analog Pressure Dials
    [rackX + 54, rackX + 126].forEach((gx, idx) => {
      const gy = rackY + 158;
      ctx.fillStyle = "#eef4f8";
      ctx.beginPath();
      ctx.arc(gx, gy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#8aa0b4";
      ctx.lineWidth = 3;
      ctx.stroke();

      const needleAngle = -Math.PI * 0.8 + canisterCharge * Math.PI * 1.45 + (isMoving ? Math.sin(globalTime * 7 + idx) * 0.05 : 0);
      ctx.strokeStyle = "#c9372c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(needleAngle) * 18, gy + Math.sin(needleAngle) * 18);
      ctx.stroke();
      ctx.fillStyle = "#1c2a38";
      ctx.beginPath();
      ctx.arc(gx, gy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Telemetry Waveform Screen
    const scrX = rackX + 165;
    const scrY = rackY + 136;
    ctx.fillStyle = "#0b1a22";
    ctx.fillRect(scrX, scrY, 56, 44);
    ctx.strokeStyle = "#527087";
    ctx.strokeRect(scrX, scrY, 56, 44);
    ctx.strokeStyle = lampActive ? "#30e088" : "#f5c33c";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let sx = 0; sx <= 52; sx += 3) {
      const amp = lampActive ? 13 : isMoving ? 5 : 1.5;
      const sy = scrY + 22 + Math.sin(globalTime * 8 + sx * 0.25) * amp;
      if (sx === 0) ctx.moveTo(scrX + 2 + sx, sy);
      else ctx.lineTo(scrX + 2 + sx, sy);
    }
    ctx.stroke();

    // 7. Clamp Lock Metallic Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      if (isMoving) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 260 * dt;
        sp.life -= dt;
      }
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(255, 224, 120, ${Math.max(0, sp.life / sp.maxLife)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Sunlit Dust Motes
    dustMotes.forEach((m) => {
      if (isMoving) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x > W + 10) m.x = -10;
        if (m.y > H + 10) m.y = -10;
      }
      ctx.fillStyle = `rgba(255, 236, 178, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    if (state.activeTab === "home" && !customMediaActive && mode !== "standby") {
      drawFrame(dt);
    }
    requestAnimationFrame(loop);
  }

  // Start cleanly in STANDBY — waits for user to click a designated wooden door!
  setStandbyUI();
  requestAnimationFrame(loop);

  // Interactive Controls: Clicking any designated wooden door starts its character animation!
  $$(".cinema-door-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openCharacterDoor(btn.dataset.animChar);
    });
  });

  toggleBtn?.addEventListener("click", () => {
    const activeDoor = SCARE_FLOOR_DOORS[doorIndex];
    if (mode === "showcasing" && activeDoor?.isAnimated && !activeDoor?.isVideo && !customMediaActive) {
      openCharacterDoor(activeDoor.id);
      return;
    }
    playing = !playing;
    toggleBtn.textContent = playing ? "⏸ 暫停動畫" : "▶ 繼續播放";
    charReveal?.classList.toggle("paused", !playing);
    if (customMediaActive && customVideo && !customVideo.classList.contains("hidden")) {
      if (playing) customVideo.play().catch(() => {});
      else customVideo.pause();
    }
  });

  closeDoorBtn?.addEventListener("click", () => {
    closeCharacterDoor();
  });

  // Direct Workspace Jump Button displayed after the wooden door opens!
  gotoWorkspaceBtn?.addEventListener("click", () => {
    const act = gotoWorkspaceBtn.dataset.workspaceAction || "stats";
    playFactoryTone("surge");
    if (act === "plot") {
      switchTab("plot");
    } else if (act === "data") {
      switchTab("data");
    } else if (act === "stats") {
      switchTab("stats");
    } else if (act === "history") {
      switchTab("data");
      setTimeout(() => $("#history-hub-card")?.scrollIntoView({ behavior: "smooth", block: "start" }), 560);
    } else if (act === "stats-menu") {
      openMegaMenu("stats");
    } else if (act === "stats-diagnostics") {
      switchTab("stats");
      showToast("🔍 已進入統計推論站：執行檢定將自動附帶 Shapiro-Wilk 與 Levene 前設檢核");
    }
  });

  function resetCustomMedia() {
    customMediaActive = false;
    if (customVideo) {
      customVideo.pause();
      customVideo.removeAttribute("src");
      customVideo.classList.add("hidden");
    }
    if (customImg) {
      customImg.removeAttribute("src");
      customImg.classList.add("hidden");
    }
    if (customObjectUrl) {
      URL.revokeObjectURL(customObjectUrl);
      customObjectUrl = null;
    }
    resetMediaBtn?.classList.add("hidden");
    setStandbyUI();
  }

  $("#btn-hero-load-media")?.addEventListener("click", () => {
    $("#hero-media-input")?.click();
  });

  resetMediaBtn?.addEventListener("click", () => {
    resetCustomMedia();
    showToast("↺ 已返回角色木門動畫舞台");
  });

  $("#hero-media-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    resetCustomMedia();
    customObjectUrl = URL.createObjectURL(file);
    customMediaActive = true;
    standbyPrompt?.classList.add("hidden-standby");
    if (file.type.startsWith("video/")) {
      customVideo.src = customObjectUrl;
      customVideo.classList.remove("hidden");
      customVideo.play().catch(() => {});
    } else {
      customImg.src = customObjectUrl;
      customImg.classList.remove("hidden");
    }
    resetMediaBtn?.classList.remove("hidden");
    if (phaseEl) phaseEl.textContent = `OFFICIAL MEDIA · ${file.name}`;
    showToast(`🎬 已載入電影動畫／原圖：${file.name}`);
    e.target.value = "";
  });
}

/* =========================================================================
 * Scare Floor F Employee Crew Directory
 * ========================================================================= */
function initCrewRosterDirectory() {
  // Crew workstation shortcuts
  $$(".js-crew-go").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.crewAction;
      playFactoryTone("chime");
      if (act === "stats") switchTab("stats");
      else if (act === "data") switchTab("data");
      else if (act === "plot") switchTab("plot");
      else if (act === "history") {
        switchTab("data");
        setTimeout(() => $("#history-hub-card")?.scrollIntoView({ behavior: "smooth", block: "start" }), 320);
      } else if (act === "stats-menu") {
        openMegaMenu("stats");
      } else if (act === "2319") {
        triggerCode2319("藍道異常檢核演習！系統於每次母數檢定自動附帶 Shapiro-Wilk 與 Levene 檢定！");
      }
    });
  });

  // Clicking "🚪 開門播放" on any Employee Card scrolls smoothly to the Hero Stage & opens that exact door!
  $$(".js-crew-play-door").forEach((btn) => {
    btn.addEventListener("click", () => {
      const charId = btn.dataset.crewPlayDoor;
      if (!charId) return;
      $("#hero-cinema-stage")?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => {
        if (typeof triggerHeroDoorAnimation === "function") {
          triggerHeroDoorAnimation(charId);
        }
      }, 240);
    });
  });

  // Clicking "🎞️ 原版 GIF" uploads raw unmodified GIF directly to local backend disk for natural playback!
  let pendingGifCharId = null;
  $$(".js-crew-gif-upload").forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingGifCharId = btn.dataset.crewGifUpload;
      $("#crew-portrait-input")?.click();
    });
  });

  $("#crew-portrait-input")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file || !pendingGifCharId) return;
    const charId = pendingGifCharId;
    pendingGifCharId = null;
    e.target.value = "";
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await apiJson(`/api/characters/${encodeURIComponent(charId)}/media`, {
        method: "POST",
        body: fd,
      });
      if (data.characters && typeof window.__applyServerCharacterMedia === "function") {
        window.__applyServerCharacterMedia(data.characters);
      }
      showToast(`🎞️ 已永久寫入原版動態檔（${charId.toUpperCase()}），正在推門自然播放！`);
      $("#hero-cinema-stage")?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => {
        if (typeof triggerHeroDoorAnimation === "function") {
          triggerHeroDoorAnimation(charId);
        }
      }, 240);
    } catch (err) {
      showToast(err.message || "上傳角色 GIF 失敗", true);
    }
  });
}

async function apiJson(url, options = {}) {
  const resp = await fetch(url, options);
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.detail || `請求失敗 (${resp.status})`);
  }
  return data;
}

function isAutoSwitchEnabled() {
  const el = $("#auto-switch-toggle");
  return el ? el.checked : true;
}

function fmtTimestamp(isoStr) {
  if (!isoStr) return "";
  return String(isoStr).replace("T", " ").slice(0, 16);
}

/* =========================================================================
 * Server-Persisted Historical Datasets & Operation Audit Log
 * ========================================================================= */

async function loadServerHistory() {
  try {
    const filterDsId =
      state.opsFilterMode === "current" && state.dataset ? state.dataset.dataset_id : null;
    const opsUrl = filterDsId
      ? `/api/history/operations?dataset_id=${encodeURIComponent(filterDsId)}&limit=60`
      : `/api/history/operations?limit=60`;

    const [dsRes, opsRes, allOpsRes] = await Promise.all([
      apiJson("/api/history/datasets"),
      apiJson(opsUrl),
      filterDsId ? apiJson("/api/history/operations?limit=40") : Promise.resolve(null),
    ]);

    state.historicalDatasets = dsRes.datasets || [];
    state.historicalOperations = opsRes.operations || [];

    renderHistoricalDatasetsUI();
    renderHistoricalOperationsUI();
    renderServerStatsMenuHistory(allOpsRes ? allOpsRes.operations || [] : state.historicalOperations);
    updateHeroHistoryButton();
  } catch {
    /* keep UI resilient if history endpoint temporarily unavailable */
  }
}

function updateHeroHistoryButton() {
  const btn = $("#hero-btn-history");
  if (!btn) return;
  const count = state.historicalDatasets.length;
  if (count > 0) {
    btn.classList.remove("hidden");
    btn.textContent = `調取歷史資料與紀錄（${count} 份）`;
  } else {
    btn.classList.add("hidden");
  }
}

function renderHistoricalDatasetsUI() {
  const container = $("#historical-datasets-list");
  if (!container) return;
  const list = state.historicalDatasets;
  if (!list.length) {
    container.innerHTML = `<div class="history-empty">尚無已保存之歷史資料集。匯入第一個檔案後將自動建立本機歷史紀錄。</div>`;
    return;
  }

  const activeId = state.dataset?.dataset_id;
  container.innerHTML = list
    .map((ds) => {
      const isActive = ds.dataset_id === activeId;
      return `
        <div class="hist-item-card ${isActive ? "is-active" : ""}">
          <div class="hist-item-top">
            <span class="hist-item-title">${esc(ds.filename)}</span>
            ${isActive ? '<span class="badge badge-green">現行作業中</span>' : `<span class="badge badge-slate">${esc((ds.file_type || "csv").toUpperCase())}</span>`}
          </div>
          <div class="hist-item-meta">
            <span>n = ${ds.n_rows} × ${ds.n_cols} 變項</span>
            <span>操作紀錄：${ds.operation_count || 0} 筆</span>
            <span>最近使用：${esc(fmtTimestamp(ds.last_accessed_at || ds.uploaded_at))}</span>
          </div>
          <div class="hist-item-actions">
            <button type="button" class="btn btn-primary btn-xs js-restore-dataset" data-ds-id="${esc(ds.dataset_id)}">
              ${isActive ? "重新載入設定" : "調取此資料集"}
            </button>
            <button type="button" class="btn btn-secondary btn-xs js-delete-dataset" data-ds-id="${esc(ds.dataset_id)}" data-filename="${esc(ds.filename)}">
              移除紀錄
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  $$(".js-restore-dataset").forEach((btn) => {
    btn.addEventListener("click", () => {
      restoreHistoricalDataset(btn.dataset.dsId, { switchToData: false });
    });
  });

  $$(".js-delete-dataset").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const dsId = btn.dataset.dsId;
      const fname = btn.dataset.filename;
      if (!window.confirm(`確定要從本機歷史紀錄中移除「${fname}」及其操作歷程？`)) return;
      try {
        await apiJson(`/api/history/datasets/${encodeURIComponent(dsId)}`, { method: "DELETE" });
        if (state.dataset?.dataset_id === dsId) {
          state.dataset = null;
          localStorage.removeItem(LS_LAST_DATASET);
          $("#dataset-pill").textContent = "尚未鎖定資料門";
          $("#dataset-pill").classList.remove("loaded");
          $("#data-workspace")?.classList.add("hidden");
          $("#health-workspace")?.classList.add("hidden");
          $("#health-no-data")?.classList.remove("hidden");
          $("#stats-workspace")?.classList.add("hidden");
          $("#stats-no-data")?.classList.remove("hidden");
          $("#plot-workspace")?.classList.add("hidden");
          $("#plot-no-data")?.classList.remove("hidden");
          $("#nav-health-badge")?.classList.add("hidden");
        }
        await loadServerHistory();
        showToast(`已移除歷史資料集：${fname}`);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // Also populate quick historical dataset buttons on the Data Health empty state
  const quickWrap = $("#health-history-quick-wrap");
  const quickList = $("#health-history-quick-list");
  if (quickWrap && quickList) {
    if (list.length > 0) {
      quickWrap.classList.remove("hidden");
      quickList.innerHTML = list
        .slice(0, 6)
        .map(
          (ds) =>
            `<button type="button" class="btn btn-secondary btn-xs js-health-quick-restore" data-ds-id="${esc(ds.dataset_id)}">📂 ${esc(ds.filename)} (n=${ds.n_rows})</button>`
        )
        .join("");
      $$(".js-health-quick-restore").forEach((btn) => {
        btn.addEventListener("click", () => {
          restoreHistoricalDataset(btn.dataset.dsId, { switchToData: false });
        });
      });
    } else {
      quickWrap.classList.add("hidden");
      quickList.innerHTML = "";
    }
  }
}

function renderHistoricalOperationsUI() {
  const container = $("#historical-operations-list");
  if (!container) return;
  const ops = state.historicalOperations;
  if (!ops.length) {
    container.innerHTML = `<div class="history-empty">尚無符合條件之操作紀錄。執行資料清理、統計檢定或圖表匯出後將自動保存於此。</div>`;
    return;
  }

  container.innerHTML = ops
    .map((op) => {
      const meta = OP_CATEGORY_META[op.category] || { label: op.category, badge: "badge-slate" };
      let actionBtn = "";
      if (op.category === "stats") {
        actionBtn = `<button type="button" class="btn btn-primary btn-xs js-restore-op" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}">還原檢定報表</button>`;
      } else if (op.category === "plot") {
        actionBtn = `<button type="button" class="btn btn-accent btn-xs js-restore-op" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}">還原圖表設定</button>`;
      } else if (op.category === "upload" || op.category === "configure") {
        actionBtn = `<button type="button" class="btn btn-secondary btn-xs js-restore-dataset-inline" data-ds-id="${esc(op.dataset_id)}">調取該資料集</button>`;
      }

      return `
        <div class="hist-item-card">
          <div class="hist-item-top">
            <span class="hist-item-title">${esc(op.title)}</span>
            <span class="badge ${meta.badge}">${meta.label}</span>
          </div>
          <div class="hist-item-meta">
            <span><strong>${esc(op.filename)}</strong></span>
            <span>${esc(fmtTimestamp(op.timestamp))}</span>
          </div>
          <div class="hist-item-summary">${esc(op.summary)}</div>
          ${actionBtn ? `<div class="hist-item-actions">${actionBtn}</div>` : ""}
        </div>
      `;
    })
    .join("");

  $$(".js-restore-op").forEach((btn) => {
    btn.addEventListener("click", () => {
      restoreHistoricalOperation(btn.dataset.dsId, btn.dataset.opId);
    });
  });

  $$(".js-restore-dataset-inline").forEach((btn) => {
    btn.addEventListener("click", () => {
      restoreHistoricalDataset(btn.dataset.dsId, { switchToData: false });
    });
  });
}

function renderServerStatsMenuHistory(allOps) {
  const statsOps = (allOps || []).filter((o) => o.category === "stats").slice(0, 8);
  if (!statsOps.length) {
    renderStatsHistoryUI();
    return;
  }

  const megaBox = $("#mega-stats-history");
  const inlineWrap = $("#inline-stats-history-wrap");
  const inlineBox = $("#inline-stats-history");

  if (megaBox) {
    megaBox.innerHTML = statsOps
      .map(
        (op) => `
        <button type="button" class="mega-item js-mega-restore-op" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}">
          <span class="mega-item-name">${esc(op.title)}</span>
          <span class="mega-item-desc">${esc(op.filename)} · ${esc(fmtTimestamp(op.timestamp))}</span>
        </button>`
      )
      .join("");
    $$(".js-mega-restore-op").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeMegaMenus();
        restoreHistoricalOperation(btn.dataset.dsId, btn.dataset.opId);
      });
    });
  }

  if (inlineBox && inlineWrap) {
    inlineWrap.classList.remove("hidden");
    inlineBox.innerHTML = statsOps
      .slice(0, 5)
      .map(
        (op) =>
          `<button type="button" class="history-chip js-inline-restore-op" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}" title="${esc(op.filename)}｜${esc(op.summary)}">${esc(op.title.split("（")[0])} · ${esc(op.filename)}</button>`
      )
      .join("");
    $$(".js-inline-restore-op").forEach((btn) => {
      btn.addEventListener("click", () => {
        restoreHistoricalOperation(btn.dataset.dsId, btn.dataset.opId);
      });
    });
  }
}

async function restoreHistoricalDataset(datasetId, { silent = false, switchToData = false } = {}) {
  try {
    const data = await apiJson(`/api/history/datasets/${encodeURIComponent(datasetId)}/restore`, {
      method: "POST",
    });
    onDatasetLoaded(data, true);
    try {
      localStorage.setItem(LS_LAST_DATASET, data.dataset_id);
    } catch {
      /* ignore */
    }
    if (switchToData) switchTab("data");
    await loadServerHistory();
    if (!silent) {
      showToast(`已調取歷史資料集：${data.filename}（保留原變項與遺漏值設定）`);
    }
    return data;
  } catch (err) {
    showToast(err.message, true);
    return null;
  }
}

async function restoreHistoricalOperation(datasetId, operationId) {
  try {
    const op = await apiJson(
      `/api/history/operations/${encodeURIComponent(datasetId)}/${encodeURIComponent(operationId)}`
    );

    if (!state.dataset || state.dataset.dataset_id !== datasetId) {
      const restored = await restoreHistoricalDataset(datasetId, { silent: true });
      if (!restored) return;
    }

    if (op.category === "stats") {
      switchTab("stats");
      const p = op.payload || {};
      if (p.test_type && $("#test-type")) {
        $("#test-type").value = p.test_type;
        renderStatsDynamicFields();
        const colSet = new Set(state.dataset.columns.map((c) => c.name));
        const setIfValid = (id, val) => {
          const el = $(id);
          if (el && val && colSet.has(val)) el.value = val;
        };
        setIfValid("#stat-value-col", p.value_col);
        setIfValid("#stat-group-col", p.group_col);
        setIfValid("#stat-factor-a", p.factor_a_col);
        setIfValid("#stat-factor-b", p.factor_b_col);
        setIfValid("#stat-var1-col", p.var1_col);
        setIfValid("#stat-var2-col", p.var2_col);
        setIfValid("#stat-row-col", p.row_col);
        setIfValid("#stat-col-col", p.col_col);
        setIfValid("#stat-x-col", p.x_col);
        setIfValid("#stat-y-col", p.y_col);
        if (p.posthoc_method && $("#stat-posthoc")) $("#stat-posthoc").value = p.posthoc_method;
        if (p.alpha && $("#stats-alpha")) $("#stats-alpha").value = String(p.alpha);
      }
      if (op.result_snapshot) {
        state.lastStatsResult = op.result_snapshot;
        renderStatsResult(op.result_snapshot);
      }
      showToast(`已還原歷史報表：${op.title}（${op.filename}）`);
    } else if (op.category === "plot") {
      switchTab("plot");
      const cfg = op.payload || {};
      const setVal = (id, v) => {
        const el = $(id);
        if (el && v !== undefined && v !== null) el.value = v;
      };
      const setChk = (id, v) => {
        const el = $(id);
        if (el && typeof v === "boolean") el.checked = v;
      };
      setVal("#plot-type", cfg.plot_type);
      setVal("#plot-x-col", cfg.x_col || "");
      setVal("#plot-y-col", cfg.y_col || "");
      setVal("#plot-hue-col", cfg.hue_col || "");
      state.groupFilter = cfg.group_filter || null;
      state.sigAnnotations = cfg.significance_annotations || [];

      setVal("#plot-width", cfg.width);
      setVal("#plot-height", cfg.height);
      setVal("#plot-unit", cfg.size_unit);
      setVal("#plot-dpi", cfg.dpi);
      setChk("#plot-transparent", cfg.transparent_bg);
      setVal("#plot-font", cfg.font_family);
      setVal("#plot-title-size", cfg.title_size);
      setVal("#plot-axis-size", cfg.axis_label_size);
      setVal("#plot-tick-size", cfg.tick_label_size);
      setVal("#plot-legend-size", cfg.legend_size);
      setVal("#plot-ann-size", cfg.annotation_size);
      setVal("#plot-title", cfg.title ?? "");
      setVal("#plot-xlabel", cfg.xlabel ?? "");
      setVal("#plot-ylabel", cfg.ylabel ?? "");
      setVal("#plot-legend-title", cfg.legend_title ?? "");
      setChk("#plot-show-legend", cfg.show_legend);
      setVal("#plot-xmin", cfg.xmin ?? "");
      setVal("#plot-xmax", cfg.xmax ?? "");
      setVal("#plot-ymin", cfg.ymin ?? "");
      setVal("#plot-ymax", cfg.ymax ?? "");
      setVal("#plot-xtick-step", cfg.x_tick_step ?? "");
      setVal("#plot-ytick-step", cfg.y_tick_step ?? "");
      setVal("#plot-tick-dir", cfg.tick_direction);
      setVal("#plot-xrot", cfg.x_tick_rotation);
      setChk("#plot-despine", cfg.despine);
      setVal("#plot-axis-lw", cfg.axis_line_width);
      setVal("#plot-grid", cfg.show_grid);
      setVal("#plot-palette", cfg.palette);
      setVal("#plot-custom-colors", cfg.custom_colors ?? "");
      setVal("#plot-error-bar", cfg.error_bar);
      setChk("#plot-show-points", cfg.show_points);
      setVal("#plot-pt-size", cfg.point_size);
      setVal("#plot-pt-alpha", cfg.point_alpha);
      setVal("#plot-box-alpha", cfg.box_alpha);
      setVal("#plot-line-width", cfg.line_width);
      setVal("#plot-bar-width", cfg.bar_width);
      setChk("#plot-show-sig", cfg.show_significance);
      setVal("#plot-sig-style", cfg.sig_style);
      renderPaletteSwatches();
      schedulePlotPreview(80);
      showToast(`已還原歷史圖表參數：${op.title}（${op.filename}）`);
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

/* =========================================================================
 * LocalStorage History & Reusable Style Presets
 * ========================================================================= */

function readLocalList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* ignore storage quota errors */
  }
}

function recordStatsHistory(payload) {
  const list = readLocalList(LS_STATS_HISTORY);
  const varsDesc = [
    payload.value_col,
    payload.group_col,
    payload.factor_a_col,
    payload.factor_b_col,
    payload.var1_col,
    payload.var2_col,
    payload.row_col,
    payload.col_col,
    payload.x_col,
    payload.y_col,
    ...(payload.columns || []).slice(0, 2),
  ]
    .filter(Boolean)
    .join(" / ");

  const entry = {
    id: `${Date.now()}`,
    test_type: payload.test_type,
    label: TEST_LABELS[payload.test_type] || payload.test_type,
    vars_desc: varsDesc || "預設配置",
    config: { ...payload },
    saved_at: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
  };
  delete entry.config.dataset_id;

  const deduped = list.filter((it) => !(it.test_type === entry.test_type && it.vars_desc === entry.vars_desc));
  deduped.unshift(entry);
  writeLocalList(LS_STATS_HISTORY, deduped.slice(0, 8));
  renderStatsHistoryUI();
}

function renderStatsHistoryUI() {
  const list = readLocalList(LS_STATS_HISTORY);
  const megaBox = $("#mega-stats-history");
  const inlineWrap = $("#inline-stats-history-wrap");
  const inlineBox = $("#inline-stats-history");

  if (!list.length) {
    if (megaBox) {
      megaBox.innerHTML = `<div class="history-empty">尚無近期分析紀錄。執行檢定後將自動保存於本機瀏覽器，供隨時一鍵重現。</div>`;
    }
    inlineWrap?.classList.add("hidden");
    return;
  }

  if (megaBox) {
    megaBox.innerHTML = list
      .map(
        (item, idx) => `
        <button type="button" class="mega-item js-apply-stats-history" data-history-idx="${idx}">
          <span class="mega-item-name">${esc(item.label)} <span style="font-weight:400; color:var(--ink-light); font-size:0.72rem;">(${esc(item.saved_at)})</span></span>
          <span class="mega-item-desc">${esc(item.vars_desc)}</span>
        </button>`
      )
      .join("");
    $$(".js-apply-stats-history").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = list[Number(btn.dataset.historyIdx)];
        if (entry) applyStatsHistoryEntry(entry);
      });
    });
  }

  if (inlineBox && inlineWrap) {
    inlineWrap.classList.remove("hidden");
    inlineBox.innerHTML = list
      .slice(0, 5)
      .map(
        (item, idx) =>
          `<button type="button" class="history-chip js-inline-history" data-history-idx="${idx}" title="${esc(item.vars_desc)}">${esc(item.label)}</button>`
      )
      .join("");
    $$(".js-inline-history").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = list[Number(btn.dataset.historyIdx)];
        if (entry) applyStatsHistoryEntry(entry);
      });
    });
  }
}

function applyStatsHistoryEntry(entry) {
  closeMegaMenus();
  switchTab("stats");
  $("#test-type").value = entry.test_type;
  renderStatsDynamicFields();

  if (state.dataset && entry.config) {
    const colSet = new Set(state.dataset.columns.map((c) => c.name));
    const setIfValid = (id, val) => {
      const el = $(id);
      if (el && val && colSet.has(val)) el.value = val;
    };
    setIfValid("#stat-value-col", entry.config.value_col);
    setIfValid("#stat-group-col", entry.config.group_col);
    setIfValid("#stat-factor-a", entry.config.factor_a_col);
    setIfValid("#stat-factor-b", entry.config.factor_b_col);
    setIfValid("#stat-var1-col", entry.config.var1_col);
    setIfValid("#stat-var2-col", entry.config.var2_col);
    setIfValid("#stat-row-col", entry.config.row_col);
    setIfValid("#stat-col-col", entry.config.col_col);
    setIfValid("#stat-x-col", entry.config.x_col);
    setIfValid("#stat-y-col", entry.config.y_col);
    if (entry.config.posthoc_method && $("#stat-posthoc")) {
      $("#stat-posthoc").value = entry.config.posthoc_method;
    }
    showToast(`已載入先前分析方法：${entry.label}`);
  } else {
    showToast(`已切換至「${entry.label}」，匯入資料後即可執行`);
  }
}

function saveCurrentPlotPreset() {
  if (!state.dataset) {
    showToast("請先匯入資料集並設定圖表參數", true);
    return;
  }
  const cfg = collectPlotConfig("png");
  const stylePreset = {
    plot_type: cfg.plot_type,
    width: cfg.width,
    height: cfg.height,
    size_unit: cfg.size_unit,
    dpi: cfg.dpi,
    transparent_bg: cfg.transparent_bg,
    font_family: cfg.font_family,
    title_size: cfg.title_size,
    axis_label_size: cfg.axis_label_size,
    tick_label_size: cfg.tick_label_size,
    legend_size: cfg.legend_size,
    annotation_size: cfg.annotation_size,
    tick_direction: cfg.tick_direction,
    x_tick_rotation: cfg.x_tick_rotation,
    despine: cfg.despine,
    axis_line_width: cfg.axis_line_width,
    show_grid: cfg.show_grid,
    palette: cfg.palette,
    custom_colors: cfg.custom_colors,
    error_bar: cfg.error_bar,
    show_points: cfg.show_points,
    point_size: cfg.point_size,
    point_alpha: cfg.point_alpha,
    box_alpha: cfg.box_alpha,
    line_width: cfg.line_width,
    bar_width: cfg.bar_width,
    sig_style: cfg.sig_style,
  };

  const label = `${PLOT_LABELS[cfg.plot_type] || cfg.plot_type}｜${cfg.palette.toUpperCase()} (${cfg.width}×${cfg.height}${cfg.size_unit})`;
  const desc = `${cfg.font_family} · ${cfg.dpi} DPI · 標題 ${cfg.title_size}pt`;

  const list = readLocalList(LS_PLOT_PRESETS);
  list.unshift({ id: `${Date.now()}`, label, desc, style: stylePreset });
  writeLocalList(LS_PLOT_PRESETS, list.slice(0, 8));
  renderPlotPresetsUI();
  showToast(`已儲存期刊繪圖版型：${label}`);
}

function renderPlotPresetsUI() {
  const list = readLocalList(LS_PLOT_PRESETS);
  const box = $("#mega-plot-presets");
  if (!box) return;
  if (!list.length) {
    box.innerHTML = `<div class="history-empty">尚無已儲存版型。於繪圖工作台微調字型、尺寸、刻度與配色後，可一鍵儲存供後續研究重複套用。</div>`;
    return;
  }
  box.innerHTML = list
    .map(
      (p, idx) => `
      <button type="button" class="mega-item js-apply-plot-preset" data-preset-idx="${idx}">
        <span class="mega-item-name">${esc(p.label)}</span>
        <span class="mega-item-desc">${esc(p.desc)}</span>
      </button>`
    )
    .join("");
  $$(".js-apply-plot-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = list[Number(btn.dataset.presetIdx)];
      if (preset) applyPlotPreset(preset);
    });
  });
}

function applyPlotPreset(preset) {
  closeMegaMenus();
  switchTab("plot");
  const s = preset.style || {};
  const setVal = (id, v) => {
    const el = $(id);
    if (el && v !== undefined && v !== null) el.value = v;
  };
  const setChk = (id, v) => {
    const el = $(id);
    if (el && typeof v === "boolean") el.checked = v;
  };
  setVal("#plot-type", s.plot_type);
  setVal("#plot-width", s.width);
  setVal("#plot-height", s.height);
  setVal("#plot-unit", s.size_unit);
  setVal("#plot-dpi", s.dpi);
  setChk("#plot-transparent", s.transparent_bg);
  setVal("#plot-font", s.font_family);
  setVal("#plot-title-size", s.title_size);
  setVal("#plot-axis-size", s.axis_label_size);
  setVal("#plot-tick-size", s.tick_label_size);
  setVal("#plot-legend-size", s.legend_size);
  setVal("#plot-ann-size", s.annotation_size);
  setVal("#plot-tick-dir", s.tick_direction);
  setVal("#plot-xrot", s.x_tick_rotation);
  setChk("#plot-despine", s.despine);
  setVal("#plot-axis-lw", s.axis_line_width);
  setVal("#plot-grid", s.show_grid);
  setVal("#plot-palette", s.palette);
  setVal("#plot-custom-colors", s.custom_colors ?? "");
  setVal("#plot-error-bar", s.error_bar);
  setChk("#plot-show-points", s.show_points);
  setVal("#plot-pt-size", s.point_size);
  setVal("#plot-pt-alpha", s.point_alpha);
  setVal("#plot-box-alpha", s.box_alpha);
  setVal("#plot-line-width", s.line_width);
  setVal("#plot-bar-width", s.bar_width);
  setVal("#plot-sig-style", s.sig_style);
  renderPaletteSwatches();
  schedulePlotPreview(80);
  showToast(`已套用繪圖版型：${preset.label}`);
}

/* =========================================================================
 * Hermès-Style Mega-Dropdown Controller
 * ========================================================================= */

function openMegaMenu(menuName) {
  clearTimeout(state.menuCloseTimer);
  state.openMenu = menuName;
  ["stats", "plot"].forEach((name) => {
    const panel = $(`#mega-panel-${name}`);
    const trigger = $(`#nav-${name}-trigger`);
    const isOpen = name === menuName;
    panel?.classList.toggle("open", isOpen);
    trigger?.setAttribute("aria-expanded", String(isOpen));
  });
  $("#menu-backdrop")?.classList.add("open");
}

function closeMegaMenus() {
  clearTimeout(state.menuCloseTimer);
  state.openMenu = null;
  ["stats", "plot"].forEach((name) => {
    $(`#mega-panel-${name}`)?.classList.remove("open");
    $(`#nav-${name}-trigger`)?.setAttribute("aria-expanded", "false");
  });
  $("#menu-backdrop")?.classList.remove("open");
}

function scheduleCloseMegaMenus() {
  clearTimeout(state.menuCloseTimer);
  state.menuCloseTimer = setTimeout(closeMegaMenus, 180);
}

/* =========================================================================
 * Top-Synchronized Horizontal Scrollbar Helper
 * ========================================================================= */

const syncedScrollPairs = [];

function bindSynchronizedScrollbar(topId, innerId, bodyId) {
  const topEl = $(`#${topId}`);
  const innerEl = $(`#${innerId}`);
  const bodyEl = $(`#${bodyId}`);
  if (!topEl || !innerEl || !bodyEl) return;

  let syncing = false;
  topEl.addEventListener("scroll", () => {
    if (syncing) return;
    syncing = true;
    bodyEl.scrollLeft = topEl.scrollLeft;
    syncing = false;
  });
  bodyEl.addEventListener("scroll", () => {
    if (syncing) return;
    syncing = true;
    topEl.scrollLeft = bodyEl.scrollLeft;
    syncing = false;
  });

  const refresh = () => {
    const sw = bodyEl.scrollWidth;
    const cw = bodyEl.clientWidth;
    innerEl.style.width = `${Math.max(sw, cw + 1)}px`;
    const needsScroll = sw > cw + 2;
    topEl.style.opacity = needsScroll ? "1" : "0.45";
  };

  syncedScrollPairs.push(refresh);
}

function refreshAllSyncedScrollbars() {
  requestAnimationFrame(() => {
    syncedScrollPairs.forEach((fn) => fn());
  });
}

/* =========================================================================
 * Smooth Page Transitions & Onboarding Spotlight
 * ========================================================================= */

function updateNavSlidingIndicator() {
  const nav = $("#primary-nav-links");
  const indicator = $("#nav-sliding-indicator");
  const activeBtn = $(`.nav-link[data-tab="${state.activeTab}"]`);
  if (!nav || !indicator || !activeBtn) return;

  const navRect = nav.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  if (btnRect.width <= 0) return;

  indicator.style.width = `${btnRect.width}px`;
  indicator.style.transform = `translate3d(${btnRect.left - navRect.left}px, 0, 0)`;
  indicator.style.opacity = "1";
}

function triggerPageProgress() {
  const bar = $("#page-progress");
  if (!bar) return;
  bar.classList.remove("running");
  void bar.offsetWidth;
  bar.classList.add("running");
  clearTimeout(bar._timer);
  bar._timer = setTimeout(() => bar.classList.remove("running"), 460);
}

function clearTransitionClasses(el) {
  if (!el) return;
  el.classList.remove(
    "is-leaving-forward",
    "is-leaving-backward",
    "is-entering-forward",
    "is-entering-backward"
  );
}

function switchTab(tabName, { smoothScroll = true } = {}) {
  if (!TAB_ORDER.includes(tabName)) return;

  const prevTab = state.activeTab;
  const prevPanel = $(`#tab-${prevTab}`);
  const nextPanel = $(`#tab-${tabName}`);
  if (!nextPanel) return;

  if (prevTab === tabName && nextPanel.classList.contains("active")) {
    updateNavSlidingIndicator();
    return;
  }

  const direction = TAB_ORDER.indexOf(tabName) >= TAB_ORDER.indexOf(prevTab) ? "forward" : "backward";
  const token = ++state.transitionToken;
  state.activeTab = tabName;

  triggerPageProgress();
  $$(".nav-link").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tabName));
  updateNavSlidingIndicator();

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const activateNext = () => {
    if (token !== state.transitionToken) return;
    $$(".tab-panel").forEach((sec) => {
      clearTransitionClasses(sec);
      sec.classList.toggle("active", sec === nextPanel);
    });

    if (!reducedMotion) {
      nextPanel.classList.add(direction === "forward" ? "is-entering-forward" : "is-entering-backward");
      setTimeout(() => {
        if (token === state.transitionToken) clearTransitionClasses(nextPanel);
      }, 420);
    }

    if (smoothScroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (tabName === "data") {
      refreshAllSyncedScrollbars();
    }
    if (tabName === "health" && state.dataset) {
      renderHealthLiveStrip(state.dataset);
      renderDataHealthPanel(state.dataset.health_check);
      renderColumnExclusionGrid();
      if (state.dataset.missing_report?.strategy === "drop_custom_rows") {
        $("#custom-drop-rows-panel")?.classList.remove("hidden");
        renderCustomDropRowsList();
      }
    }
    if (tabName === "plot" && state.dataset) {
      schedulePlotPreview(120);
    }
    if (tabName === "review") {
      loadReviewHub();
    }
    if (tabName === "report") {
      renderReportStudio();
    }
  };

  if (prevPanel && prevPanel !== nextPanel && prevPanel.classList.contains("active") && !reducedMotion) {
    clearTransitionClasses(prevPanel);
    prevPanel.classList.add(direction === "forward" ? "is-leaving-forward" : "is-leaving-backward");
    if (isPortalFxEnabled()) {
      playPortalWarp(tabName, activateNext);
    } else {
      setTimeout(activateNext, 160);
    }
  } else {
    activateNext();
  }
}

function setSpotlightStep(idx) {
  const cards = $$(".onboarding-card");
  if (!cards.length) return;
  state.spotlightIdx = ((idx % cards.length) + cards.length) % cards.length;
  cards.forEach((c, i) => {
    c.classList.remove("active");
    if (i === state.spotlightIdx) {
      void c.offsetWidth;
      c.classList.add("active");
    }
  });
  const indicator = $("#spotlight-indicator");
  if (indicator) {
    const numStr = String(state.spotlightIdx + 1).padStart(2, "0");
    indicator.textContent = `${state.spotlightRunning ? "步驟導覽" : "已暫停切換"} · ${numStr} / 03`;
  }
}

function startSpotlightCycle() {
  clearInterval(state.spotlightTimer);
  if (!state.spotlightRunning) return;
  state.spotlightTimer = setInterval(() => {
    if (state.activeTab === "home") {
      setSpotlightStep(state.spotlightIdx + 1);
    }
  }, 4800);
}

/* =========================================================================
 * App Initialization
 * ========================================================================= */

async function initApp() {
  // Primary nav clicks
  $$("[data-tab]").forEach((el) => {
    el.addEventListener("click", (e) => {
      const targetTab = el.dataset.tab;
      if (el.classList.contains("has-dropdown")) {
        const menuName = el.closest(".mega-trigger-wrap")?.dataset.menu;
        if (state.openMenu === menuName) {
          closeMegaMenus();
          switchTab(targetTab);
        } else {
          openMegaMenu(menuName);
        }
        e.stopPropagation();
        return;
      }
      closeMegaMenus();
      switchTab(targetTab);
    });
  });

  // Hermès hover intent for mega-dropdowns on desktop
  $$(".mega-trigger-wrap").forEach((wrap) => {
    const menuName = wrap.dataset.menu;
    wrap.addEventListener("mouseenter", () => {
      if (window.innerWidth > 820) openMegaMenu(menuName);
    });
    wrap.addEventListener("mouseleave", () => {
      if (window.innerWidth > 820) scheduleCloseMegaMenus();
    });
  });

  $$(".mega-panel").forEach((panel) => {
    panel.addEventListener("mouseenter", () => clearTimeout(state.menuCloseTimer));
    panel.addEventListener("mouseleave", () => {
      if (window.innerWidth > 820) scheduleCloseMegaMenus();
    });
  });

  $("#menu-backdrop")?.addEventListener("click", closeMegaMenus);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMegaMenus();
    if (!e.altKey) return;
    const idx = TAB_ORDER.indexOf(state.activeTab);
    if (e.key === "ArrowRight" && idx < TAB_ORDER.length - 1) {
      e.preventDefault();
      closeMegaMenus();
      switchTab(TAB_ORDER[idx + 1]);
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      closeMegaMenus();
      switchTab(TAB_ORDER[idx - 1]);
    }
  });

  // Mega-menu item selection: jump straight to chosen statistical test
  $$("[data-select-test]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const method = btn.dataset.selectTest;
      closeMegaMenus();
      switchTab("stats");
      $("#test-type").value = method;
      renderStatsDynamicFields();
      showToast(`已選擇分析方法：${TEST_LABELS[method] || method}`);
    });
  });

  // Mega-menu item selection: jump straight to chosen publication plot type
  $$("[data-select-plot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ptype = btn.dataset.selectPlot;
      closeMegaMenus();
      switchTab("plot");
      $("#plot-type").value = ptype;
      if (state.dataset) schedulePlotPreview(80);
      showToast(`已選擇圖表類型：${PLOT_LABELS[ptype] || ptype}`);
    });
  });

  // Hero & inline mega-menu openers
  $("#hero-btn-open-stats-menu")?.addEventListener("click", () => openMegaMenu("stats"));
  $("#btn-open-stats-mega-inline")?.addEventListener("click", () => openMegaMenu("stats"));
  $("#btn-back-to-data-inline")?.addEventListener("click", () => switchTab("data"));
  $("#hero-btn-history")?.addEventListener("click", () => {
    switchTab("data", { smoothScroll: false });
    setTimeout(() => {
      $("#history-hub-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 240);
  });

  // History filter & refresh controls
  $("#btn-ops-filter-all")?.addEventListener("click", () => {
    state.opsFilterMode = "all";
    $("#btn-ops-filter-all")?.classList.add("active-filter");
    $("#btn-ops-filter-current")?.classList.remove("active-filter");
    loadServerHistory();
  });
  $("#btn-ops-filter-current")?.addEventListener("click", () => {
    state.opsFilterMode = "current";
    $("#btn-ops-filter-current")?.classList.add("active-filter");
    $("#btn-ops-filter-all")?.classList.remove("active-filter");
    loadServerHistory();
  });
  $("#btn-refresh-history")?.addEventListener("click", () => {
    loadServerHistory();
    showToast("已重新整理本機歷史紀錄");
  });

  // Clear history / presets buttons
  $("#btn-clear-stats-history")?.addEventListener("click", () => {
    writeLocalList(LS_STATS_HISTORY, []);
    renderStatsHistoryUI();
    showToast("已清除分析紀錄");
  });
  $("#btn-clear-plot-presets")?.addEventListener("click", () => {
    writeLocalList(LS_PLOT_PRESETS, []);
    renderPlotPresetsUI();
    showToast("已清除繪圖版型紀錄");
  });

  // Save plot preset buttons
  $("#btn-save-plot-preset")?.addEventListener("click", saveCurrentPlotPreset);
  $("#btn-save-preset-inline")?.addEventListener("click", saveCurrentPlotPreset);

  // Onboarding spotlight
  $("#scroll-to-onboarding")?.addEventListener("click", () => {
    $("#onboarding-showcase")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  const onboardingGrid = $(".onboarding-grid");
  $$(".onboarding-card").forEach((card) => {
    card.addEventListener("mouseenter", () => onboardingGrid?.classList.add("paused"));
    card.addEventListener("mouseleave", () => {
      if (state.spotlightRunning) onboardingGrid?.classList.remove("paused");
    });
    card.addEventListener("click", () => {
      const target = card.dataset.targetTab;
      if (target) switchTab(target);
    });
  });
  $("#btn-toggle-spotlight")?.addEventListener("click", () => {
    state.spotlightRunning = !state.spotlightRunning;
    $("#btn-toggle-spotlight").textContent = state.spotlightRunning ? "暫停切換" : "恢復自動切換";
    onboardingGrid?.classList.toggle("paused", !state.spotlightRunning);
    setSpotlightStep(state.spotlightIdx);
    if (state.spotlightRunning) startSpotlightCycle();
    else clearInterval(state.spotlightTimer);
  });
  setSpotlightStep(0);
  startSpotlightCycle();

  // Synchronized top scrollbars + left/right nudge controls
  bindSynchronizedScrollbar("columns-top-scroll", "columns-top-scroll-inner", "columns-scroll-body");
  bindSynchronizedScrollbar("preview-top-scroll", "preview-top-scroll-inner", "preview-scroll-body");
  window.addEventListener("resize", () => {
    refreshAllSyncedScrollbars();
    updateNavSlidingIndicator();
  });
  requestAnimationFrame(updateNavSlidingIndicator);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateNavSlidingIndicator);
  }

  $$(".js-scroll-nudge").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetEl = $(`#${btn.dataset.target}`);
      const delta = Number(btn.dataset.dir || 260);
      if (targetEl) targetEl.scrollBy({ left: delta, behavior: "smooth" });
    });
  });

  // Next-step shortcuts
  $("#btn-goto-stats")?.addEventListener("click", () => switchTab("stats"));
  $("#btn-goto-stats-top")?.addEventListener("click", () => switchTab("stats"));

  // File upload & sample load triggers
  const fileInput = $("#file-input");
  const uploadZone = $("#upload-zone");
  const triggerFileChoose = (e) => {
    e.stopPropagation();
    closeMegaMenus();
    fileInput.click();
  };
  ["#btn-choose-file", "#hero-btn-upload", "#topbar-btn-upload"].forEach((id) => {
    $(id)?.addEventListener("click", triggerFileChoose);
  });
  $$(".js-trigger-upload").forEach((btn) => btn.addEventListener("click", triggerFileChoose));

  uploadZone?.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    fileInput.click();
  });
  fileInput.addEventListener("change", async () => {
    const selected = fileInput.files && fileInput.files[0];
    if (selected) {
      try {
        await handleFileUpload(selected);
      } finally {
        fileInput.value = "";
      }
    }
  });
  uploadZone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("dragover");
  });
  uploadZone?.addEventListener("dragleave", () => uploadZone.classList.remove("dragover"));
  uploadZone?.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("dragover");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  });

  const handleLoadSample = async (e) => {
    e.stopPropagation();
    closeMegaMenus();
    try {
      const data = await apiJson("/api/datasets/sample", { method: "POST" });
      onDatasetLoaded(data, true);
      try {
        localStorage.setItem(LS_LAST_DATASET, data.dataset_id);
      } catch {
        /* ignore */
      }
      await loadServerHistory();
      setEnergyLevel(Math.max(currentEnergyPct, 52), { surge: true });
      if (isAutoSwitchEnabled()) {
        showToast("已載入臨床研究範例資料集（n = 38），正自動切換至 3F 資料健檢與清理區");
        setTimeout(() => switchTab("health"), 200);
      } else {
        showToast("已載入臨床研究範例資料集（n = 38）");
      }
    } catch (err) {
      showToast(err.message, true);
    }
  };
  ["#btn-load-sample", "#hero-btn-sample"].forEach((id) => {
    $(id)?.addEventListener("click", handleLoadSample);
  });
  $$(".js-trigger-sample").forEach((btn) => btn.addEventListener("click", handleLoadSample));

  // Dataset configuration & Custom Row Deletion + Cleaned Data Export
  $("#missing-strategy").addEventListener("change", () => {
    const val = $("#missing-strategy").value;
    const panel = $("#custom-drop-rows-panel");
    if (val === "drop_custom_rows") {
      panel?.classList.remove("hidden");
      renderCustomDropRowsList();
      configureDataset({
        missing_strategy: "drop_custom_rows",
        custom_drop_rows: Array.from(state.customDropDraft || []).sort((a, b) => a - b),
      });
    } else {
      panel?.classList.add("hidden");
      configureDataset({ missing_strategy: val });
    }
  });
  $("#sheet-select").addEventListener("change", () => {
    configureDataset({ sheet_name: $("#sheet-select").value });
  });

  $("#btn-filter-missing-rows")?.addEventListener("click", () => {
    state.customDropFilter = "missing";
    $("#btn-filter-missing-rows")?.classList.add("btn-steel", "active-row-filter");
    $("#btn-filter-missing-rows")?.classList.remove("btn-secondary");
    $("#btn-filter-all-rows")?.classList.remove("btn-steel", "active-row-filter");
    $("#btn-filter-all-rows")?.classList.add("btn-secondary");
    renderCustomDropRowsList();
  });

  $("#btn-filter-all-rows")?.addEventListener("click", () => {
    state.customDropFilter = "all";
    $("#btn-filter-all-rows")?.classList.add("btn-steel", "active-row-filter");
    $("#btn-filter-all-rows")?.classList.remove("btn-secondary");
    $("#btn-filter-missing-rows")?.classList.remove("btn-steel", "active-row-filter");
    $("#btn-filter-missing-rows")?.classList.add("btn-secondary");
    renderCustomDropRowsList();
  });

  $("#btn-select-all-missing-rows")?.addEventListener("click", () => {
    const diags = state.dataset?.health_check?.row_diagnostics || [];
    state.customDropDraft = new Set(diags.filter((r) => r.missing_count > 0).map((r) => r.row_index));
    renderCustomDropRowsList();
  });

  $("#btn-clear-custom-drop-rows")?.addEventListener("click", () => {
    state.customDropDraft = new Set();
    const inp = $("#custom-drop-text-input");
    if (inp) inp.value = "";
    renderCustomDropRowsList();
  });

  $("#btn-parse-custom-drop-text")?.addEventListener("click", () => {
    const raw = ($("#custom-drop-text-input")?.value || "").trim();
    if (!raw || !state.dataset) return;
    const maxN = state.dataset.raw_n_rows || 0;
    const next = new Set(state.customDropDraft || []);
    raw.split(/[,，;\s]+/).forEach((tok) => {
      const mRange = tok.match(/^(\d+)\s*[-~–]\s*(\d+)$/);
      if (mRange) {
        const a = Math.max(1, parseInt(mRange[1], 10));
        const b = Math.min(maxN, parseInt(mRange[2], 10));
        for (let k = Math.min(a, b); k <= Math.max(a, b); k++) next.add(k - 1);
      } else if (/^\d+$/.test(tok)) {
        const num = parseInt(tok, 10);
        if (num >= 1 && num <= maxN) next.add(num - 1);
      }
    });
    state.customDropDraft = next;
    renderCustomDropRowsList();
    showToast(`已勾選 ${next.size} 列（尚未套用，請按「套用自訂刪列」）`);
  });

  $("#btn-apply-custom-drop")?.addEventListener("click", () => {
    const rows = Array.from(state.customDropDraft || []).sort((a, b) => a - b);
    configureDataset({ missing_strategy: "drop_custom_rows", custom_drop_rows: rows });
  });

  const downloadCleaned = async (fmt) => {
    if (!state.dataset) return;
    try {
      showToast(`正在下載清理後資料集（${fmt === "xlsx" ? "Excel .xlsx" : "CSV"}）`);
      const resp = await fetch(`/api/datasets/${encodeURIComponent(state.dataset.dataset_id)}/export?fmt=${fmt}`);
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.detail || `匯出失敗 (${resp.status})`);
      }
      const blob = await resp.blob();
      const stem = (state.dataset.filename || "dataset").replace(/\.[^.]+$/, "");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${stem}_cleaned.${fmt}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      showToast(err.message, true);
    }
  };
  $("#btn-export-cleaned-csv")?.addEventListener("click", () => downloadCleaned("csv"));
  $("#btn-export-cleaned-xlsx")?.addEventListener("click", () => downloadCleaned("xlsx"));

  // Dedicated Data Health & Column Exclusion navigation & action buttons
  $("#dataset-pill")?.addEventListener("click", () => {
    if (state.dataset) switchTab("health");
    else fileInput.click();
  });
  $("#btn-goto-health-from-data")?.addEventListener("click", () => switchTab("health"));
  $("#btn-health-back-data")?.addEventListener("click", () => switchTab("data"));
  $("#btn-health-goto-stats")?.addEventListener("click", () => switchTab("stats"));

  $("#col-exclusion-search")?.addEventListener("input", (e) => {
    state.colExclusionSearch = (e.target.value || "").trim().toLowerCase();
    renderColumnExclusionGrid();
  });

  $$("#col-exclusion-filters [data-col-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.colExclusionFilter = btn.dataset.colFilter || "all";
      $$("#col-exclusion-filters [data-col-filter]").forEach((b) => {
        const isAct = b === btn;
        b.classList.toggle("btn-steel", isAct);
        b.classList.toggle("active-col-filter", isAct);
        b.classList.toggle("btn-secondary", !isAct);
      });
      renderColumnExclusionGrid();
    });
  });

  $("#btn-drop-missing-cols")?.addEventListener("click", () => {
    const rawCols = state.dataset?.all_raw_columns || state.dataset?.columns || [];
    const candidates = rawCols.filter((c) => c.missing_count > 0).map((c) => c.name);
    if (!candidates.length) {
      showToast("目前所有欄目皆無遺漏值");
      return;
    }
    state.droppedColsDraft = new Set(candidates);
    renderColumnExclusionGrid();
    const estRows = estimateRowsDroppedByCols(state.droppedColsDraft);
    showToast(`已勾選 ${candidates.length} 個含遺漏欄目（預計刪除 ${estRows} 列），請按「套用缺失值刪列」確認`);
  });

  $("#btn-drop-high-missing-cols")?.addEventListener("click", () => {
    const rawCols = state.dataset?.all_raw_columns || state.dataset?.columns || [];
    const candidates = rawCols.filter((c) => c.missing_pct >= 10).map((c) => c.name);
    if (!candidates.length) {
      showToast("目前沒有遺漏率 ≥ 10% 的高遺漏欄目");
      return;
    }
    state.droppedColsDraft = new Set(candidates);
    renderColumnExclusionGrid();
    const estRows = estimateRowsDroppedByCols(state.droppedColsDraft);
    showToast(`已勾選 ${candidates.length} 個高遺漏欄目（預計刪除 ${estRows} 列），請按「套用缺失值刪列」確認`);
  });

  $("#btn-restore-all-cols")?.addEventListener("click", () => {
    state.droppedColsDraft = new Set();
    renderColumnExclusionGrid();
    configureDataset({ missing_strategy: "pairwise", missing_columns: [], dropped_columns: [] });
  });

  const applyDroppedColumns = () => {
    const selectedCols = Array.from(state.droppedColsDraft || []);
    if (selectedCols.length === 0) {
      configureDataset({ missing_strategy: "pairwise", missing_columns: [], dropped_columns: [] });
    } else {
      configureDataset({ missing_strategy: "drop_rows", missing_columns: selectedCols, dropped_columns: [] });
    }
  };
  $("#btn-apply-dropped-cols")?.addEventListener("click", applyDroppedColumns);
  $("#btn-apply-dropped-cols-inline")?.addEventListener("click", applyDroppedColumns);

  // Stats events
  $("#test-type").addEventListener("change", renderStatsDynamicFields);
  $("#btn-run-stats").addEventListener("click", runStatisticalTest);

  // Plot studio controls
  $("#plot-size-preset").addEventListener("change", () => {
    const id = $("#plot-size-preset").value;
    const preset = (state.plotOptions?.size_presets || []).find((p) => p.id === id);
    if (preset) {
      $("#plot-width").value = preset.width;
      $("#plot-height").value = preset.height;
      $("#plot-unit").value = preset.unit;
      schedulePlotPreview(120);
    }
  });
  $("#plot-palette").addEventListener("change", () => {
    renderPaletteSwatches();
    schedulePlotPreview(120);
  });
  $$("#tab-plot input, #tab-plot select").forEach((el) => {
    if (el.id === "plot-size-preset") return;
    el.addEventListener("change", () => schedulePlotPreview(150));
    if (el.type === "text" || el.type === "number") {
      el.addEventListener("input", () => schedulePlotPreview(450));
    }
  });

  $("#btn-refresh-plot").addEventListener("click", () => renderPlotPreview());
  $("#btn-download-png").addEventListener("click", () => downloadPlot("png"));
  $("#btn-download-svg").addEventListener("click", () => downloadPlot("svg"));
  $("#btn-add-plot-to-report")?.addEventListener("click", addCurrentPlotToReport);

  $("#btn-apply-plot-command")?.addEventListener("click", () => {
    applySmartPlotCommand($("#plot-ai-command-input")?.value || "");
  });
  $("#plot-ai-command-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applySmartPlotCommand($("#plot-ai-command-input")?.value || "");
    }
  });
  $$(".js-plot-quick-cmd").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.cmd || "";
      const inp = $("#plot-ai-command-input");
      if (inp) inp.value = cmd;
      applySmartPlotCommand(cmd);
    });
  });

  // Bind Dataset Analysis Review Hub & Editable Report Builder events
  bindReviewAndReportEvents();
  bindDerivedGroupingEvents();

  // Immediately initialize all interactive UI BEFORE awaiting Pyodide/API hydration!
  renderStatsHistoryUI();
  renderPlotPresetsUI();
  initMonsters3DInteractions();

  // Hydrate plot options & server/browser history asynchronously without blocking clicks
  try {
    state.plotOptions = await apiJson("/api/plot/options");
    populatePlotOptionSelectors(state.plotOptions);
  } catch (err) {
    showToast("無法載入繪圖選項：" + err.message, true);
  }

  await loadServerHistory();
  if (!state.dataset && state.historicalDatasets.length > 0) {
    let lastId = null;
    try {
      lastId = localStorage.getItem(LS_LAST_DATASET);
    } catch {
      lastId = null;
    }
    const target = state.historicalDatasets.find((d) => d.dataset_id === lastId) || state.historicalDatasets[0];
    if (target) {
      await restoreHistoricalDataset(target.dataset_id, { silent: true, switchToData: false });
    }
  }
}

/* =========================================================================
 * Stage 01: Data Preparation, Variable Typing & Missing Audit
 * ========================================================================= */

async function handleFileUpload(file) {
  const form = new FormData();
  form.append("file", file);
  try {
    showToast(`正在解析 ${file.name}...`);
    const data = await apiJson("/api/datasets/upload", { method: "POST", body: form });
    onDatasetLoaded(data, true);
    try {
      localStorage.setItem(LS_LAST_DATASET, data.dataset_id);
    } catch {
      /* ignore */
    }
    await loadServerHistory();
    setEnergyLevel(Math.max(currentEnergyPct, 52), { surge: true });
    if (isAutoSwitchEnabled()) {
      showToast(`已匯入 ${data.filename}（n = ${data.n_rows} × ${data.n_cols} 變項），自動跳轉至 3F 資料健檢與清理區`);
      setTimeout(() => switchTab("health"), 220);
    } else {
      showToast(`已匯入 ${data.filename}（${data.n_rows} 筆 × ${data.n_cols} 變項）`);
    }
  } catch (err) {
    console.error("[PubStat Upload Error]", err);
    showToast(`上傳失敗：${err.message || "請確認檔案格式為 .csv 或 .xlsx"}`, true);
  }
}

async function configureDataset(patch) {
  if (!state.dataset) return;
  try {
    const data = await apiJson(`/api/datasets/${state.dataset.dataset_id}/configure`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    onDatasetLoaded(data, false);
    await loadServerHistory();
    showToast("已更新變項與遺漏值處置設定");
  } catch (err) {
    showToast(err.message, true);
  }
}

function onDatasetLoaded(data, resetStats = true) {
  state.dataset = data;
  state.reviewDatasetId = data.dataset_id;
  if (resetStats) {
    state.lastStatsResult = null;
    state.sigAnnotations = [];
    state.forestItems = [];
    state.groupFilter = null;
  }

  const pill = $("#dataset-pill");
  pill.textContent = `${data.filename}｜n = ${data.n_rows} × ${data.n_cols} 變項`;
  pill.classList.add("loaded");

  $("#data-workspace").classList.remove("hidden");
  $("#health-no-data")?.classList.add("hidden");
  $("#health-workspace")?.classList.remove("hidden");
  $("#btn-goto-stats-top")?.classList.remove("hidden");
  $("#btn-save-plot-preset")?.classList.remove("hidden");
  $("#stats-no-data").classList.add("hidden");
  $("#stats-workspace").classList.remove("hidden");
  $("#plot-no-data").classList.add("hidden");
  $("#plot-workspace").classList.remove("hidden");
  $("#review-no-data")?.classList.add("hidden");
  $("#review-workspace")?.classList.remove("hidden");
  $("#report-no-data")?.classList.add("hidden");
  $("#report-workspace")?.classList.remove("hidden");

  const totalMissing = data.columns.reduce((acc, c) => acc + c.missing_count, 0);
  const metaExtra = data.file_type === "excel"
    ? `工作表：${esc(data.active_sheet)}`
    : `字元編碼：${esc(data.encoding || "UTF-8")}`;

  $("#data-metrics").innerHTML = `
    <div class="metric-box"><div class="metric-label">有效觀測樣本數（原始 ${data.raw_n_rows}）</div><div class="metric-value">${data.n_rows}</div></div>
    <div class="metric-box"><div class="metric-label">分析變項總數</div><div class="metric-value">${data.n_cols}</div></div>
    <div class="metric-box"><div class="metric-label">剩餘遺漏值格數</div><div class="metric-value">${totalMissing}</div></div>
    <div class="metric-box"><div class="metric-label">檔案結構資訊</div><div class="metric-value" style="font-size:0.95rem; margin-top:0.25rem;">${metaExtra}</div></div>
  `;

  const sheetWrap = $("#sheet-selector-wrap");
  if (data.sheet_names && data.sheet_names.length > 0) {
    sheetWrap.style.display = "block";
    $("#sheet-select").innerHTML = data.sheet_names
      .map((s) => `<option value="${esc(s)}" ${s === data.active_sheet ? "selected" : ""}>${esc(s)}</option>`)
      .join("");
  } else {
    sheetWrap.style.display = "none";
  }

  const rep = data.missing_report;
  $("#missing-strategy").value = rep.strategy;

  // Render Data Health Check Summary + Column-Scoped Missing-Row Deletion Picker + Custom Row Deletion
  state.customDropDraft = new Set(data.custom_drop_rows || []);
  state.droppedColsDraft = new Set(rep.strategy === "drop_rows" ? (rep.target_missing_columns || data.missing_columns || []) : []);
  if (resetStats) {
    state.colExclusionSearch = "";
    state.colExclusionFilter = "all";
    const searchEl = $("#col-exclusion-search");
    if (searchEl) searchEl.value = "";
    $$("#col-exclusion-filters [data-col-filter]").forEach((b) => {
      const isAll = b.dataset.colFilter === "all";
      b.classList.toggle("btn-steel", isAll);
      b.classList.toggle("active-col-filter", isAll);
      b.classList.toggle("btn-secondary", !isAll);
    });
  }
  if (!state.customDropFilter) state.customDropFilter = "missing";
  renderHealthLiveStrip(data);
  renderDataHealthPanel(data.health_check);
  renderColumnExclusionGrid();
  renderDerivedGroupsUI(data);
  updateNavHealthBadge(data, totalMissing);
  const customPanel = $("#custom-drop-rows-panel");
  if (rep.strategy === "drop_custom_rows") {
    customPanel?.classList.remove("hidden");
    renderCustomDropRowsList();
  } else {
    customPanel?.classList.add("hidden");
  }

  const bannerClass = rep.warnings && rep.warnings.length ? "banner-warn" : "banner-info";
  let bannerHtml = `<strong>清理與遺漏值處置稽核紀錄：</strong>${esc(rep.strategy_label)}。`;
  if (rep.cols_removed > 0) {
    bannerHtml += ` 已自訂剔除 <strong>${rep.cols_removed}</strong> 個欄目（${(rep.dropped_columns || []).map((c) => esc(c)).join("、")}；原始 ${rep.cols_before} 欄 → 保留 ${rep.cols_after} 欄）。`;
  }
  if (rep.rows_removed > 0) {
    const droppedNums = (rep.dropped_row_numbers || []).slice(0, 15).join(", ");
    const droppedSuffix = (rep.dropped_row_numbers || []).length > 15 ? "…" : "";
    const targetColsTxt = (rep.target_missing_columns || []).length
      ? `依指定欄目（${rep.target_missing_columns.map((c) => esc(c)).join("、")}）`
      : "";
    bannerHtml += ` ${targetColsTxt}已排除 <strong>${rep.rows_removed}</strong> 列（原始 ${rep.rows_before} 列 → 納入 ${rep.rows_after} 列，所有欄目完整保留${droppedNums ? `；排除列號：#${droppedNums}${droppedSuffix}` : ""}）。`;
  }
  if (rep.total_imputed_cells > 0) {
    const details = Object.entries(rep.imputed_cells_by_column)
      .map(([col, cnt]) => `${esc(col)}: ${cnt} 格`)
      .join("、");
    bannerHtml += ` 已插補 <strong>${rep.total_imputed_cells}</strong> 格（${details}）。`;
  }
  if (rep.warnings && rep.warnings.length) {
    bannerHtml += `<div style="margin-top:0.35rem;">${rep.warnings.map((w) => `⚠ ${esc(w)}`).join("<br/>")}</div>`;
  }
  $("#missing-report-banner").innerHTML = `<div class="banner ${bannerClass}">${bannerHtml}</div>`;

  const tbody = $("#columns-tbody");
  tbody.innerHTML = data.columns
    .map((c) => {
      const options = Object.entries(ROLE_LABELS)
        .map(([val, lbl]) => `<option value="${val}" ${c.role === val ? "selected" : ""}>${lbl}</option>`)
        .join("");
      const missBadge = c.missing_count > 0
        ? `<span class="badge badge-amber">${c.missing_count} (${c.missing_pct}%)</span>`
        : `<span class="badge badge-green">0 (0%)</span>`;
      const samples = c.sample_values.map((v) => esc(v)).join(", ");
      return `
        <tr>
          <td><strong>${esc(c.name)}</strong></td>
          <td><span class="badge badge-slate">${esc(roleLabelZh(c.auto_role))}</span></td>
          <td>
            <select class="role-override-select" data-col="${esc(c.name)}" style="min-width:165px;">
              ${options}
            </select>
          </td>
          <td class="num">${c.non_null_count}</td>
          <td class="num">${missBadge}</td>
          <td class="num">${c.n_unique}</td>
          <td title="${samples}" style="color:var(--ink-light); max-width:240px; overflow:hidden; text-overflow:ellipsis;">${samples}</td>
        </tr>
      `;
    })
    .join("");

  $$(".role-override-select").forEach((sel) => {
    sel.addEventListener("change", () => {
      configureDataset({ role_overrides: { [sel.dataset.col]: sel.value } });
    });
  });

  const colNames = data.columns.map((c) => c.name);
  const thead = `<thead><tr><th class="row-num-cell">#</th>${colNames.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>`;
  const rowsHtml = data.preview
    .map((row, rIdx) => {
      const tds = colNames
        .map((col) => {
          const v = row[col];
          if (v === null || v === undefined || v === "") return `<td class="na-cell">NA</td>`;
          const s = String(v);
          return `<td title="${esc(s)}">${esc(s)}</td>`;
        })
        .join("");
      return `<tr><td class="row-num-cell">${rIdx + 1}</td>${tds}</tr>`;
    })
    .join("");
  $("#preview-table").innerHTML = `${thead}<tbody>${rowsHtml}</tbody>`;

  $$(".table-accordion").forEach((det) => {
    if (!det.dataset.scrollBound) {
      det.dataset.scrollBound = "1";
      det.addEventListener("toggle", () => setTimeout(refreshAllSyncedScrollbars, 40));
    }
  });
  setTimeout(refreshAllSyncedScrollbars, 50);
  renderDataConveyorBelt();
  renderStatsDynamicFields();
  populatePlotColumnSelectors();
}

/* =========================================================================
 * Stage 02: Statistical Inference (11 Methods)
 * ========================================================================= */

function colsByRole(roles) {
  if (!state.dataset) return [];
  const filtered = state.dataset.columns.filter((c) => roles.includes(c.role));
  return filtered.length ? filtered : state.dataset.columns;
}

function buildSelectOptions(cols, selectedVal = null, includeEmptyLabel = null) {
  let html = includeEmptyLabel ? `<option value="">${esc(includeEmptyLabel)}</option>` : "";
  cols.forEach((c, idx) => {
    const isSel = selectedVal ? c.name === selectedVal : (!includeEmptyLabel && idx === 0);
    html += `<option value="${esc(c.name)}" ${isSel ? "selected" : ""}>${esc(c.name)}（${esc(roleLabelZh(c.role))}）</option>`;
  });
  return html;
}

function renderDataHealthPanel(hc) {
  const el = $("#data-health-summary");
  if (!el || !hc) return;
  const gradeBadge =
    hc.quality_grade === "優良"
      ? `<span class="badge badge-green">資料品質：優良</span>`
      : hc.quality_grade === "注意"
      ? `<span class="badge badge-amber">資料品質：注意</span>`
      : `<span class="badge badge-red">資料品質：需清理</span>`;

  const outlierCount = (hc.outlier_summary || []).reduce((acc, o) => acc + o.outlier_count, 0);
  const missBars = (hc.column_missing_bars || [])
    .filter((b) => b.missing_count > 0)
    .slice(0, 8)
    .map(
      (b) => `
      <div class="health-bar-item">
        <div style="display:flex; justify-content:space-between; gap:0.5rem;">
          <strong>${esc(b.column)}</strong>
          <span>${b.missing_count} 格 (${b.missing_pct}%)</span>
        </div>
        <div class="health-bar-track"><div class="health-bar-fill" style="width:${Math.min(100, Math.max(4, b.missing_pct))}%;"></div></div>
      </div>`
    )
    .join("");

  el.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem;">
      <strong style="font-size:0.88rem; color:var(--steel-dark);">資料健檢報告（原始樣本 ${hc.total_rows} 列 × ${hc.total_cols} 變項）</strong>
      ${gradeBadge}
    </div>
    <div class="health-kpi-grid">
      <div class="health-kpi"><div class="health-kpi-label">資料完整度</div><div class="health-kpi-val">${hc.completeness_pct}%</div></div>
      <div class="health-kpi"><div class="health-kpi-label">完整樣本列 / 含遺漏列</div><div class="health-kpi-val">${hc.complete_rows} / <span style="color:${hc.incomplete_rows > 0 ? "#c9372c" : "#1fa866"};">${hc.incomplete_rows}</span></div></div>
      <div class="health-kpi"><div class="health-kpi-label">完全重複列</div><div class="health-kpi-val">${hc.duplicate_rows}</div></div>
      <div class="health-kpi"><div class="health-kpi-label">IQR 潛在離群點</div><div class="health-kpi-val">${outlierCount}</div></div>
    </div>
    ${missBars ? `<div class="health-bars-wrap">${missBars}</div>` : ""}
    <ul class="health-rec-list">
      ${(hc.recommendations || []).map((r) => `<li>${esc(r)}</li>`).join("")}
    </ul>
  `;
}

function estimateRowsDroppedByCols(selectedColSet) {
  const diags = state.dataset?.health_check?.row_diagnostics || [];
  if (!selectedColSet || selectedColSet.size === 0) return 0;
  let count = 0;
  for (const r of diags) {
    if ((r.missing_cols || []).some((c) => selectedColSet.has(c))) count += 1;
  }
  return count;
}

function updateNavHealthBadge(data, totalMissing) {
  const badge = $("#nav-health-badge");
  if (!badge) return;
  if (!data) {
    badge.classList.add("hidden");
    return;
  }
  const rowsRemoved = data.missing_report?.rows_removed || 0;
  badge.classList.remove("hidden", "is-clean");
  if (totalMissing > 0) {
    badge.textContent = `缺 ${totalMissing}`;
  } else if (rowsRemoved > 0) {
    badge.textContent = `刪 ${rowsRemoved} 列`;
    badge.classList.add("is-clean");
  } else {
    badge.textContent = "OK";
    badge.classList.add("is-clean");
  }
  requestAnimationFrame(updateNavSlidingIndicator);
}

function renderHealthLiveStrip(data) {
  const strip = $("#health-live-strip");
  if (!strip || !data) return;
  const rowsRemoved = data.missing_report?.rows_removed || 0;
  const remainingMissing = (data.columns || []).reduce((acc, c) => acc + c.missing_count, 0);
  strip.innerHTML = `
    <div class="metric-box">
      <div class="metric-label">目前納入分析樣本列數</div>
      <div class="metric-value">${data.n_rows} <span style="font-size:0.82rem; font-weight:600; color:var(--ink-light);">/ ${data.raw_n_rows} 列</span></div>
    </div>
    <div class="metric-box">
      <div class="metric-label">分析總欄目數（全數保留）</div>
      <div class="metric-value">${data.n_cols} 欄</div>
    </div>
    <div class="metric-box">
      <div class="metric-label">已排除含缺失樣本列</div>
      <div class="metric-value" style="color:${rowsRemoved > 0 ? "var(--danger-red)" : "var(--ink)"};">${rowsRemoved}</div>
    </div>
    <div class="metric-box">
      <div class="metric-label">剩餘遺漏值格數</div>
      <div class="metric-value" style="color:${remainingMissing > 0 ? "#b86b00" : "var(--mi-green)"};">${remainingMissing}</div>
    </div>
  `;
}

function updateColExclusionDirtyBanner() {
  const bar = $("#col-exclusion-dirty-bar");
  const txt = $("#col-exclusion-dirty-text");
  const countEl = $("#dropped-cols-count");
  if (!state.dataset) return;
  const draft = state.droppedColsDraft || new Set();
  const rep = state.dataset.missing_report || {};
  const applied = new Set(rep.strategy === "drop_rows" ? (rep.target_missing_columns || state.dataset.missing_columns || []) : []);
  if (countEl) countEl.textContent = String(draft.size);

  const estRows = estimateRowsDroppedByCols(draft);
  const isDirty = draft.size !== applied.size || Array.from(draft).some((c) => !applied.has(c));
  if (bar && txt) {
    if (isDirty) {
      bar.classList.remove("hidden");
      txt.textContent =
        draft.size > 0
          ? `尚有未套用變更：已勾選 ${draft.size} 個欄目（預計將這 ${draft.size} 欄含缺失值的 ${estRows} 列整列刪除，所有欄目皆保留），請點右側「立即套用刪列」生效。`
          : `尚有未套用變更：已取消全部勾選（將還原保留全部原始資料列），請點右側「立即套用刪列」生效。`;
    } else {
      bar.classList.add("hidden");
    }
  }
}

function renderColumnExclusionGrid() {
  const grid = $("#column-exclusion-grid");
  if (!grid || !state.dataset) return;
  const rawCols = state.dataset.all_raw_columns || state.dataset.columns || [];
  const draft = state.droppedColsDraft || new Set();
  const search = (state.colExclusionSearch || "").trim().toLowerCase();
  const filter = state.colExclusionFilter || "all";

  updateColExclusionDirtyBanner();

  const visibleCols = rawCols.filter((c) => {
    const isDrop = draft.has(c.name);
    if (search && !c.name.toLowerCase().includes(search)) return false;
    if (filter === "kept" && isDrop) return false;
    if (filter === "dropped" && !isDrop) return false;
    if (filter === "missing" && c.missing_count <= 0) return false;
    return true;
  });

  if (!visibleCols.length) {
    grid.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:1.2rem; color:var(--ink-light); font-size:0.85rem;">查無符合目前篩選條件的欄目，請清除搜尋關鍵字或切換回「全部欄目」。</div>`;
    return;
  }

  grid.innerHTML = visibleCols
    .map((c) => {
      const isDrop = draft.has(c.name);
      const missBadge =
        c.missing_count > 0
          ? `<span class="badge ${c.missing_pct >= 10 ? "badge-red" : "badge-amber"}">遺漏 ${c.missing_count} 列 (${c.missing_pct}%)</span>`
          : `<span class="badge badge-green">無遺漏</span>`;
      const stateBadge = isDrop
        ? `<span class="badge badge-red js-col-state-badge">刪除此欄缺失列</span>`
        : `<span class="badge badge-blue js-col-state-badge">保留缺失列</span>`;
      const samples = (c.sample_values || []).slice(0, 4).map((v) => esc(v)).join(" · ");
      return `
        <label class="col-exclusion-card ${isDrop ? "is-dropped" : ""}">
          <div class="col-ex-top">
            <span class="col-ex-check-wrap">
              <input type="checkbox" class="js-col-drop-check" data-col-name="${esc(c.name)}" ${isDrop ? "checked" : ""} />
              <span class="col-ex-name" title="${esc(c.name)}">${esc(c.name)}</span>
            </span>
            ${stateBadge}
          </div>
          <div class="col-ex-meta">
            <span class="badge badge-slate">${esc(roleLabelZh(c.role))}</span>
            ${missBadge}
            <span>水準數：${c.n_unique}</span>
          </div>
          <div class="col-ex-samples" title="${samples}">範例：${samples || "—"}</div>
        </label>
      `;
    })
    .join("");

  $$(".js-col-drop-check").forEach((cb) => {
    cb.addEventListener("change", () => {
      const col = cb.dataset.colName;
      if (cb.checked) draft.add(col);
      else draft.delete(col);

      if (filter === "kept" || filter === "dropped") {
        renderColumnExclusionGrid();
        return;
      }
      const card = cb.closest(".col-exclusion-card");
      card?.classList.toggle("is-dropped", cb.checked);
      const badge = card?.querySelector(".js-col-state-badge");
      if (badge) {
        badge.className = `badge ${cb.checked ? "badge-red" : "badge-blue"} js-col-state-badge`;
        badge.textContent = cb.checked ? "刪除此欄缺失列" : "保留缺失列";
      }
      updateColExclusionDirtyBanner();
    });
  });
}

function renderCustomDropRowsList() {
  const listEl = $("#custom-drop-rows-list");
  const countEl = $("#custom-drop-count");
  if (!listEl || !state.dataset) return;
  const diags = state.dataset.health_check?.row_diagnostics || [];
  const draft = state.customDropDraft || new Set();
  if (countEl) countEl.textContent = String(draft.size);

  const filterMode = state.customDropFilter || "missing";
  let rows = filterMode === "missing" ? diags.filter((r) => r.missing_count > 0 || draft.has(r.row_index)) : diags;
  if (!rows.length && filterMode === "missing") {
    listEl.innerHTML = `<div style="padding:0.9rem; font-size:0.82rem; color:var(--ink-light); text-align:center;">目前無含遺漏值之資料列；若欲刪除特定觀測列，請切換「顯示全部列」或於上方輸入列號。</div>`;
    return;
  }

  listEl.innerHTML = rows
    .map((r) => {
      const checked = draft.has(r.row_index);
      const missBadge =
        r.missing_count > 0
          ? `<span class="badge badge-red">缺 ${r.missing_count} 欄：${esc(r.missing_cols.slice(0, 3).join(", "))}${r.missing_cols.length > 3 ? "…" : ""}</span>`
          : `<span class="badge badge-green">無遺漏</span>`;
      return `
        <label class="custom-drop-row-item ${checked ? "is-selected" : ""}">
          <input type="checkbox" class="js-custom-drop-check" data-row-idx="${r.row_index}" ${checked ? "checked" : ""} />
          <span class="custom-drop-row-num">#${r.row_number}</span>
          ${missBadge}
          <span class="custom-drop-row-summary" title="${esc(r.summary)}">${esc(r.summary)}</span>
        </label>
      `;
    })
    .join("");

  $$(".js-custom-drop-check").forEach((cb) => {
    cb.addEventListener("change", () => {
      const idx = Number(cb.dataset.rowIdx);
      if (cb.checked) draft.add(idx);
      else draft.delete(idx);
      cb.closest(".custom-drop-row-item")?.classList.toggle("is-selected", cb.checked);
      if (countEl) countEl.textContent = String(draft.size);
    });
  });
}

function renderStatsDynamicFields() {
  if (!state.dataset) return;
  const t = $("#test-type").value;
  const contCols = colsByRole(["continuous"]);
  const catCols = colsByRole(["categorical", "binary"]);
  const allCols = state.dataset.columns.filter((c) => c.role !== "id");
  const wrap = $("#test-dynamic-fields");

  if (t === "descriptive" || t === "table1" || t === "normality_test") {
    const targetList = t === "normality_test" ? contCols : allCols;
    const checks = targetList
      .map((c) => {
        const checked = t === "table1" ? "checked" : c.role === "continuous" ? "checked" : "";
        return `<label class="checkbox-row"><input type="checkbox" class="desc-col-check" value="${esc(c.name)}" ${checked} /> ${esc(c.name)} <span class="badge badge-slate">${esc(roleLabelZh(c.role))}</span></label>`;
      })
      .join("");
    const defGroup = t === "table1" ? (catCols[0]?.name || null) : null;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label">${t === "normality_test" ? "檢核常態性之連續變項（可複選）" : t === "table1" ? "納入基本特性表（Table 1）之變項（可複選）" : "納入統計之研究變項（可複選）"}</label>
        <div class="multi-check-box">${checks}</div>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-group-col">${t === "table1" ? "分組比較變項（建議選取研究組別以自動計算 p 值）" : "分層／分組變項（選填）"}</label>
        <select id="stat-group-col">${buildSelectOptions(catCols, defGroup, "不分組（全體樣本）")}</select>
      </div>
    `;
  } else if (t === "ancova") {
    const defVal = contCols[contCols.length - 1]?.name || contCols[0]?.name;
    const defCov = contCols.find((c) => c.name !== defVal)?.name || contCols[0]?.name;
    const defGrp = catCols[0]?.name;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-value-col">連續依變項（Outcome Y，如後測值）</label>
        <select id="stat-value-col">${buildSelectOptions(contCols, defVal)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-group-col">分組自變項（Group Factor）</label>
        <select id="stat-group-col">${buildSelectOptions(catCols, defGrp)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-covariate-col">連續共變數（Covariate X，如基線值／年齡）</label>
        <select id="stat-covariate-col">${buildSelectOptions(contCols, defCov)}</select>
      </div>
    `;
  } else if (t === "rm_anova") {
    const checks = contCols
      .map((c, idx) => {
        const nameLow = c.name.toLowerCase();
        const looksRepeated =
          nameLow.includes("base") ||
          nameLow.includes("post") ||
          nameLow.includes("week") ||
          nameLow.includes("day") ||
          nameLow.includes("month") ||
          nameLow.includes("t1") ||
          nameLow.includes("t2") ||
          nameLow.includes("t3");
        const checked = looksRepeated || idx < Math.min(3, contCols.length) ? "checked" : "";
        return `<label class="checkbox-row"><input type="checkbox" class="rm-col-check" value="${esc(c.name)}" ${checked} /> ${esc(c.name)}</label>`;
      })
      .join("");
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label">選取 2 個以上重複量測變項（依時間順序勾選，Wide 格式）</label>
        <div class="multi-check-box">${checks}</div>
        <div style="font-size:0.75rem; color:var(--ink-light); margin-top:4px;">
          系統將自動執行 Mauchly 球形檢定、Greenhouse-Geisser / Huynh-Feldt 校正與 Bonferroni 成對事後比較。
        </div>
      </div>
    `;
  } else if (t === "ttest_ind" || t === "mann_whitney") {
    const binCols = state.dataset.columns.filter((c) => c.role === "binary");
    const defaultGroup = binCols[0]?.name || catCols[0]?.name || null;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-value-col">連續依變項（Outcome Y）</label>
        <select id="stat-value-col">${buildSelectOptions(contCols)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-group-col">分組自變項（Group X）</label>
        <select id="stat-group-col">${buildSelectOptions(catCols, defaultGroup)}</select>
      </div>
      <div id="ttest-subgroups-wrap" class="form-row hidden">
        <div class="form-group">
          <label class="field-label" for="stat-group1">比較組別 A</label>
          <select id="stat-group1"></select>
        </div>
        <div class="form-group">
          <label class="field-label" for="stat-group2">比較組別 B</label>
          <select id="stat-group2"></select>
        </div>
      </div>
    `;
    const updateSubgroups = () => {
      const gColName = $("#stat-group-col").value;
      const colInfo = state.dataset.columns.find((c) => c.name === gColName);
      const subWrap = $("#ttest-subgroups-wrap");
      if (colInfo && colInfo.n_unique > 2) {
        const levels = colInfo.sample_values;
        subWrap.classList.remove("hidden");
        $("#stat-group1").innerHTML = levels.map((v, i) => `<option value="${esc(v)}" ${i === 0 ? "selected" : ""}>${esc(v)}</option>`).join("");
        $("#stat-group2").innerHTML = levels.map((v, i) => `<option value="${esc(v)}" ${i === 1 ? "selected" : ""}>${esc(v)}</option>`).join("");
      } else {
        subWrap.classList.add("hidden");
      }
    };
    $("#stat-group-col").addEventListener("change", updateSubgroups);
    updateSubgroups();
  } else if (t === "ttest_paired" || t === "wilcoxon") {
    const default1 = contCols.find((c) => c.name.toLowerCase().includes("base"))?.name || contCols[0]?.name;
    const default2 = contCols.find((c) => c.name.toLowerCase().includes("post"))?.name || contCols[1]?.name || contCols[0]?.name;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-var1-col">基線／前測變項（Var 1）</label>
        <select id="stat-var1-col">${buildSelectOptions(contCols, default1)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-var2-col">追蹤／後測變項（Var 2）</label>
        <select id="stat-var2-col">${buildSelectOptions(contCols, default2)}</select>
      </div>
    `;
  } else if (t === "oneway_anova" || t === "kruskal_wallis") {
    const multiCat = state.dataset.columns.filter((c) => c.role === "categorical" && c.n_unique >= 3);
    const defaultGroup = multiCat[0]?.name || catCols[0]?.name;
    const defaultVal = contCols.find((c) => c.name.toLowerCase().includes("il6") || c.name.toLowerCase().includes("biomarker"))?.name || contCols[0]?.name;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-value-col">連續依變項（Outcome Y）</label>
        <select id="stat-value-col">${buildSelectOptions(contCols, defaultVal)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-group-col">分組因子（Factor X）</label>
        <select id="stat-group-col">${buildSelectOptions(catCols, defaultGroup)}</select>
      </div>
      ${
        t === "oneway_anova"
          ? `<div class="form-group">
              <label class="field-label" for="stat-posthoc">事後多重比較校正方法（連動圖表顯著括號）</label>
              <select id="stat-posthoc">
                <option value="tukey" selected>Tukey HSD（等變異標準校正）</option>
                <option value="games_howell">Games-Howell（不等變異適用）</option>
                <option value="dunn">Dunn's Test + Holm（無母數事後比較）</option>
              </select>
            </div>`
          : ""
      }
    `;
  } else if (t === "twoway_anova") {
    const defVal = contCols.find((c) => c.name.toLowerCase().includes("il6") || c.name.toLowerCase().includes("biomarker"))?.name || contCols[0]?.name;
    const defA = catCols[0]?.name;
    const defB = catCols[1]?.name || catCols[0]?.name;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-value-col">連續依變項（Outcome Y）</label>
        <select id="stat-value-col">${buildSelectOptions(contCols, defVal)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-factor-a">因子 A（主分組變項）</label>
        <select id="stat-factor-a">${buildSelectOptions(catCols, defA)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-factor-b">因子 B（次分層變項，檢驗交互作用）</label>
        <select id="stat-factor-b">${buildSelectOptions(catCols, defB)}</select>
      </div>
    `;
  } else if (t === "chi_square") {
    const defaultRow = catCols[0]?.name;
    const defaultCol = catCols[1]?.name || catCols[0]?.name;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-row-col">列變項（暴露／分組因子）</label>
        <select id="stat-row-col">${buildSelectOptions(catCols, defaultRow)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-col-col">欄變項（臨床結局／事件）</label>
        <select id="stat-col-col">${buildSelectOptions(catCols, defaultCol)}</select>
      </div>
    `;
  } else if (t === "correlation" || t === "linear_regression") {
    const defX = contCols[contCols.length - 2]?.name || contCols[0]?.name;
    const defY = contCols[contCols.length - 1]?.name || contCols[1]?.name || contCols[0]?.name;
    wrap.innerHTML = `
      <div class="form-group">
        <label class="field-label" for="stat-x-col">${t === "linear_regression" ? "預測變項（Predictor X）" : "X 連續變項"}</label>
        <select id="stat-x-col">${buildSelectOptions(contCols, defX)}</select>
      </div>
      <div class="form-group">
        <label class="field-label" for="stat-y-col">${t === "linear_regression" ? "依變項（Outcome Y）" : "Y 連續變項"}</label>
        <select id="stat-y-col">${buildSelectOptions(contCols, defY)}</select>
      </div>
    `;
  } else if (t === "kaplan_meier" || t === "cox_ph" || t === "univariate_cox") {
    const timeGuess =
      contCols.find((c) => /time|month|day|year|surv|follow|duration|os|pfs/i.test(c.name))?.name ||
      contCols[0]?.name;
    const binCols = state.dataset.columns.filter((c) => c.role === "binary" || c.n_unique === 2);
    const eventPool = binCols.length ? binCols : allCols;
    const eventGuess =
      eventPool.find((c) => /event|status|death|dead|censor|relapse|outcome|fail/i.test(c.name))?.name ||
      eventPool[0]?.name;
    const derivedGroupNames = new Set((state.dataset.derived_groups || []).map((g) => g.target_col));
    const orderedCatCols = [
      ...catCols.filter((c) => derivedGroupNames.has(c.name)),
      ...catCols.filter((c) => !derivedGroupNames.has(c.name)),
    ];
    const grpGuess =
      orderedCatCols.find((c) => derivedGroupNames.has(c.name) && c.name !== eventGuess)?.name ||
      orderedCatCols.find((c) => c.name !== eventGuess)?.name ||
      null;

    if (t === "kaplan_meier") {
      wrap.innerHTML = `
        <div class="form-group">
          <label class="field-label" for="stat-time-col">存活時間變項（Time，數值 ≥ 0）</label>
          <select id="stat-time-col">${buildSelectOptions(contCols, timeGuess)}</select>
        </div>
        <div class="form-group">
          <label class="field-label" for="stat-event-col">事件狀態變項（Event：1 = 發生事件，0 = 設限）</label>
          <select id="stat-event-col">${buildSelectOptions(eventPool, eventGuess)}</select>
        </div>
        <div class="form-group">
          <label class="field-label" for="stat-group-col">分組比較變項（選擇分組即可計算 Log-Rank p 值）</label>
          <select id="stat-group-col">${buildSelectOptions(orderedCatCols, grpGuess, "不分組（僅整體 KM 曲線，無 Log-Rank p）")}</select>
        </div>
      `;
    } else {
      const covCandidates = allCols.filter((c) => c.name !== timeGuess && c.name !== eventGuess);
      const covChecks = (covCandidates.length ? covCandidates : allCols)
        .map((c, idx) => `<label class="checkbox-row"><input type="checkbox" class="cox-cov-check" value="${esc(c.name)}" ${idx < 2 ? "checked" : ""} /> ${esc(c.name)} <span class="badge badge-slate">${esc(roleLabelZh(c.role))}</span></label>`)
        .join("");
      wrap.innerHTML = `
        <div class="form-group">
          <label class="field-label" for="stat-time-col">存活時間變項（Time，數值 ≥ 0）</label>
          <select id="stat-time-col">${buildSelectOptions(contCols, timeGuess)}</select>
        </div>
        <div class="form-group">
          <label class="field-label" for="stat-event-col">事件狀態變項（Event：1 = 發生事件，0 = 設限）</label>
          <select id="stat-event-col">${buildSelectOptions(eventPool, eventGuess)}</select>
        </div>
        <div class="form-group">
          <label class="field-label">納入 Cox 模型之共變數／預測變項（可複選，類別變項自動設參照組）</label>
          <div class="multi-check-box">${covChecks}</div>
        </div>
      `;
    }
  }
}

async function runStatisticalTest() {
  if (!state.dataset) return;
  const testType = $("#test-type").value;
  const alpha = parseFloat($("#stats-alpha").value || "0.05");
  const payload = { dataset_id: state.dataset.dataset_id, test_type: testType, alpha };

  if (testType === "descriptive" || testType === "table1" || testType === "normality_test") {
    payload.columns = $$(".desc-col-check:checked").map((el) => el.value);
    payload.group_col = $("#stat-group-col").value || null;
  } else if (testType === "ancova") {
    payload.value_col = $("#stat-value-col").value;
    payload.group_col = $("#stat-group-col").value;
    payload.covariate_col = $("#stat-covariate-col").value;
  } else if (testType === "rm_anova") {
    payload.columns = $$(".rm-col-check:checked").map((el) => el.value);
  } else if (testType === "ttest_ind" || testType === "mann_whitney") {
    payload.value_col = $("#stat-value-col").value;
    payload.group_col = $("#stat-group-col").value;
    if (!$("#ttest-subgroups-wrap").classList.contains("hidden")) {
      payload.group1 = $("#stat-group1").value;
      payload.group2 = $("#stat-group2").value;
    }
  } else if (testType === "ttest_paired" || testType === "wilcoxon") {
    payload.var1_col = $("#stat-var1-col").value;
    payload.var2_col = $("#stat-var2-col").value;
  } else if (testType === "oneway_anova" || testType === "kruskal_wallis") {
    payload.value_col = $("#stat-value-col").value;
    payload.group_col = $("#stat-group-col").value;
    if ($("#stat-posthoc")) payload.posthoc_method = $("#stat-posthoc").value;
  } else if (testType === "twoway_anova") {
    payload.value_col = $("#stat-value-col").value;
    payload.factor_a_col = $("#stat-factor-a").value;
    payload.factor_b_col = $("#stat-factor-b").value;
  } else if (testType === "chi_square") {
    payload.row_col = $("#stat-row-col").value;
    payload.col_col = $("#stat-col-col").value;
  } else if (testType === "correlation" || testType === "linear_regression") {
    payload.x_col = $("#stat-x-col").value;
    payload.y_col = $("#stat-y-col").value;
  } else if (testType === "kaplan_meier") {
    payload.time_col = $("#stat-time-col").value;
    payload.event_col = $("#stat-event-col").value;
    payload.group_col = $("#stat-group-col").value || null;
  } else if (testType === "cox_ph" || testType === "univariate_cox") {
    payload.time_col = $("#stat-time-col").value;
    payload.event_col = $("#stat-event-col").value;
    payload.columns = $$(".cox-cov-check:checked").map((el) => el.value);
  }

  const btn = $("#btn-run-stats");
  btn.disabled = true;
  btn.textContent = "執行運算中...";
  try {
    const res = await apiJson("/api/stats/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    state.lastStatsResult = res;
    recordStatsHistory(payload);
    renderStatsResult(res);
    loadServerHistory();
    const hasSig = (res.significance_annotations || []).some((a) => a.p_value !== null && a.p_value < 0.05);
    setEnergyLevel(Math.max(currentEnergyPct, hasSig ? 88 : 76), { surge: true });
    showToast(hasSig ? "⚡ 檢定達顯著水準！報表已產出並為能量罐充能" : "統計檢定報表已產出並寫入歷史紀錄");
  } catch (err) {
    showToast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "執行統計檢定";
  }
}

function renderGroupStatsTable(rows) {
  return `
    <div class="table-wrap" style="margin-bottom:1rem;">
      <table>
        <thead>
          <tr>
            <th>組別 / 變項</th>
            <th class="num">n</th>
            <th class="num">Mean ± SD</th>
            <th class="num">SE</th>
            <th class="num">95% CI of Mean</th>
            <th class="num">Median (Q1–Q3)</th>
            <th class="num">Shapiro-Wilk p</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((r) => {
              const sw = r.shapiro || {};
              const swBadge =
                sw.p_value === null || sw.p_value === undefined
                  ? `<span class="badge badge-slate">N/A</span>`
                  : sw.normal_at_05
                  ? `<span class="badge badge-green">${fmtNum(sw.p_value, 4)}</span>`
                  : `<span class="badge badge-amber">${fmtNum(sw.p_value, 4)} *</span>`;
              return `
                <tr>
                  <td><strong>${esc(r.group || r.variable)}</strong></td>
                  <td class="num">${r.n}</td>
                  <td class="num">${fmtNum(r.mean, 3)} ± ${fmtNum(r.sd, 3)}</td>
                  <td class="num">${fmtNum(r.se, 3)}</td>
                  <td class="num">[${fmtNum(r.ci95_low, 3)}, ${fmtNum(r.ci95_high, 3)}]</td>
                  <td class="num">${fmtNum(r.median, 3)} (${fmtNum(r.q1, 2)}–${fmtNum(r.q3, 2)})</td>
                  <td class="num">${swBadge}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function _effectSizeLabelD(d) {
  const v = Math.abs(Number(d));
  if (!Number.isFinite(v)) return "";
  if (v < 0.2) return "極小效應";
  if (v < 0.5) return "小效應";
  if (v < 0.8) return "中效應";
  return "大效應";
}

function _effectSizeLabelEta(eta) {
  const v = Number(eta);
  if (!Number.isFinite(v)) return "";
  if (v < 0.01) return "極小效應";
  if (v < 0.06) return "小效應";
  if (v < 0.14) return "中效應";
  return "大效應";
}

function _effectSizeLabelR(r) {
  const v = Math.abs(Number(r));
  if (!Number.isFinite(v)) return "";
  if (v < 0.1) return "幾乎無相關";
  if (v < 0.3) return "低度相關";
  if (v < 0.5) return "中度相關";
  return "高度相關";
}

function buildPlainStatsExplanation(res) {
  const t = res.test_type;
  const alpha = Number(res.alpha ?? 0.05);
  const bullets = [];
  let sigFlag = null; // true | false | null (descriptive)
  let badgeText = "檢定結果解讀";

  const pWord = (p) => {
    if (p == null || Number.isNaN(Number(p))) return "無法計算";
    const v = Number(p);
    return v < 0.0001 ? "p < 0.0001" : `p = ${v.toFixed(4)}`;
  };

  if (t === "descriptive") {
    const nCont = (res.continuous || []).length;
    const nCat = (res.categorical || []).length;
    badgeText = "分布概況摘要";
    bullets.push(`本次共摘要 ${nCont} 組連續變項分布與 ${nCat} 組類別變項次數分配。`);
    const nonNorm = (res.continuous || []).filter((r) => r.shapiro && r.shapiro.p_value != null && r.shapiro.p_value < alpha);
    if (nonNorm.length) {
      bullets.push(`前設提醒：共有 ${nonNorm.length} 組連續變項的 Shapiro-Wilk 常態性檢定 p < ${alpha}，呈現偏態分布，報告與推論建議優先採用中位數（IQR）與無母數檢定。`);
    } else if (nCont > 0) {
      bullets.push(`常態性檢核：各連續變項分布與常態假設無明顯偏離，報告可採用 Mean ± SD 呈現。`);
    }
  } else if (t === "table1") {
    const rows = res.rows || [];
    const sigRows = rows.filter((r) => r.p_value != null && r.p_value < alpha);
    badgeText = sigRows.length ? `發現 ${sigRows.length} 項基線顯著差異` : "各組基線特性平衡";
    sigFlag = sigRows.length > 0;
    bullets.push(
      sigRows.length
        ? `在 ${rows.length} 個基線變項中，共有 ${sigRows.length} 項於組間達統計顯著差異（${sigRows.slice(0, 5).map((r) => r.label).join("、")}），後續推論建議納入共變數校正（如 ANCOVA 或多變項 Cox 回歸）。`
        : `所有 ${rows.length} 個基線特性變項在各組間皆未達統計顯著差異（p ≥ ${alpha}），顯示各組基線條件相當平衡。`
    );
  } else if (t === "normality_test") {
    const rows = res.rows || [];
    const nonNorm = rows.filter((r) => r.shapiro_p != null && r.shapiro_p < alpha);
    badgeText = nonNorm.length ? "部分變項偏離常態" : "符合常態分布假設";
    bullets.push(
      nonNorm.length
        ? `在 ${rows.length} 組檢核中，有 ${nonNorm.length} 組 Shapiro-Wilk p < ${alpha}（${nonNorm.slice(0, 4).map((r) => `${r.variable}(${r.group})`).join("、")}），建議改用 Mann-Whitney U、Wilcoxon 或 Kruskal-Wallis 無母數檢定。`
        : `全部 ${rows.length} 組變項皆符合常態分布假設（Shapiro-Wilk p ≥ ${alpha}），可安心採用 t 檢定或 ANOVA 等母數檢定。`
    );
  } else if (t === "ttest_ind" || t === "mann_whitney") {
    const a = res.assumptions || {};
    const primary =
      t === "mann_whitney"
        ? res.mann_whitney
        : a.recommended_variant === "welch"
          ? res.welch
          : res.student;
    const p = primary?.p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "組間達統計顯著差異" : "組間未達統計顯著差異";
    const g = res.groups || [];
    const eff = t === "mann_whitney" ? primary?.rank_biserial_r : primary?.cohens_d;
    const effTxt =
      eff != null
        ? t === "mann_whitney"
          ? `Rank-biserial r = ${fmtNum(eff, 3)}（${_effectSizeLabelR(eff)}）`
          : `Cohen's d = ${fmtNum(eff, 3)}（${_effectSizeLabelD(eff)}）`
        : "";
    if (g.length === 2) {
      const higher = Number(g[0].mean) >= Number(g[1].mean) ? g[0] : g[1];
      const lower = higher === g[0] ? g[1] : g[0];
      bullets.push(
        sigFlag
          ? `兩組比較達統計顯著差異（${pWord(p)}）：「${higher.group}」組平均（${fmtNum(higher.mean, 2)}）顯著高於「${lower.group}」組（${fmtNum(lower.mean, 2)}）${effTxt ? `，效應量 ${effTxt}` : ""}。`
          : `「${g[0].group}」（平均 ${fmtNum(g[0].mean, 2)}）與「${g[1].group}」（平均 ${fmtNum(g[1].mean, 2)}）之間未達統計顯著差異（${pWord(p)}），目前證據不足以宣稱兩組不同。`
      );
    }
    if (a.recommendation_reason) bullets.push(`前設建議：${a.recommendation_reason}`);
  } else if (t === "ttest_paired" || t === "wilcoxon") {
    const primary = t === "wilcoxon" ? res.wilcoxon : res.paired_t;
    const p = primary?.p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "前後測達顯著變化" : "前後測無顯著變化";
    const diff = primary?.mean_diff ?? res.mean_diff;
    const dir = diff != null ? (Number(diff) > 0 ? "上升" : Number(diff) < 0 ? "下降" : "持平") : "變化";
    bullets.push(
      sigFlag
        ? `配對前後測達統計顯著差異（${pWord(p)}），整體平均呈現顯著${dir}（平均差 ${fmtNum(diff, 3)}）。`
        : `配對前後測未達統計顯著差異（${pWord(p)}，平均差 ${fmtNum(diff, 3)}），尚無足夠證據顯示顯著改變。`
    );
  } else if (t === "oneway_anova" || t === "kruskal_wallis") {
    const a = res.assumptions || {};
    const primary =
      t === "kruskal_wallis"
        ? res.kruskal_wallis
        : a.recommended_variant === "welch_anova"
          ? res.welch_anova
          : res.classical_anova;
    const p = primary?.p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "多組間存在顯著差異" : "多組間無顯著差異";
    const eta = primary?.partial_eta_sq ?? primary?.eta_sq ?? primary?.epsilon_sq;
    const sigPairs = (res.posthoc || []).filter((r) => r.significant);
    bullets.push(
      sigFlag
        ? `多組整體檢定達統計顯著（${pWord(p)}${eta != null ? `，效應量 = ${fmtNum(eta, 3)}，${_effectSizeLabelEta(eta)}` : ""}），表示至少有兩組平均／分布不同。`
        : `多組整體檢定未達統計顯著（${pWord(p)}），各組間分布無明顯差異。`
    );
    if (sigPairs.length) {
      bullets.push(`事後多重比較顯示顯著差異配對共 ${sigPairs.length} 組：${sigPairs.slice(0, 4).map((x) => `${x.group1} vs ${x.group2}`).join("、")}。`);
    }
    if (a.recommendation_reason) bullets.push(`前設建議：${a.recommendation_reason}`);
  } else if (t === "twoway_anova") {
    const rows = (res.anova_table || []).filter((r) => r.p_value != null);
    const sigRows = rows.filter((r) => r.p_value < alpha);
    sigFlag = sigRows.length > 0;
    badgeText = sigFlag ? `${sigRows.length} 項效應達統計顯著` : "主效應與交互作用皆不顯著";
    bullets.push(
      sigFlag
        ? `雙因子變異數分析（Type III SS）發現顯著效應：${sigRows.map((r) => `${r.source}（${pWord(r.p_value)}）`).join("、")}。若交互作用顯著，解讀時應優先看簡單主效應。`
        : `兩因子主效應與交互作用皆未達統計顯著（p ≥ ${alpha}）。`
    );
  } else if (t === "ancova") {
    const rows = (res.ancova_table || []).filter((r) => r.p_value != null);
    const grpRow = rows.find((r) => r.source && !String(r.source).toLowerCase().includes("residual") && !String(r.source).toLowerCase().includes("intercept"));
    const p = grpRow?.p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "控制共變數後組間仍顯著" : "控制共變數後組間不顯著";
    bullets.push(
      sigFlag
        ? `在統計控制共變數影響後，組別效應依然達顯著水準（${pWord(p)}${grpRow?.partial_eta_sq != null ? `，partial η² = ${fmtNum(grpRow.partial_eta_sq, 3)}，${_effectSizeLabelEta(grpRow.partial_eta_sq)}` : ""}），請參考校正後邊際平均數（EMMs）比較各組。`
        : `在控制共變數後，組別間差異未達統計顯著（${pWord(p)}），代表原先差異可能部分受共變數解釋。`
    );
  } else if (t === "rm_anova") {
    const tbl = res.rm_table || [];
    const primary = tbl.find((r) => String(r.correction).toLowerCase().includes("greenhouse")) || tbl[0];
    const p = primary?.p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "重複量數時間點達顯著差異" : "各時間點無顯著變化";
    bullets.push(
      sigFlag
        ? `重複量數變異數分析達統計顯著（${primary?.correction || "GG"}：${pWord(p)}），顯示受試者在不同時間點／條件下的測量值有顯著變化。`
        : `重複量數變異數分析未達統計顯著（${pWord(p)}），不同時間點間未觀察到顯著變化。`
    );
  } else if (t === "chi_square") {
    const rec = res.recommended_test || res.pearson_chi2 || {};
    const p = rec.p_value ?? res.pearson_chi2?.p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "兩類別變項具顯著關聯" : "兩類別變項無顯著關聯";
    const cv = res.cramers_v;
    bullets.push(
      sigFlag
        ? `列聯表檢定達統計顯著（${pWord(p)}${cv != null ? `，Cramér's V = ${fmtNum(cv, 3)}` : ""}），顯示兩個類別變項的比例分布存在顯著關聯，並非獨立。`
        : `列聯表檢定未達統計顯著（${pWord(p)}），兩類別變項的比例分布無顯著關聯。`
    );
    if (res.expected_check?.any_lt_5) {
      bullets.push(`小樣本提醒：部分儲存格期望次數 < 5，已建議以 Fisher 精確檢定結果為準。`);
    }
  } else if (t === "correlation") {
    const primary = res.pearson || res.spearman || res.kendall || {};
    const p = primary.p_value;
    const rVal = primary.r ?? primary.rho ?? primary.tau;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? `達顯著${Number(rVal) >= 0 ? "正" : "負"}相關` : "相關性未達顯著";
    bullets.push(
      sigFlag
        ? `兩變項呈統計顯著${Number(rVal) >= 0 ? "正" : "負"}相關（r = ${fmtNum(rVal, 3)}，${_effectSizeLabelR(rVal)}，${pWord(p)}），代表一個變項增加時，另一個變項傾向同步${Number(rVal) >= 0 ? "增加" : "減少"}。`
        : `兩變項相關係數為 ${fmtNum(rVal, 3)}（${pWord(p)}），未達統計顯著水準，無明確線性／單調關聯。`
    );
  } else if (t === "linear_regression") {
    const p = res.slope_p ?? res.f_p_value;
    sigFlag = p != null && p < alpha;
    badgeText = sigFlag ? "迴歸預測模型達統計顯著" : "迴歸模型未達統計顯著";
    const r2Pct = res.r_squared != null ? (Number(res.r_squared) * 100).toFixed(1) : "—";
    bullets.push(
      sigFlag
        ? `簡單線性迴歸達統計顯著（${pWord(p)}），自變項每增加 1 單位，依變項平均變化 ${fmtNum(res.slope, 3)} 單位，模型可解釋依變項 ${r2Pct}% 的變異量（R² = ${fmtNum(res.r_squared, 3)}）。`
        : `線性迴歸斜率未達統計顯著（${pWord(p)}，R² = ${fmtNum(res.r_squared, 3)}），此自變項對依變項的線性預測力不足。`
    );
  } else if (t === "kaplan_meier") {
    const lr = res.results?.logrank ?? res.logrank;
    if (lr && lr.p_value != null) {
      sigFlag = lr.p_value < alpha;
      badgeText = sigFlag ? "組間存活曲線達顯著差異" : "組間存活曲線無顯著差異";
      bullets.push(
        sigFlag
          ? `Log-rank 檢定顯示各組存活曲線具統計顯著差異（χ² = ${fmtNum(lr.chi2, 3)}，${pWord(lr.p_value)}），代表不同組別的整體存活分布明顯不同。`
          : `Log-rank 檢定顯示各組存活曲線未達統計顯著差異（χ² = ${fmtNum(lr.chi2, 3)}，${pWord(lr.p_value)}），各組存活趨勢相近。`
      );
    } else {
      badgeText = "單組存活概況";
      const g0 = (res.results?.groups || res.groups || [])[0];
      if (g0) {
        bullets.push(`共追蹤 ${g0.n} 筆樣本，發生事件 ${g0.events} 筆、設限 ${g0.censored} 筆；中位存活時間為 ${g0.median_survival != null ? fmtNum(g0.median_survival, 2) : "尚未達到 (NR)"}。`);
      }
    }
  } else if (t === "univariate_cox") {
    const rows = res.results?.rows || [];
    const sigRows = rows.filter((c) => c.p_value != null && c.p_value < alpha);
    sigFlag = sigRows.length > 0;
    badgeText = sigFlag ? `篩選出 ${sigRows.length} 項顯著風險因子` : "各變項單變項皆未達顯著";
    bullets.push(
      sigFlag
        ? `單變項 Cox 迴歸共檢定 ${rows.length} 項預測指標，其中 ${sigRows.length} 項達統計顯著：${sigRows
            .slice(0, 5)
            .map((c) => `${c.covariate}（HR = ${fmtNum(c.hazard_ratio, 2)}，95% CI ${fmtNum(c.hr_ci_low, 2)}–${fmtNum(c.hr_ci_high, 2)}，${pWord(c.p_value)}）`)
            .join("；")}。可點擊下方「送至期刊繪圖室」微調森林圖！`
        : `單變項 Cox 迴歸共檢定 ${rows.length} 項指標，皆未達統計顯著（p ≥ ${alpha}）。`
    );
  } else if (t === "cox_ph") {
    const coefs = res.results?.coefficients || res.coefficients || [];
    const cIndex = res.results?.concordance_index ?? res.concordance_index;
    const sigCoefs = coefs.filter((c) => c.p_value != null && c.p_value < alpha);
    sigFlag = sigCoefs.length > 0;
    badgeText = sigFlag ? `${sigCoefs.length} 項共變數達顯著風險因子` : "各共變數皆未達顯著風險";
    bullets.push(
      sigFlag
        ? `Cox 比例風險模型（C-index = ${fmtNum(cIndex, 3)}）辨識出顯著風險因子：${sigCoefs
            .map((c) => `${c.covariate}（HR = ${fmtNum(c.hazard_ratio, 2)}，${Number(c.hazard_ratio) > 1 ? "風險增加" : "保護因子"}，${pWord(c.p_value)}）`)
            .join("；")}。`
        : `Cox 比例風險模型（C-index = ${fmtNum(cIndex, 3)}）中所有納入共變數皆未達統計顯著（p ≥ ${alpha}）。`
    );
  }

  if (!bullets.length && res.summary_text) {
    bullets.push(res.summary_text);
  }

  const badgeCls = sigFlag === true ? "badge-gold" : sigFlag === false ? "badge-slate" : "badge-teal";
  return {
    sigFlag,
    badgeText,
    badgeCls,
    bullets,
    plainText: bullets.join(" "),
  };
}

function renderStatsResult(res) {
  const area = $("#stats-results-area");
  const miss = res.missing_info || {};
  const dsMiss = res.dataset_missing_report || {};
  const plain = buildPlainStatsExplanation(res);

  let headerHtml = `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${esc(res.test_name)}</h3>
          <p class="card-sub">${esc(res.method_details)}</p>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" id="btn-copy-summary" class="btn btn-secondary btn-sm">複製期刊文字摘要</button>
          <button type="button" id="btn-send-to-plot" class="btn btn-accent btn-sm">送至期刊繪圖工作台 →</button>
        </div>
      </div>

      <div class="plain-explain-box ${plain.sigFlag === true ? "sig-yes" : ""}">
        <div class="plain-explain-head">
          <div class="plain-explain-title">
            <span>💡 簡單結果說明</span>
            <span class="badge ${plain.badgeCls}">${esc(plain.badgeText)}</span>
          </div>
          <span style="font-size:0.74rem; color:var(--ink-light);">顯著水準 α = ${esc(res.alpha ?? 0.05)}</span>
        </div>
        <ul class="plain-explain-list">
          ${plain.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
        </ul>
      </div>

      <div class="banner banner-info">
        <strong>樣本數與遺漏值稽核：</strong>
        資料集處置策略＝${esc(dsMiss.strategy_label || "預設")}；
        輸入觀測列 <strong>${miss.rows_input ?? "—"}</strong> 筆，
        實際納入推論 <strong>${miss.n_analyzed ?? miss.rows_input ?? "—"}</strong> 筆
        ${miss.rows_missing_removed ? `（因選取變項遺漏排除 <strong>${miss.rows_missing_removed}</strong> 筆）` : "（無遺漏列排除）"}。
      </div>

      <div class="summary-box">
        <div style="font-size:0.74rem; font-weight:700; color:var(--sage-deep); letter-spacing:0.06em; margin-bottom:0.2rem;">APA / 期刊結果敘述參考（RESULTS SUMMARY）</div>
        <div id="apa-summary-text">${esc(res.summary_text)}</div>
      </div>
  `;

  let bodyHtml = "";

  if (res.test_type === "descriptive") {
    if (res.continuous && res.continuous.length) {
      bodyHtml += `<h4>連續變項描述統計表</h4>
        <div class="table-wrap" style="margin-bottom:1rem;">
          <table>
            <thead>
              <tr>
                <th>變項</th><th>分層</th><th class="num">n</th><th class="num">遺漏</th>
                <th class="num">Mean ± SD</th><th class="num">95% CI</th>
                <th class="num">Median (IQR)</th><th class="num">Min–Max</th><th class="num">Shapiro p</th>
              </tr>
            </thead>
            <tbody>
              ${res.continuous
                .map((r) => {
                  const sw = r.shapiro || {};
                  const swTxt = sw.p_value != null ? fmtNum(sw.p_value, 4) : "N/A";
                  return `<tr>
                    <td><strong>${esc(r.variable)}</strong></td>
                    <td>${esc(r.group)}</td>
                    <td class="num">${r.n}</td>
                    <td class="num">${r.missing}</td>
                    <td class="num">${fmtNum(r.mean, 3)} ± ${fmtNum(r.sd, 3)}</td>
                    <td class="num">[${fmtNum(r.ci95_low, 2)}, ${fmtNum(r.ci95_high, 2)}]</td>
                    <td class="num">${fmtNum(r.median, 3)} (${fmtNum(r.iqr, 3)})</td>
                    <td class="num">${fmtNum(r.min, 2)}–${fmtNum(r.max, 2)}</td>
                    <td class="num">${swTxt}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    }
    if (res.categorical && res.categorical.length) {
      bodyHtml += `<h4>類別變項次數分配表</h4>`;
      res.categorical.forEach((tbl) => {
        bodyHtml += `
          <div style="margin-bottom:0.85rem;">
            <div style="font-weight:700; margin-bottom:0.35rem;">${esc(tbl.variable)}（${esc(tbl.group)}｜有效 n=${tbl.n_valid}，遺漏=${tbl.missing}）</div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>類別水準</th><th class="num">觀測次數 (n)</th><th class="num">有效百分比 (%)</th><th class="num">總體百分比 (%)</th></tr></thead>
                <tbody>
                  ${tbl.levels.map((lv) => `<tr><td>${esc(lv.level)}</td><td class="num">${lv.count}</td><td class="num">${lv.valid_pct}%</td><td class="num">${lv.total_pct}%</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>`;
      });
    }
  } else if (res.test_type === "ttest_ind" || res.test_type === "mann_whitney") {
    const a = res.assumptions;
    const s = res.results.student;
    const w = res.results.welch;
    const mwu = res.results.mann_whitney_u;
    const ef = res.results.effect_size;
    const bannerType = a.levene_mean.equal_var_at_05 && a.normality_ok ? "banner-success" : "banner-warn";

    bodyHtml += `
      <div class="banner ${bannerType}">
        <strong>前置假設檢定與選用建議：</strong>${esc(a.recommendation)}<br/>
        <span style="font-size:0.8rem;">Levene (SPSS mean): F = ${fmtNum(a.levene_mean.statistic, 3)}, p = ${fmtNum(a.levene_mean.p_value, 4)} ｜ Brown-Forsythe (median): F = ${fmtNum(a.levene_median.statistic, 3)}, p = ${fmtNum(a.levene_median.p_value, 4)}</span>
      </div>
      <h4>組別描述與常態性檢定</h4>
      ${renderGroupStatsTable(res.group_stats)}
      <h4>檢定統計量比較表（母數與無母數對照）</h4>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>檢定變體</th><th class="num">統計量</th><th class="num">df</th><th class="num">精確 p 值</th><th class="num">平均差值 (SE)</th><th class="num">95% CI of Diff</th><th class="num">顯著</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>${esc(mwu.variant)}</strong> ${res.test_type === "mann_whitney" ? '<span class="badge badge-blue">主檢定</span>' : ""}</td>
              <td class="num">U = ${fmtNum(mwu.u_statistic, 2)}</td>
              <td class="num">—</td>
              <td class="num"><strong>${esc(mwu.p_formatted)}</strong></td>
              <td class="num">${mwu.rank_biserial_r != null ? `r_rb = ${fmtNum(mwu.rank_biserial_r, 3)}` : "—"}</td>
              <td class="num">—</td>
              <td class="num sig-star">${esc(mwu.stars)}</td>
            </tr>
            <tr>
              <td><strong>${esc(s.variant)}</strong> ${res.test_type === "ttest_ind" && a.recommended_variant === "student" ? '<span class="badge badge-blue">推薦</span>' : ""}</td>
              <td class="num">t = ${fmtNum(s.t, 4)}</td>
              <td class="num">${fmtNum(s.df, 2)}</td>
              <td class="num"><strong>${esc(s.p_formatted)}</strong></td>
              <td class="num">${fmtNum(s.mean_diff, 3)} (${fmtNum(s.se_diff, 3)})</td>
              <td class="num">[${fmtNum(s.ci95_low, 3)}, ${fmtNum(s.ci95_high, 3)}]</td>
              <td class="num sig-star">${esc(s.stars)}</td>
            </tr>
            <tr>
              <td><strong>${esc(w.variant)}</strong> ${res.test_type === "ttest_ind" && a.recommended_variant === "welch" ? '<span class="badge badge-blue">推薦</span>' : ""}</td>
              <td class="num">t = ${fmtNum(w.t, 4)}</td>
              <td class="num">${fmtNum(w.df, 2)}</td>
              <td class="num"><strong>${esc(w.p_formatted)}</strong></td>
              <td class="num">${fmtNum(w.mean_diff, 3)} (${fmtNum(w.se_diff, 3)})</td>
              <td class="num">[${fmtNum(w.ci95_low, 3)}, ${fmtNum(w.ci95_high, 3)}]</td>
              <td class="num sig-star">${esc(w.stars)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="margin-top:0.65rem; font-size:0.84rem; color:var(--ink-muted);">
        效應量指標：<strong>Cohen's d = ${fmtNum(ef.cohen_d, 4)}</strong> ｜ <strong>Hedges' g = ${fmtNum(ef.hedges_g, 4)}</strong>
      </div>
    `;
  } else if (res.test_type === "ttest_paired" || res.test_type === "wilcoxon") {
    const p = res.results.paired_t;
    const wx = res.results.wilcoxon;
    const bannerType = res.assumptions.normality_ok ? "banner-success" : "banner-warn";
    bodyHtml += `
      <div class="banner ${bannerType}"><strong>差值常態性檢定與建議：</strong>${esc(res.assumptions.recommendation)}</div>
      <h4>成對變項與差值描述統計</h4>
      ${renderGroupStatsTable(res.group_stats)}
      <h4>成對檢定結果表</h4>
      <div class="table-wrap">
        <table>
          <thead><tr><th>檢定方法</th><th class="num">統計量</th><th class="num">df</th><th class="num">精確 p 值</th><th class="num">平均差值 ± SD</th><th class="num">95% CI</th><th class="num">效應量</th><th class="num">顯著</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>${esc(p.variant)}</strong> ${res.test_type === "ttest_paired" ? '<span class="badge badge-blue">主檢定</span>' : ""}</td>
              <td class="num">t = ${fmtNum(p.t, 4)}</td>
              <td class="num">${fmtNum(p.df, 0)}</td>
              <td class="num"><strong>${esc(p.p_formatted)}</strong></td>
              <td class="num">${fmtNum(p.mean_diff, 3)} ± ${fmtNum(p.sd_diff, 3)}</td>
              <td class="num">[${fmtNum(p.ci95_low, 3)}, ${fmtNum(p.ci95_high, 3)}]</td>
              <td class="num">dz = ${fmtNum(p.cohen_dz, 3)}</td>
              <td class="num sig-star">${esc(p.stars)}</td>
            </tr>
            <tr>
              <td><strong>${esc(wx.variant)}</strong> ${res.test_type === "wilcoxon" ? '<span class="badge badge-blue">主檢定</span>' : ""}</td>
              <td class="num">W = ${fmtNum(wx.w_statistic, 2)}</td>
              <td class="num">—</td>
              <td class="num"><strong>${esc(wx.p_formatted)}</strong></td>
              <td class="num">—</td>
              <td class="num">—</td>
              <td class="num">—</td>
              <td class="num sig-star">${esc(wx.stars)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "oneway_anova" || res.test_type === "kruskal_wallis") {
    const a = res.assumptions;
    const c = res.results.classical_anova;
    const w = res.results.welch_anova;
    const kw = res.results.kruskal_wallis;
    const bannerType = a.levene_mean.equal_var_at_05 && a.normality_ok ? "banner-success" : "banner-warn";

    const phKey = res.selected_posthoc || "tukey";
    const phTitles = { tukey: "Tukey HSD 事後多重比較", games_howell: "Games-Howell 事後多重比較", dunn: "Dunn's Test（Holm 校正）事後多重比較" };
    const phRows = res.results.posthoc[phKey] || [];

    bodyHtml += `
      <div class="banner ${bannerType}">
        <strong>前置假設檢定與建議：</strong>${esc(a.recommendation)}<br/>
        <span style="font-size:0.8rem;">Levene (SPSS mean): F = ${fmtNum(a.levene_mean.statistic, 3)}, p = ${fmtNum(a.levene_mean.p_value, 4)} ｜ Brown-Forsythe (median): F = ${fmtNum(a.levene_median.statistic, 3)}, p = ${fmtNum(a.levene_median.p_value, 4)}</span>
      </div>
      <h4>各組描述統計與常態性檢定</h4>
      ${renderGroupStatsTable(res.group_stats)}
      <h4>整體檢定結果表（ANOVA / Welch / Kruskal-Wallis）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table>
          <thead><tr><th>檢定方法</th><th class="num">統計量</th><th class="num">自由度 (df)</th><th class="num">精確 p 值</th><th class="num">效應量</th><th class="num">顯著</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>${esc(c.variant)}</strong> ${res.test_type === "oneway_anova" && a.recommended_variant === "classical_anova" ? '<span class="badge badge-blue">推薦</span>' : ""}</td>
              <td class="num">F = ${fmtNum(c.F, 4)}</td>
              <td class="num">${fmtNum(c.df_between, 0)}, ${fmtNum(c.df_within, 0)}</td>
              <td class="num"><strong>${esc(c.p_formatted)}</strong></td>
              <td class="num">η² = ${fmtNum(c.partial_eta_sq, 4)} / ω² = ${fmtNum(c.omega_sq, 4)}</td>
              <td class="num sig-star">${esc(c.stars)}</td>
            </tr>
            <tr>
              <td><strong>${esc(w.variant)}</strong> ${res.test_type === "oneway_anova" && a.recommended_variant === "welch_anova" ? '<span class="badge badge-blue">推薦</span>' : ""}</td>
              <td class="num">F = ${fmtNum(w.F, 4)}</td>
              <td class="num">${fmtNum(w.df1, 1)}, ${fmtNum(w.df2, 2)}</td>
              <td class="num"><strong>${esc(w.p_formatted)}</strong></td>
              <td class="num">ηp² = ${fmtNum(w.partial_eta_sq, 4)}</td>
              <td class="num sig-star">${esc(w.stars)}</td>
            </tr>
            <tr>
              <td><strong>${esc(kw.variant)}</strong> ${res.test_type === "kruskal_wallis" ? '<span class="badge badge-blue">主檢定</span>' : ""}</td>
              <td class="num">H = ${fmtNum(kw.H, 4)}</td>
              <td class="num">${fmtNum(kw.df, 0)}</td>
              <td class="num"><strong>${esc(kw.p_formatted)}</strong></td>
              <td class="num">${kw.epsilon_sq != null ? `ε² = ${fmtNum(kw.epsilon_sq, 4)}` : "—"}</td>
              <td class="num sig-star">${esc(kw.stars)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <h4>${esc(phTitles[phKey])}</h4>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>組別 1</th><th>組別 2</th>
              ${phKey !== "dunn" ? '<th class="num">平均差值</th>' : ""}
              ${phKey === "tukey" ? '<th class="num">95% CI</th>' : ""}
              <th class="num">校正後 p 值</th><th class="num">顯著結論</th>
            </tr>
          </thead>
          <tbody>
            ${phRows
              .map(
                (r) => `<tr>
                  <td><strong>${esc(r.group1)}</strong></td>
                  <td><strong>${esc(r.group2)}</strong></td>
                  ${phKey !== "dunn" ? `<td class="num">${fmtNum(r.mean_diff, 3)}</td>` : ""}
                  ${phKey === "tukey" ? `<td class="num">[${fmtNum(r.ci95_low, 3)}, ${fmtNum(r.ci95_high, 3)}]</td>` : ""}
                  <td class="num"><strong>${esc(r.p_formatted)}</strong></td>
                  <td class="num ${r.reject ? "sig-star" : ""}">${r.reject ? esc(r.stars) + " (顯著)" : "ns"}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "twoway_anova") {
    const a = res.assumptions;
    const effs = res.results.effects || [];
    const resid = res.results.residual;
    const bannerType = a.levene_mean.equal_var_at_05 && a.normality_ok ? "banner-success" : "banner-warn";
    bodyHtml += `
      <div class="banner ${bannerType}"><strong>模型前置假設檢核：</strong>${esc(a.recommendation)}</div>
      <h4>雙因子變異數分析表（Type III Sum of Squares）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table>
          <thead>
            <tr><th>變異來源（Source）</th><th class="num">Type III SS</th><th class="num">df</th><th class="num">Mean Square</th><th class="num">F 值</th><th class="num">精確 p 值</th><th class="num">partial η²</th><th class="num">顯著</th></tr>
          </thead>
          <tbody>
            ${effs
              .map(
                (e) => `<tr>
                  <td><strong>${esc(e.source)}</strong></td>
                  <td class="num">${fmtNum(e.sum_sq, 3)}</td>
                  <td class="num">${fmtNum(e.df, 0)}</td>
                  <td class="num">${fmtNum(e.mean_sq, 3)}</td>
                  <td class="num">${fmtNum(e.F, 4)}</td>
                  <td class="num"><strong>${esc(e.p_formatted)}</strong></td>
                  <td class="num">${fmtNum(e.partial_eta_sq, 4)}</td>
                  <td class="num sig-star">${esc(e.stars)}</td>
                </tr>`
              )
              .join("")}
            <tr style="background:var(--paper-tint);">
              <td>${esc(resid.source)}</td>
              <td class="num">${fmtNum(resid.sum_sq, 3)}</td>
              <td class="num">${fmtNum(resid.df, 0)}</td>
              <td class="num">${fmtNum(resid.mean_sq, 3)}</td>
              <td class="num">—</td><td class="num">—</td><td class="num">—</td><td class="num">—</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="margin-bottom:0.85rem; font-size:0.84rem; color:var(--ink-muted);">
        模型配適度：<strong>R² = ${fmtNum(res.results.r_squared, 4)}</strong> ｜ <strong>Adjusted R² = ${fmtNum(res.results.adj_r_squared, 4)}</strong>
      </div>
      <h4>細格（Factorial Cells）描述統計</h4>
      ${renderGroupStatsTable(res.group_stats)}
    `;
  } else if (res.test_type === "linear_regression") {
    const a = res.assumptions;
    const coefs = res.results.coefficients || [];
    const fit = res.results.model_fit;
    bodyHtml += `
      <div class="banner ${a.normality_ok ? "banner-success" : "banner-warn"}"><strong>殘差常態性檢核：</strong>${esc(a.recommendation)}</div>
      <h4>迴歸係數估計表（OLS Parameter Estimates）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table>
          <thead><tr><th>模型項目</th><th class="num">估計值 (β)</th><th class="num">標準誤 (SE)</th><th class="num">t 統計量</th><th class="num">精確 p 值</th><th class="num">信賴區間 (CI)</th><th class="num">顯著</th></tr></thead>
          <tbody>
            ${coefs
              .map(
                (c) => `<tr>
                  <td><strong>${esc(c.term)}</strong></td>
                  <td class="num">${fmtNum(c.estimate, 4)}</td>
                  <td class="num">${fmtNum(c.se, 4)}</td>
                  <td class="num">${fmtNum(c.t, 4)}</td>
                  <td class="num"><strong>${esc(c.p_formatted)}</strong></td>
                  <td class="num">[${fmtNum(c.ci_low, 4)}, ${fmtNum(c.ci_high, 4)}]</td>
                  <td class="num sig-star">${esc(c.stars)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div style="font-size:0.84rem; color:var(--ink-muted);">
        整體模型配適：<strong>R² = ${fmtNum(fit.r_squared, 4)}</strong> ｜ <strong>Adjusted R² = ${fmtNum(fit.adj_r_squared, 4)}</strong> ｜ <strong>F(${fmtNum(fit.df_model, 0)}, ${fmtNum(fit.df_resid, 0)}) = ${fmtNum(fit.f_statistic, 3)} (p = ${esc(fit.f_p_formatted)})</strong> ｜ RMSE = ${fmtNum(fit.rmse, 4)}
      </div>
    `;
  } else if (res.test_type === "chi_square") {
    const a = res.assumptions;
    const ct = res.contingency_table;
    const pchi = res.results.pearson_chi2;
    const yates = res.results.yates_chi2;
    const fisher = res.results.fisher_exact;
    const ef = res.results.effect_size;

    bodyHtml += `
      <div class="banner ${a.expected_warning ? "banner-warn" : "banner-success"}">
        <strong>期望次數檢核與建議：</strong>${esc(a.recommendation)}
      </div>
      <h4>交叉列聯表（觀測值 / 期望值 / 列百分比）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table>
          <thead>
            <tr>
              <th>${esc(res.row_col)} \\ ${esc(res.col_col)}</th>
              ${ct.col_labels.map((cl) => `<th class="num">${esc(cl)}</th>`).join("")}
              <th class="num">列總計</th>
            </tr>
          </thead>
          <tbody>
            ${ct.rows
              .map(
                (r) => `<tr>
                  <td><strong>${esc(r.row)}</strong></td>
                  ${r.cells
                    .map((cell) => `<td class="num"><strong>${cell.observed}</strong> <span style="color:var(--ink-light); font-size:0.78rem;">(E=${cell.expected}, ${cell.row_pct}%)</span></td>`)
                    .join("")}
                  <td class="num"><strong>${r.row_total}</strong></td>
                </tr>`
              )
              .join("")}
            <tr style="background:var(--paper-tint);">
              <td><strong>欄總計</strong></td>
              ${ct.col_totals.map((t) => `<td class="num"><strong>${t}</strong></td>`).join("")}
              <td class="num"><strong>${ct.grand_total}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <h4>獨立性檢定結果</h4>
      <div class="table-wrap">
        <table>
          <thead><tr><th>檢定方法</th><th class="num">統計量</th><th class="num">df</th><th class="num">精確 p 值</th><th class="num">顯著</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>${esc(pchi.variant)}</strong></td>
              <td class="num">χ² = ${fmtNum(pchi.chi2, 4)}</td>
              <td class="num">${fmtNum(pchi.df, 0)}</td>
              <td class="num"><strong>${esc(pchi.p_formatted)}</strong></td>
              <td class="num sig-star">${esc(pchi.stars)}</td>
            </tr>
            ${
              yates
                ? `<tr><td>${esc(yates.variant)}</td><td class="num">χ² = ${fmtNum(yates.chi2, 4)}</td><td class="num">${fmtNum(yates.df, 0)}</td><td class="num"><strong>${esc(yates.p_formatted)}</strong></td><td class="num sig-star">${esc(yates.stars)}</td></tr>`
                : ""
            }
            ${
              fisher
                ? `<tr><td><strong>${esc(fisher.variant)}</strong></td><td class="num">OR = ${fmtNum(fisher.odds_ratio, 4)}</td><td class="num">—</td><td class="num"><strong>${esc(fisher.p_formatted)}</strong></td><td class="num sig-star">${esc(fisher.stars)}</td></tr>`
                : ""
            }
          </tbody>
        </table>
      </div>
      <div style="margin-top:0.65rem; font-size:0.84rem; color:var(--ink-muted);">
        效應量：<strong>Cramér's V = ${fmtNum(ef.cramers_v, 4)}</strong>${ef.phi !== null ? ` ｜ <strong>Phi (φ) = ${fmtNum(ef.phi, 4)}</strong>` : ""}
      </div>
    `;
  } else if (res.test_type === "correlation") {
    const a = res.assumptions;
    const p = res.results.pearson;
    const sp = res.results.spearman;
    const kd = res.results.kendall;
    bodyHtml += `
      <div class="banner ${a.normality_ok ? "banner-success" : "banner-warn"}">
        <strong>常態性檢核與建議：</strong>${esc(a.recommendation)}
        （Shapiro p: ${esc(res.x_col)} = ${fmtNum(a.shapiro_x.p_value, 4)}, ${esc(res.y_col)} = ${fmtNum(a.shapiro_y.p_value, 4)}）
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>相關係數方法</th><th class="num">相關係數</th><th class="num">95% CI / R²</th><th class="num">精確 p 值</th><th class="num">顯著</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>Pearson 積差相關</strong></td>
              <td class="num">r = ${fmtNum(p.r, 4)}</td>
              <td class="num">[${fmtNum(p.ci95_low, 3)}, ${fmtNum(p.ci95_high, 3)}] / R² = ${fmtNum(p.r_squared, 4)}</td>
              <td class="num"><strong>${esc(p.p_formatted)}</strong></td>
              <td class="num sig-star">${esc(p.stars)}</td>
            </tr>
            <tr>
              <td><strong>Spearman 等級相關</strong></td>
              <td class="num">ρ = ${fmtNum(sp.rho, 4)}</td>
              <td class="num">—</td>
              <td class="num"><strong>${esc(sp.p_formatted)}</strong></td>
              <td class="num sig-star">${esc(sp.stars)}</td>
            </tr>
            <tr>
              <td>Kendall τ-b</td>
              <td class="num">τ = ${fmtNum(kd.tau, 4)}</td>
              <td class="num">—</td>
              <td class="num"><strong>${esc(kd.p_formatted)}</strong></td>
              <td class="num sig-star">${esc(kd.stars)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "table1") {
    const groups = res.groups || [];
    const groupHeaders = groups
      .map((g) => `<th class="num">${esc(g)} (n=${res.group_counts?.[g] ?? 0})</th>`)
      .join("");
    bodyHtml += `
      <h4>基本特性表（Baseline Characteristics Table 1）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="Table 1 Baseline Characteristics">
          <thead>
            <tr>
              <th>變項 / 分層水準</th>
              <th class="num">Overall (n=${res.n_overall})</th>
              ${groupHeaders}
              ${groups.length ? `<th class="num">p 值</th><th>檢定方法</th>` : ""}
              <th class="num">遺漏數</th>
            </tr>
          </thead>
          <tbody>
            ${(res.table1_rows || [])
              .map((r) => {
                const displayName = r.level
                  ? `${r.label ? `<strong>${esc(r.label)}</strong> — ` : "&nbsp;&nbsp;&nbsp;&nbsp;"}${esc(r.level)}`
                  : `<strong>${esc(r.label)}</strong>`;
                const gCells = groups.map((g) => `<td class="num">${esc(r.by_group?.[g] || "—")}</td>`).join("");
                return `
                  <tr>
                    <td>${displayName}</td>
                    <td class="num">${esc(r.overall)}</td>
                    ${gCells}
                    ${
                      groups.length
                        ? `<td class="num"><strong>${esc(r.p_formatted || "")}</strong> <span class="sig-star">${esc(r.stars || "")}</span></td><td>${esc(r.test_used || "")}</td>`
                        : ""
                    }
                    <td class="num">${r.missing_count > 0 ? r.missing_count : "—"}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "normality_test") {
    bodyHtml += `
      <h4>多指標常態性檢定與分布診斷表</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="Normality Diagnostics">
          <thead>
            <tr>
              <th>變項</th><th>分層</th><th class="num">n</th><th class="num">遺漏</th>
              <th class="num">偏態 Skew</th><th class="num">峰態 Kurt</th>
              <th class="num">Shapiro-Wilk W</th><th class="num">Shapiro p</th>
              <th class="num">D'Agostino p</th><th class="num">Anderson A² (p 值)</th>
              <th>建議判定</th>
            </tr>
          </thead>
          <tbody>
            ${(res.normality_rows || [])
              .map((r) => {
                const badge =
                  r.is_normal === true
                    ? `<span class="badge badge-green">${esc(r.verdict)}</span>`
                    : r.is_normal === false
                    ? `<span class="badge badge-amber">${esc(r.verdict)}</span>`
                    : `<span class="badge badge-slate">${esc(r.verdict)}</span>`;
                return `
                  <tr>
                    <td><strong>${esc(r.variable)}</strong></td>
                    <td>${esc(r.group)}</td>
                    <td class="num">${r.n}</td>
                    <td class="num">${r.missing}</td>
                    <td class="num">${fmtNum(r.skewness, 3)}</td>
                    <td class="num">${fmtNum(r.kurtosis, 3)}</td>
                    <td class="num">${fmtNum(r.shapiro_w, 4)}</td>
                    <td class="num"><strong>${esc(r.shapiro_p_fmt)}</strong></td>
                    <td class="num">${esc(r.dagostino_p_fmt)}</td>
                    <td class="num">${fmtNum(r.anderson_stat, 3)} (${fmtNum(r.anderson_crit_5pct, 3)})</td>
                    <td>${badge}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "ancova") {
    const a = res.assumptions;
    const r = res.results;
    bodyHtml += `
      <div class="banner ${a.slope_homogeneity.homogeneous === false ? "banner-warn" : "banner-success"}">
        <strong>ANCOVA 前設檢核：</strong>${esc(a.recommendation)}
        （斜率同質性 F = ${fmtNum(a.slope_homogeneity.F, 3)}, p = ${esc(a.slope_homogeneity.p_formatted)}；
        殘差 Shapiro p = ${fmtNum(a.shapiro_residuals.p_value, 4)}；
        殘差 Levene p = ${fmtNum(a.levene_residuals.p_value, 4)}）
      </div>
      <h4>Type III SS 共變數變異數分析表（模型 R² = ${fmtNum(r.r_squared, 4)}，Adj R² = ${fmtNum(r.adj_r_squared, 4)}）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="ANCOVA Type III Table">
          <thead>
            <tr><th>變異來源</th><th class="num">Type III SS</th><th class="num">df</th><th class="num">MS</th><th class="num">F</th><th class="num">精確 p 值</th><th class="num">顯著</th><th class="num">partial η²</th></tr>
          </thead>
          <tbody>
            ${(r.ancova_table || [])
              .map(
                (row) => `
                <tr>
                  <td><strong>${esc(row.source)}</strong></td>
                  <td class="num">${fmtNum(row.ss, 3)}</td>
                  <td class="num">${fmtNum(row.df, 0)}</td>
                  <td class="num">${fmtNum(row.ms, 3)}</td>
                  <td class="num">${row.F !== null ? fmtNum(row.F, 4) : "—"}</td>
                  <td class="num"><strong>${esc(row.p_formatted)}</strong></td>
                  <td class="num sig-star">${esc(row.stars)}</td>
                  <td class="num">${row.partial_eta_sq !== null ? fmtNum(row.partial_eta_sq, 4) : "—"}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <h4>校正後邊際平均數（Estimated Marginal Means，於 ${esc(res.covariate_col)} = ${fmtNum(r.covariate_eval_mean, 2)} 評估）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="ANCOVA Adjusted Means">
          <thead>
            <tr><th>組別</th><th class="num">n</th><th class="num">未校正 Mean ± SD</th><th class="num">校正平均數 (EMM)</th><th class="num">SE</th><th class="num">95% CI</th></tr>
          </thead>
          <tbody>
            ${(r.adjusted_means || [])
              .map(
                (m) => `
                <tr>
                  <td><strong>${esc(m.group)}</strong></td>
                  <td class="num">${m.n}</td>
                  <td class="num">${fmtNum(m.unadjusted_mean, 3)} ± ${fmtNum(m.unadjusted_sd, 3)}</td>
                  <td class="num"><strong>${fmtNum(m.adjusted_mean, 3)}</strong></td>
                  <td class="num">${fmtNum(m.se, 3)}</td>
                  <td class="num">[${fmtNum(m.ci_low, 3)}, ${fmtNum(m.ci_high, 3)}]</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <h4>Bonferroni 校正事後兩兩比較（校正平均數差異）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="ANCOVA Bonferroni Post-hoc">
          <thead>
            <tr><th>組別 A</th><th>組別 B</th><th class="num">校正平均差</th><th class="num">SE</th><th class="num">t</th><th class="num">校正 p 值</th><th class="num">95% CI (Bonf.)</th><th class="num">顯著</th></tr>
          </thead>
          <tbody>
            ${(r.posthoc_bonferroni || [])
              .map(
                (p) => `
                <tr>
                  <td>${esc(p.group1)}</td><td>${esc(p.group2)}</td>
                  <td class="num">${fmtNum(p.mean_diff, 3)}</td>
                  <td class="num">${fmtNum(p.se, 3)}</td>
                  <td class="num">${fmtNum(p.t_stat, 3)}</td>
                  <td class="num"><strong>${esc(p.p_formatted)}</strong></td>
                  <td class="num">[${fmtNum(p.ci_low, 3)}, ${fmtNum(p.ci_high, 3)}]</td>
                  <td class="num sig-star">${esc(p.stars)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "rm_anova") {
    const a = res.assumptions;
    const r = res.results;
    const sph = a.mauchly_sphericity || {};
    bodyHtml += `
      <div class="banner ${sph.sphericity_met === false ? "banner-warn" : "banner-success"}">
        <strong>球形檢定與校正建議：</strong>${esc(a.recommendation)}
        （Mauchly W = ${fmtNum(sph.W, 4)}, p = ${esc(sph.p_formatted)}；ε_GG = ${fmtNum(a.epsilon_gg, 4)}, ε_HF = ${fmtNum(a.epsilon_hf, 4)}）
      </div>
      <h4>各重複量測時間點描述統計</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="RM-ANOVA Timepoints">
          <thead>
            <tr><th>時間點 / 條件</th><th class="num">n</th><th class="num">Mean ± SD</th><th class="num">SE</th><th class="num">95% CI</th><th class="num">Median (IQR)</th><th class="num">Shapiro p</th></tr>
          </thead>
          <tbody>
            ${(res.timepoint_stats || [])
              .map(
                (tp) => `
                <tr>
                  <td><strong>${esc(tp.timepoint)}</strong></td>
                  <td class="num">${tp.n}</td>
                  <td class="num">${fmtNum(tp.mean, 3)} ± ${fmtNum(tp.sd, 3)}</td>
                  <td class="num">${fmtNum(tp.se, 3)}</td>
                  <td class="num">[${fmtNum(tp.ci_low, 3)}, ${fmtNum(tp.ci_high, 3)}]</td>
                  <td class="num">${fmtNum(tp.median, 3)} (${fmtNum(tp.iqr, 2)})</td>
                  <td class="num">${fmtNum(tp.shapiro?.p_value, 4)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <h4>受試者內效應檢定（含 Greenhouse-Geisser 與 Huynh-Feldt 校正）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="RM-ANOVA Within-Subjects">
          <thead>
            <tr><th>校正方法 / 來源</th><th class="num">SS</th><th class="num">df1</th><th class="num">df2</th><th class="num">MS</th><th class="num">F</th><th class="num">精確 p 值</th><th class="num">顯著</th><th class="num">partial η²</th></tr>
          </thead>
          <tbody>
            ${(r.rm_table || [])
              .map(
                (row) => `
                <tr>
                  <td><strong>${esc(row.correction)}</strong></td>
                  <td class="num">${fmtNum(row.ss, 3)}</td>
                  <td class="num">${fmtNum(row.df1, 2)}</td>
                  <td class="num">${row.df2 !== null ? fmtNum(row.df2, 2) : "—"}</td>
                  <td class="num">${row.ms !== null ? fmtNum(row.ms, 3) : "—"}</td>
                  <td class="num">${row.F !== null ? fmtNum(row.F, 4) : "—"}</td>
                  <td class="num"><strong>${esc(row.p_formatted)}</strong></td>
                  <td class="num sig-star">${esc(row.stars)}</td>
                  <td class="num">${row.partial_eta_sq !== null ? fmtNum(row.partial_eta_sq, 4) : "—"}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <h4>Bonferroni 成對時間點事後比較</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="RM-ANOVA Post-hoc">
          <thead>
            <tr><th>時間點 A</th><th>時間點 B</th><th class="num">平均差 (A − B)</th><th class="num">SE</th><th class="num">t</th><th class="num">df</th><th class="num">校正 p 值</th><th class="num">95% CI (Bonf.)</th><th class="num">顯著</th></tr>
          </thead>
          <tbody>
            ${(r.posthoc_bonferroni || [])
              .map(
                (p) => `
                <tr>
                  <td>${esc(p.time1)}</td><td>${esc(p.time2)}</td>
                  <td class="num">${fmtNum(p.mean_diff, 3)}</td>
                  <td class="num">${fmtNum(p.se, 3)}</td>
                  <td class="num">${fmtNum(p.t_stat, 3)}</td>
                  <td class="num">${fmtNum(p.df, 0)}</td>
                  <td class="num"><strong>${esc(p.p_formatted)}</strong></td>
                  <td class="num">[${fmtNum(p.ci_low, 3)}, ${fmtNum(p.ci_high, 3)}]</td>
                  <td class="num sig-star">${esc(p.stars)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (res.test_type === "kaplan_meier") {
    const r = res.results;
    const lr = r.logrank;
    const hasLr = Boolean(lr && lr.p_value !== null && lr.p_value !== undefined);
    const lrPDisplay = hasLr
      ? (String(lr.p_formatted).startsWith("<") ? `p ${lr.p_formatted}` : `p = ${lr.p_formatted}`)
      : "未分組（請選分組變項）";
    const lrColor = hasLr && lr.p_value < (res.alpha || 0.05) ? "#b91c1c" : "var(--mi-teal)";
    const kmKpiGrid = `
      <div class="metric-grid" style="margin:0.85rem 0;">
        <div class="metric-box" style="border-left:4px solid ${lrColor};">
          <div class="metric-label">Log-Rank p 值（Mantel-Cox）</div>
          <div class="metric-value" style="color:${lrColor}; font-size:1.35rem;">${esc(lrPDisplay)} ${hasLr ? `<span class="sig-star">${esc(lr.stars || "")}</span>` : ""}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Log-Rank χ² 統計量 (df)</div>
          <div class="metric-value" style="font-size:1.15rem;">${hasLr ? `${fmtNum(lr.chi2, 4)} (df = ${fmtNum(lr.df, 0)})` : "—"}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">有效樣本數 n / 事件數</div>
          <div class="metric-value" style="font-size:1.15rem;">${res.n_analyzed ?? "—"} / ${res.n_events ?? "—"} 例</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">事件狀態編碼</div>
          <div class="metric-value" style="font-size:0.82rem; line-height:1.35;">${esc(res.event_coding || "1 = 事件, 0 = 設限")}</div>
        </div>
      </div>
    `;
    const lrBanner = hasLr
      ? `<div class="banner ${lr.p_value < (res.alpha || 0.05) ? "banner-success" : "banner-info"}">
          <strong>Mantel-Cox Log-Rank 檢定結果：</strong>
          χ²(${fmtNum(lr.df, 0)}) = <strong>${fmtNum(lr.chi2, 4)}</strong>，Log-Rank 精確 <strong>${esc(lrPDisplay)}</strong> (${esc(lr.stars)})。
        </div>`
      : `<div class="banner banner-warn"><strong>提示：</strong>目前未選取「分組比較變項」，因此僅繪製整體存活曲線；請於左側選擇分組欄位（例如 MSLN 中位數分群欄）再按執行，即可計算 <strong>Log-Rank p 值</strong>。</div>`;

    bodyHtml += `
      ${kmKpiGrid}
      ${lrBanner}
      <h4>各組存活摘要表（中位存活時間、95% CI 與限制平均存活時間 RMST）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="Kaplan-Meier Survival Summary">
          <thead>
            <tr><th>組別</th><th class="num">總人數 n</th><th class="num">事件數</th><th class="num">設限數</th><th class="num">中位存活時間</th><th class="num">中位存活 95% CI</th><th class="num">RMST</th></tr>
          </thead>
          <tbody>
            ${(r.groups || [])
              .map(
                (g) => `
                <tr>
                  <td><strong>${esc(g.group)}</strong></td>
                  <td class="num">${g.n}</td>
                  <td class="num">${g.events}</td>
                  <td class="num">${g.censored}</td>
                  <td class="num"><strong>${g.median_survival !== null ? fmtNum(g.median_survival, 2) : "未達 (NR)"}</strong></td>
                  <td class="num">[${g.median_ci_low !== null ? fmtNum(g.median_ci_low, 2) : "NR"}, ${g.median_ci_high !== null ? fmtNum(g.median_ci_high, 2) : "NR"}]</td>
                  <td class="num">${fmtNum(g.rmst, 2)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      ${
        (r.pairwise_logrank_holm || []).length
          ? `<h4>成對 Log-Rank 事後比較（Holm 校正）</h4>
            <div class="table-wrap" style="margin-bottom:1rem;">
              <table class="js-exportable-table" data-table-title="Pairwise Log-Rank Holm">
                <thead><tr><th>組別 A</th><th>組別 B</th><th class="num">χ²</th><th class="num">原始 p 值</th><th class="num">Holm 校正 p 值</th><th class="num">顯著</th></tr></thead>
                <tbody>
                  ${r.pairwise_logrank_holm
                    .map(
                      (p) => `<tr><td>${esc(p.group1)}</td><td>${esc(p.group2)}</td><td class="num">${fmtNum(p.chi2, 3)}</td><td class="num">${fmtNum(p.p_raw, 4)}</td><td class="num"><strong>${esc(p.p_formatted)}</strong></td><td class="num sig-star">${esc(p.stars)}</td></tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
          : ""
      }
      <h4>即時 Kaplan-Meier 存活曲線預覽（Overall Survival Plot — 可點「送至期刊繪圖室」微調與匯出）</h4>
      <div id="inline-km-curve-preview" class="canvas-frame" style="min-height:240px; margin-bottom:1rem;">
        <div class="empty-state">正在繪製 Kaplan-Meier 存活曲線...</div>
      </div>
    `;
  } else if (res.test_type === "univariate_cox") {
    const r = res.results || {};
    const rows = r.rows || [];
    const skipped = r.skipped_covariates || [];
    const refLvls = r.reference_levels || res.reference_levels || [];
    bodyHtml += `
      ${
        refLvls.length
          ? `<div class="banner banner-info"><strong>參考組（Reference Group）設定：</strong>${esc(refLvls.join("；"))}（系統自動以低表現組／對照組作為參考組，HR > 1 代表較高組相對於參考組風險增加）。</div>`
          : ""
      }
      ${
        skipped.length
          ? `<div class="banner banner-warn"><strong>已略過無法估計之變項：</strong>${esc(skipped.join("；"))}</div>`
          : ""
      }
      <h4>單變項 Cox 比例風險迴歸報表（HR · 95% CI · p 值 · C-index）</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="Univariate Cox Regression">
          <thead>
            <tr>
              <th>預測變項 / 分組比較</th>
              <th class="num">有效 n (事件)</th>
              <th class="num">Hazard Ratio (HR)</th>
              <th class="num">95% CI</th>
              <th class="num">精確 p 值</th>
              <th class="num">顯著</th>
              <th class="num">C-index</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (c) => `
                <tr>
                  <td><strong>${esc(c.covariate)}</strong></td>
                  <td class="num">${c.n} (${c.events})</td>
                  <td class="num"><strong>${fmtNum(c.hazard_ratio, 4)}</strong></td>
                  <td class="num">[${fmtNum(c.hr_ci_low, 4)}, ${fmtNum(c.hr_ci_high, 4)}]</td>
                  <td class="num"><strong>${esc(c.p_formatted)}</strong></td>
                  <td class="num sig-star">${esc(c.stars)}</td>
                  <td class="num">${fmtNum(c.concordance_index, 3)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <h4>即時森林圖預覽（Forest Plot — 可點擊「送至期刊繪圖室」微調字型、尺寸與匯出 SVG / 600 DPI PNG）</h4>
      <div id="inline-cox-forest-preview" class="canvas-frame" style="min-height:220px; margin-bottom:1rem;">
        <div class="empty-state">正在繪製單變項 Cox 森林圖（Forest Plot）...</div>
      </div>
    `;
  } else if (res.test_type === "cox_ph") {
    const r = res.results;
    const a = res.assumptions || {};
    bodyHtml += `
      <div class="banner ${r.lr_p_value < (res.alpha || 0.05) ? "banner-success" : "banner-info"}">
        <strong>Cox 比例風險模型整體適配：</strong>
        概似比檢定 LR χ²(${fmtNum(r.lr_df, 0)}) = <strong>${fmtNum(r.lr_chi2, 4)}</strong>，p = <strong>${esc(r.lr_p_formatted)}</strong> (${esc(r.lr_stars)})；
        Harrell's C-index = <strong>${fmtNum(r.concordance_index, 4)}</strong>；AIC = ${fmtNum(r.aic, 2)}。
      </div>
      <div class="banner ${a.ph_violated ? "banner-warn" : "banner-info"}">
        <strong>比例風險假設檢核（Schoenfeld 殘差）：</strong>${esc(a.recommendation || "")}
      </div>
      <h4>Cox 迴歸係數與風險比（Hazard Ratio, HR）報表</h4>
      <div class="table-wrap" style="margin-bottom:1rem;">
        <table class="js-exportable-table" data-table-title="Cox PH Hazard Ratios">
          <thead>
            <tr><th>共變數 / 風險因子</th><th class="num">β 係數</th><th class="num">SE</th><th class="num">Hazard Ratio (HR)</th><th class="num">HR 95% CI</th><th class="num">Wald z</th><th class="num">精確 p 值</th><th class="num">顯著</th></tr>
          </thead>
          <tbody>
            ${(r.coefficients || [])
              .map(
                (c) => `
                <tr>
                  <td><strong>${esc(c.covariate)}</strong></td>
                  <td class="num">${fmtNum(c.beta, 4)}</td>
                  <td class="num">${fmtNum(c.se, 4)}</td>
                  <td class="num"><strong>${fmtNum(c.hazard_ratio, 4)}</strong></td>
                  <td class="num">[${fmtNum(c.hr_ci_low, 4)}, ${fmtNum(c.hr_ci_high, 4)}]</td>
                  <td class="num">${fmtNum(c.z_stat, 3)}</td>
                  <td class="num"><strong>${esc(c.p_formatted)}</strong></td>
                  <td class="num sig-star">${esc(c.stars)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // Dedicated Results Output & Export Zone (APA text, Word 3-line table, CSV, HTML report)
  const outputZoneHtml = `
    <div class="stats-output-zone" id="stats-output-zone">
      <div class="stats-output-header">
        <div class="stats-output-title">結果輸出區（Results Export &amp; Publication Output）</div>
        <span class="badge badge-blue">APA 摘要 · Word 三線表 · 加入分析報告 · CSV / HTML 匯出</span>
      </div>
      <textarea id="stats-output-apa" rows="3" style="font-size:0.84rem; line-height:1.55;">${esc(res.summary_text)}</textarea>
      <div class="stats-output-actions">
        <button type="button" id="btn-export-add-to-report" class="btn btn-gold btn-sm">＋ 加入分析報告區</button>
        <button type="button" id="btn-export-copy-apa" class="btn btn-secondary btn-sm">複製 APA 結果文字</button>
        <button type="button" id="btn-export-copy-word" class="btn btn-teal btn-sm">複製 Word 出版級三線表</button>
        <button type="button" id="btn-export-stats-csv" class="btn btn-secondary btn-sm">下載統計報表 CSV</button>
        <button type="button" id="btn-export-stats-html" class="btn btn-steel btn-sm">下載完整 HTML 報告</button>
        <button type="button" id="btn-export-goto-plot" class="btn btn-teal btn-sm">送至期刊繪圖室 →</button>
      </div>
    </div>
  `;

  area.innerHTML = `${headerHtml}${bodyHtml}${outputZoneHtml}</div>`;

  // Auto-render inline KM Survival Curve right inside Kaplan-Meier results!
  if (res.test_type === "kaplan_meier") {
    const kmBox = $("#inline-km-curve-preview");
    if (kmBox) {
      const sug = res.suggested_plot || {};
      const kmCfg = {
        dataset_id: state.dataset.dataset_id,
        plot_type: "km_curve",
        x_col: sug.x_col || res.time_col,
        y_col: sug.y_col || res.event_col,
        hue_col: sug.hue_col || res.group_col || null,
        title: `Kaplan-Meier Overall Survival${res.group_col ? ` (${res.group_col})` : ""}`,
        width: 150,
        height: 100,
        size_unit: "mm",
        dpi: 150,
        export_format: "png",
        palette: "npg",
        show_significance: true,
      };
      apiJson("/api/plot/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kmCfg),
      })
        .then((pRes) => {
          kmBox.innerHTML = `<img src="data:${pRes.media_type};base64,${pRes.image_base64}" alt="Kaplan-Meier Survival Plot" style="max-width:100%; height:auto;" />`;
        })
        .catch((err) => {
          kmBox.innerHTML = `<div class="banner banner-warn">KM 存活曲線即時預覽失敗：${esc(err.message)}</div>`;
        });
    }
  }

  // Auto-render inline Forest Plot right inside Univariate Cox results!
  if (res.test_type === "univariate_cox" && (res.results?.forest_items || []).length) {
    const forestBox = $("#inline-cox-forest-preview");
    if (forestBox) {
      const fCfg = {
        dataset_id: state.dataset.dataset_id,
        plot_type: "forest_plot",
        x_col: res.time_col,
        y_col: res.event_col,
        title: "Univariate Cox Regression Forest Plot",
        width: 165,
        height: Math.max(78, Math.min(180, 42 + res.results.forest_items.length * 14)),
        size_unit: "mm",
        dpi: 150,
        export_format: "png",
        palette: "npg",
        forest_items: res.results.forest_items,
      };
      apiJson("/api/plot/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fCfg),
      })
        .then((pRes) => {
          forestBox.innerHTML = `<img src="data:${pRes.media_type};base64,${pRes.image_base64}" alt="Univariate Cox Forest Plot" style="max-width:100%; height:auto;" />`;
        })
        .catch((err) => {
          forestBox.innerHTML = `<div class="banner banner-warn">森林圖即時預覽失敗：${esc(err.message)}</div>`;
        });
    }
  }

  $("#btn-export-add-to-report")?.addEventListener("click", () => {
    const tablesHtml = Array.from(area.querySelectorAll("table")).map((tbl) => tbl.outerHTML).join("\n");
    addCustomStatsResultToReport(res, $("#stats-output-apa")?.value || res.summary_text || "", tablesHtml);
  });

  const copyApaText = async () => {
    const txt = $("#stats-output-apa")?.value || res.summary_text || "";
    try {
      await navigator.clipboard.writeText(txt);
      showToast("已複製 APA 結果文字至剪貼簿");
    } catch {
      showToast("請手動選取文字複製", true);
    }
  };

  $("#btn-copy-summary")?.addEventListener("click", copyApaText);
  $("#btn-export-copy-apa")?.addEventListener("click", copyApaText);

  const sendToPlot = () => {
    applySuggestedPlot(res);
    switchTab("plot");
  };
  $("#btn-send-to-plot")?.addEventListener("click", sendToPlot);
  $("#btn-export-goto-plot")?.addEventListener("click", sendToPlot);

  // Copy publication-grade Word 3-line HTML table to clipboard
  $("#btn-export-copy-word")?.addEventListener("click", async () => {
    const tables = Array.from(area.querySelectorAll("table"));
    if (!tables.length) {
      showToast("目前報表無可複製之表格", true);
      return;
    }
    const styledTables = tables
      .map((tbl) => {
        const clone = tbl.cloneNode(true);
        clone.setAttribute("style", "border-collapse:collapse; width:100%; font-family:Arial,'Microsoft JhengHei',sans-serif; font-size:10pt; border-top:2px solid #000; border-bottom:2px solid #000; margin-bottom:14px;");
        clone.querySelectorAll("thead tr").forEach((tr) => tr.setAttribute("style", "border-bottom:1px solid #000;"));
        clone.querySelectorAll("th, td").forEach((cell) => {
          cell.setAttribute("style", "padding:5px 8px; text-align:left; border:none;");
        });
        return clone.outerHTML;
      })
      .join("<br/>");
    const plainText = tables
      .map((tbl) =>
        Array.from(tbl.querySelectorAll("tr"))
          .map((tr) => Array.from(tr.querySelectorAll("th, td")).map((c) => c.innerText.trim()).join("\t"))
          .join("\n")
      )
      .join("\n\n");

    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([styledTables], { type: "text/html" }),
            "text/plain": new Blob([plainText], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(plainText);
      }
      showToast("已複製出版級三線表，可直接 Ctrl+V 貼入 Word！");
    } catch {
      showToast("剪貼簿權限受限，請改用「下載完整 HTML 報告」或「下載 CSV」", true);
    }
  });

  // Download all result tables as UTF-8-SIG CSV
  $("#btn-export-stats-csv")?.addEventListener("click", () => {
    const tables = Array.from(area.querySelectorAll("table"));
    const csvLines = [`"${(res.test_name || "Statistical Report").replaceAll('"', '""')}"`, `"${(res.summary_text || "").replaceAll('"', '""')}"`, ""];
    tables.forEach((tbl, i) => {
      const title = tbl.dataset.tableTitle || `Table ${i + 1}`;
      csvLines.push(`"${title.replaceAll('"', '""')}"`);
      Array.from(tbl.querySelectorAll("tr")).forEach((tr) => {
        const row = Array.from(tr.querySelectorAll("th, td")).map((c) => `"${c.innerText.trim().replaceAll('"', '""')}"`);
        csvLines.push(row.join(","));
      });
      csvLines.push("");
    });
    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pubstat_${res.test_type || "report"}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("已匯出統計報表 CSV（Excel 開啟繁中零亂碼）");
  });

  // Download standalone publication-grade HTML report (academic 3-line tables)
  $("#btn-export-stats-html")?.addEventListener("click", () => {
    const tablesHtml = Array.from(area.querySelectorAll("table"))
      .map((tbl) => tbl.outerHTML)
      .join("\n");
    const doc = `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><title>${esc(res.test_name)} - PubStat Studio Report</title>
<style>
body{font-family:"Microsoft JhengHei",Arial,sans-serif;max-width:960px;margin:2rem auto;color:#111;line-height:1.65;}
h1{font-size:1.35rem;border-bottom:2px solid #1b2c3c;padding-bottom:0.4rem;}
.summary{background:#f5f8fb;border-left:4px solid #117c9c;padding:0.8rem 1rem;margin:1rem 0;}
table{width:100%;border-collapse:collapse;margin:1.2rem 0;border-top:2px solid #000;border-bottom:2px solid #000;font-size:0.9rem;}
thead tr{border-bottom:1px solid #000;}
th,td{padding:6px 10px;text-align:left;}
th.num,td.num{text-align:right;font-variant-numeric:tabular-nums;}
</style></head><body>
<h1>${esc(res.test_name)}</h1>
<p><strong>方法說明：</strong>${esc(res.method_details || "")}</p>
<div class="summary"><strong>APA 結果摘要：</strong>${esc($("#stats-output-apa")?.value || res.summary_text || "")}</div>
${tablesHtml}
</body></html>`;
    const blob = new Blob([doc], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pubstat_${res.test_type || "report"}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("已下載出版級 HTML 統計報告");
  });
}

/* =========================================================================
 * Stage 03: Publication-Grade Seaborn Plot Studio
 * ========================================================================= */

function populatePlotOptionSelectors(opts) {
  $("#plot-font").innerHTML = opts.fonts
    .map((f) => `<option value="${esc(f)}" ${f === "Arial" ? "selected" : ""}>${esc(f)}</option>`)
    .join("");

  $("#plot-palette").innerHTML = opts.palettes
    .map((p) => `<option value="${esc(p.id)}" ${p.id === "npg" ? "selected" : ""}>${esc(p.label)}</option>`)
    .join("");

  $("#plot-size-preset").innerHTML =
    `<option value="">自訂尺寸</option>` +
    opts.size_presets
      .map((s) => `<option value="${esc(s.id)}" ${s.id === "nature_15col" ? "selected" : ""}>${esc(s.label)}</option>`)
      .join("");

  renderPaletteSwatches();
}

function renderPaletteSwatches() {
  const id = $("#plot-palette").value;
  const pal = (state.plotOptions?.palettes || []).find((p) => p.id === id);
  const wrap = $("#palette-swatches");
  if (!pal) {
    wrap.innerHTML = "";
    return;
  }
  wrap.innerHTML = pal.colors.map((c) => `<span class="swatch" style="background:${esc(c)};" title="${esc(c)}"></span>`).join("");
}

function populatePlotColumnSelectors() {
  if (!state.dataset) return;
  const cols = state.dataset.columns;
  const catCols = cols.filter((c) => c.role === "categorical" || c.role === "binary");
  const contCols = cols.filter((c) => c.role === "continuous");

  const defX = catCols[0]?.name || cols[0]?.name || "";
  const defY = contCols[contCols.length - 2]?.name || contCols[0]?.name || cols[1]?.name || "";

  $("#plot-x-col").innerHTML = buildSelectOptions(cols, defX);
  $("#plot-y-col").innerHTML = buildSelectOptions(cols, defY, "（無 / 單變項圖適用）");
  $("#plot-hue-col").innerHTML = buildSelectOptions(cols, null, "不使用分層著色 Hue");
}

function applySuggestedPlot(statsRes) {
  const sug = statsRes.suggested_plot || {};
  state.sigAnnotations = statsRes.significance_annotations || [];
  state.forestItems = sug.forest_items || statsRes.results?.forest_items || [];
  state.groupFilter = sug.group_filter || null;

  if (sug.plot_type) $("#plot-type").value = sug.plot_type;
  if (sug.x_col) $("#plot-x-col").value = sug.x_col;
  if (sug.y_col) $("#plot-y-col").value = sug.y_col;
  else $("#plot-y-col").value = "";
  if (sug.hue_col) $("#plot-hue-col").value = sug.hue_col;
  else $("#plot-hue-col").value = "";
  if (sug.title && sug.plot_type === "forest_plot") $("#plot-title").value = sug.title;

  $("#plot-xmin").value = "";
  $("#plot-xmax").value = "";
  $("#plot-ymin").value = "";
  $("#plot-ymax").value = "";
  $("#plot-xlabel").value = "";
  $("#plot-ylabel").value = "";

  const annCount = state.sigAnnotations.length;
  $("#sig-info-text").textContent = annCount
    ? `已自動帶入來自「${statsRes.test_name}」的 ${annCount} 組顯著性標註。`
    : `現行檢定無達顯著之兩兩比較括號，仍可自由調整各項圖表參數。`;

  schedulePlotPreview(80);
}

function parseOptionalFloat(id) {
  const raw = $(id).value;
  if (raw === "" || raw === null || raw === undefined) return null;
  const num = Number(raw);
  return Number.isNaN(num) ? null : num;
}

function collectPlotConfig(exportFormat = "png") {
  return {
    dataset_id: state.dataset.dataset_id,
    plot_type: $("#plot-type").value,
    x_col: $("#plot-x-col").value || null,
    y_col: $("#plot-y-col").value || null,
    hue_col: $("#plot-hue-col").value || null,
    group_filter: state.groupFilter,

    width: parseFloat($("#plot-width").value || "120"),
    height: parseFloat($("#plot-height").value || "85"),
    size_unit: $("#plot-unit").value,
    dpi: parseInt($("#plot-dpi").value || "300", 10),
    export_format: exportFormat,
    transparent_bg: $("#plot-transparent").checked,

    font_family: $("#plot-font").value,
    title_size: parseFloat($("#plot-title-size").value || "12"),
    axis_label_size: parseFloat($("#plot-axis-size").value || "10.5"),
    tick_label_size: parseFloat($("#plot-tick-size").value || "9.5"),
    legend_size: parseFloat($("#plot-legend-size").value || "9"),
    annotation_size: parseFloat($("#plot-ann-size").value || "9.5"),

    title: $("#plot-title").value,
    xlabel: $("#plot-xlabel").value,
    ylabel: $("#plot-ylabel").value,
    legend_title: $("#plot-legend-title").value,
    show_legend: $("#plot-show-legend").checked,
    legend_position: $("#plot-legend-pos")?.value || "auto",
    title_pad: parseFloat($("#plot-title-pad")?.value || "14"),
    label_pad: parseFloat($("#plot-label-pad")?.value || "8"),
    sig_step_scale: parseFloat($("#plot-sig-step")?.value || "1.0"),
    auto_avoid_overlap: $("#plot-auto-avoid-overlap") ? $("#plot-auto-avoid-overlap").checked : true,

    xmin: parseOptionalFloat("#plot-xmin"),
    xmax: parseOptionalFloat("#plot-xmax"),
    ymin: parseOptionalFloat("#plot-ymin"),
    ymax: parseOptionalFloat("#plot-ymax"),
    x_tick_step: parseOptionalFloat("#plot-xtick-step"),
    y_tick_step: parseOptionalFloat("#plot-ytick-step"),
    tick_direction: $("#plot-tick-dir").value,
    x_tick_rotation: parseFloat($("#plot-xrot").value || "0"),
    despine: $("#plot-despine").checked,
    axis_line_width: parseFloat($("#plot-axis-lw").value || "1.1"),
    show_grid: $("#plot-grid").value,

    palette: $("#plot-palette").value,
    custom_colors: $("#plot-custom-colors").value,
    error_bar: $("#plot-error-bar").value,
    show_points: $("#plot-show-points").checked,
    point_size: parseFloat($("#plot-pt-size").value || "4.5"),
    point_alpha: parseFloat($("#plot-pt-alpha").value || "0.72"),
    box_alpha: parseFloat($("#plot-box-alpha").value || "0.78"),
    line_width: parseFloat($("#plot-line-width").value || "1.3"),
    bar_width: parseFloat($("#plot-bar-width").value || "0.58"),

    show_significance: $("#plot-show-sig").checked,
    sig_style: $("#plot-sig-style").value,
    significance_annotations: state.sigAnnotations,
    forest_items: $("#plot-type").value === "forest_plot" ? (state.forestItems || []) : [],
  };
}

function applySmartPlotCommand(rawCmd) {
  const cmd = (rawCmd || "").trim();
  if (!cmd) {
    showToast("請先輸入調整指令，或點擊下方快捷按鈕", true);
    return;
  }
  const low = cmd.toLowerCase();
  const changes = [];
  const bumpNum = (sel, delta, minV, maxV) => {
    const el = $(sel);
    if (!el) return;
    const cur = parseFloat(el.value || "10");
    el.value = String(Math.max(minV, Math.min(maxV, Number((cur + delta).toFixed(1)))));
  };

  if (/重疊|overlap|擁擠|拉大間距|間距拉大|防重疊/.test(low)) {
    if ($("#plot-auto-avoid-overlap")) $("#plot-auto-avoid-overlap").checked = true;
    if ($("#plot-legend-pos")) $("#plot-legend-pos").value = "outside_right";
    if ($("#plot-title-pad")) $("#plot-title-pad").value = "18";
    if ($("#plot-label-pad")) $("#plot-label-pad").value = "11";
    if ($("#plot-sig-step")) $("#plot-sig-step").value = "1.3";
    if ($("#plot-xrot") && Number($("#plot-xrot").value || 0) === 0) $("#plot-xrot").value = "30";
    changes.push("啟用自動防重疊、圖例移至圖外右側、拉大標題／軸標籤／括號間距並微斜 X 軸");
  }
  if (/海報|poster|大字/.test(low)) {
    $("#plot-title-size").value = "18";
    $("#plot-axis-size").value = "15";
    $("#plot-tick-size").value = "13";
    $("#plot-legend-size").value = "13";
    $("#plot-ann-size").value = "13";
    $("#plot-width").value = "180";
    $("#plot-height").value = "125";
    $("#plot-unit").value = "mm";
    changes.push("套用研討會海報大字級（13–18 pt）與寬版尺寸");
  }
  if (/圖例.*右|右.*圖例|outside.?right/.test(low)) {
    if ($("#plot-show-legend")) $("#plot-show-legend").checked = true;
    if ($("#plot-legend-pos")) $("#plot-legend-pos").value = "outside_right";
    changes.push("圖例移至圖外右側");
  } else if (/圖例.*上|上.*圖例|outside.?top/.test(low)) {
    if ($("#plot-show-legend")) $("#plot-show-legend").checked = true;
    if ($("#plot-legend-pos")) $("#plot-legend-pos").value = "outside_top";
    changes.push("圖例移至圖外上方");
  } else if (/隱藏圖例|拿掉圖例|不要圖例|hide legend/.test(low)) {
    if ($("#plot-show-legend")) $("#plot-show-legend").checked = false;
    changes.push("隱藏圖例");
  } else if (/顯示圖例/.test(low)) {
    if ($("#plot-show-legend")) $("#plot-show-legend").checked = true;
    changes.push("顯示圖例");
  }

  const mRot = cmd.match(/(?:旋轉|斜|rotate|angle)\s*(-?\d+(?:\.\d+)?)/i);
  if (mRot && $("#plot-xrot")) {
    $("#plot-xrot").value = mRot[1];
    changes.push(`X 軸標籤旋轉 ${mRot[1]}°`);
  }

  const mTitleSz = cmd.match(/標題[^\d]{0,6}(\d+(?:\.\d+)?)/);
  if (mTitleSz) {
    $("#plot-title-size").value = mTitleSz[1];
    changes.push(`主標題字級 ${mTitleSz[1]} pt`);
  }
  const mAxisSz = cmd.match(/軸標籤[^\d]{0,6}(\d+(?:\.\d+)?)/);
  if (mAxisSz) {
    $("#plot-axis-size").value = mAxisSz[1];
    changes.push(`軸標籤字級 ${mAxisSz[1]} pt`);
  }
  const mTickSz = cmd.match(/刻度[^\d]{0,6}(\d+(?:\.\d+)?)/);
  if (mTickSz) {
    $("#plot-tick-size").value = mTickSz[1];
    changes.push(`刻度字級 ${mTickSz[1]} pt`);
  }
  if (/字.*放大|放大.*字|字大一點/.test(low) && !/海報/.test(low)) {
    bumpNum("#plot-title-size", 2, 6, 32);
    bumpNum("#plot-axis-size", 1.5, 6, 28);
    bumpNum("#plot-tick-size", 1.5, 5, 24);
    bumpNum("#plot-legend-size", 1.5, 5, 24);
    changes.push("全圖字級放大 +1.5~2 pt");
  } else if (/字.*縮小|縮小.*字|字小一點/.test(low)) {
    bumpNum("#plot-title-size", -1.5, 6, 32);
    bumpNum("#plot-axis-size", -1, 6, 28);
    bumpNum("#plot-tick-size", -1, 5, 24);
    bumpNum("#plot-legend-size", -1, 5, 24);
    changes.push("全圖字級縮小 -1~1.5 pt");
  }

  const mYLim = cmd.match(/y軸?\s*(-?\d+(?:\.\d+)?)\s*(?:到|~|-|至)\s*(-?\d+(?:\.\d+)?)/i);
  if (mYLim) {
    $("#plot-ymin").value = mYLim[1];
    $("#plot-ymax").value = mYLim[2];
    changes.push(`Y 軸範圍 [${mYLim[1]}, ${mYLim[2]}]`);
  }
  const mXLim = cmd.match(/x軸?\s*(-?\d+(?:\.\d+)?)\s*(?:到|~|-|至)\s*(-?\d+(?:\.\d+)?)/i);
  if (mXLim) {
    $("#plot-xmin").value = mXLim[1];
    $("#plot-xmax").value = mXLim[2];
    changes.push(`X 軸範圍 [${mXLim[1]}, ${mXLim[2]}]`);
  }

  if (/精確\s*p|p\s*值|p_value/.test(low)) {
    $("#plot-show-sig").checked = true;
    $("#plot-sig-style").value = "p_value";
    changes.push("顯著標記改為精確 p 值");
  } else if (/星號/.test(low)) {
    $("#plot-show-sig").checked = true;
    $("#plot-sig-style").value = "stars";
    changes.push("顯著標記改為星號");
  }

  if (/透明背景|transparent/.test(low)) {
    $("#plot-transparent").checked = true;
    changes.push("啟用透明背景");
  }
  if (/隱藏散點|不要散點/.test(low)) {
    $("#plot-show-points").checked = false;
    changes.push("隱藏原始散點");
  } else if (/顯示散點/.test(low)) {
    $("#plot-show-points").checked = true;
    changes.push("顯示原始散點");
  }

  const palMap = [
    [/nature|npg/i, "npg", "Nature (NPG)"],
    [/nejm/i, "nejm", "NEJM"],
    [/lancet/i, "lancet", "Lancet"],
    [/jama/i, "jama", "JAMA"],
    [/色盲|okabe/i, "okabe_ito", "Okabe-Ito 色盲友善"],
    [/prism/i, "prism", "Prism Classic"],
    [/怪獸|scare/i, "scare_floor", "Monsters Scare Floor"],
  ];
  for (const [re, id, lbl] of palMap) {
    if (re.test(cmd)) {
      $("#plot-palette").value = id;
      renderPaletteSwatches();
      changes.push(`配色切換為 ${lbl}`);
      break;
    }
  }

  const fb = $("#plot-ai-command-feedback");
  if (!changes.length) {
    if (fb) {
      fb.classList.remove("hidden");
      fb.textContent = "未辨識到具體參數關鍵字，可試試：「避免文字重疊」、「圖例移到圖外右側」、「標題放大到15」、「X軸旋轉35度」、「Y軸0到100」、「改Nature配色」。";
    }
    showToast("請輸入包含字級／旋轉／圖例／間距／配色等關鍵字的指令", true);
    return;
  }

  if (fb) {
    fb.classList.remove("hidden");
    fb.textContent = `✓ 已即時套用：${changes.join("；")}`;
  }
  showToast(`已依指令微調圖表：${changes[0]}`);
  if (state.dataset) renderPlotPreview();
}

function schedulePlotPreview(delayMs = 250) {
  if (!state.dataset) return;
  clearTimeout(state.previewTimer);
  state.previewTimer = setTimeout(renderPlotPreview, delayMs);
}

const LS_REVIEW_PLOTS_PREFIX = "pubstat_review_plots_v1_";
state.lastRenderedPlot = null;

function _reviewPlotsKey(dsId) {
  return `${LS_REVIEW_PLOTS_PREFIX}${dsId || "default"}`;
}

function loadSyncedReviewPlots(dsId) {
  if (!dsId) return [];
  try {
    const raw = localStorage.getItem(_reviewPlotsKey(dsId));
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveSyncedReviewPlots(dsId, plots) {
  if (!dsId) return;
  let list = Array.isArray(plots) ? plots.slice(0, 12) : [];
  while (list.length > 0) {
    try {
      localStorage.setItem(_reviewPlotsKey(dsId), JSON.stringify(list));
      return;
    } catch {
      // Storage quota exceeded: drop oldest figure and retry
      list = list.slice(0, list.length - 1);
    }
  }
}

function buildPlainPlotExplanation(cfg) {
  const ptype = cfg.plot_type || "box_strip";
  const label = PLOT_LABELS[ptype] || ptype;
  const x = cfg.x_col || "—";
  const y = cfg.y_col || "—";
  const hue = cfg.hue_col || "";
  const errMap = { sd: "標準差（SD）", sem: "標準誤（SEM）", ci95: "95% 信賴區間" };
  const errTxt = errMap[cfg.error_bar] || cfg.error_bar || "SD";
  const nRows = state.dataset?.n_rows ?? "—";
  const sigCount = Array.isArray(cfg.significance_annotations) ? cfg.significance_annotations.length : 0;

  let guide = "";
  if (ptype === "box_strip") {
    guide = `本圖以盒鬚圖搭配原始散點呈現不同「${x}」組別在「${y}」上的分布：箱體中央橫線為中位數、箱體上下緣為四分位距（IQR），個別圓點代表每筆觀測值，可同時檢視中心趨勢、離散度與潛在離群值。`;
  } else if (ptype === "violin_box") {
    guide = `本圖以小提琴圖結合內嵌盒鬚圖呈現各「${x}」組別的「${y}」機率密度分布：越寬處代表樣本越集中，可直觀辨識雙峰或偏態分布。`;
  } else if (ptype === "bar_points") {
    guide = `本圖以長條圖呈現各「${x}」組別的「${y}」平均值，誤差棒代表${errTxt}${cfg.show_points ? "，並疊加原始個體資料點以符合期刊資料透明規範" : ""}。`;
  } else if (ptype === "scatter_reg") {
    guide = `本圖以散佈圖與線性迴歸擬合線呈現「${x}」與「${y}」之間的關聯趨勢，陰影區域代表迴歸線的 95% 信賴帶，可同時檢視線性方向與散點離散度。`;
  } else if (ptype === "paired_slope") {
    guide = `本圖以配對斜率圖呈現同一受試者在「${x}」與「${y}」兩次量測間的個體變化軌跡，每條連線代表一位受試者的前後變化方向與幅度。`;
  } else if (ptype === "heatmap") {
    guide = `本圖以相關係數熱圖呈現多個連續變項之間的兩兩相關強度與方向（暖色與冷色分別代表正負相關，數值越接近 ±1 表示相關越強）。`;
  } else if (ptype === "histogram") {
    guide = `本圖以直方圖搭配核密度曲線（KDE）呈現「${x}」的次數分布形態，可快速判讀是否接近鐘形常態分布或呈現左／右偏態。`;
  } else if (ptype === "km_curve") {
    guide = `本圖為 Kaplan-Meier 存活曲線，橫軸為追蹤時間「${x}」、縱軸為累積存活機率，階梯下降代表發生事件（${y}），設限樣本以刻度標記${hue ? `，並依「${hue}」分層比較存活差異` : ""}。`;
  } else if (ptype === "forest_plot") {
    guide = `本圖為 Cox 迴歸森林圖（Forest Plot），橫軸採對數刻度呈現風險比（Hazard Ratio, HR），垂直虛線 HR = 1.0 代表無風險差異；方塊位於虛線右側且 95% CI 未跨越 1.0 表示顯著危險因子，位於左側則為保護因子。`;
  } else {
    guide = `本圖以${label}視覺化呈現「${x}」與「${y}」之間的分布與比較結果。`;
  }

  const extra = [];
  if (hue && ptype !== "km_curve") extra.push(`並依「${hue}」進行分層配色比較`);
  if (sigCount > 0 && cfg.show_significance) extra.push(`圖中已標註 ${sigCount} 組統計顯著性括號（${cfg.sig_style === "p_value" ? "精確 p 值" : "星號標記"}）`);
  const summary = `${guide}${extra.length ? `（${extra.join("；")}）。` : ""}`;

  const titlePart = (cfg.title || "").trim() || `${label}（${x}${y && y !== "—" ? ` vs ${y}` : ""}）`;
  const legend =
    `${titlePart}. ` +
    (ptype === "km_curve"
      ? `Kaplan-Meier survival curves for ${x} (event: ${y}${hue ? `, stratified by ${hue}` : ""}; n = ${nRows}).`
      : ptype === "heatmap"
        ? `Correlation matrix heatmap across continuous variables (n = ${nRows}).`
        : ptype === "histogram"
          ? `Distribution of ${x} shown with histogram and kernel density estimate (n = ${nRows}).`
          : `${label} comparing ${y} across ${x}${hue ? ` stratified by ${hue}` : ""} (n = ${nRows}${ptype === "bar_points" ? `; error bars indicate ${errTxt}` : ""}${sigCount > 0 && cfg.show_significance ? "; brackets denote statistically significant pairwise differences" : ""}).`);

  return { title: titlePart, summary, legend };
}

function updatePlotExplanationUI(cfg) {
  const box = $("#plot-explanation-box");
  if (!box) return;
  const info = buildPlainPlotExplanation(cfg);
  $("#plot-explain-title").textContent = info.title;
  $("#plot-explain-text").textContent = info.summary;
  const legendEl = $("#plot-legend-draft");
  if (legendEl) {
    // Only overwrite if user hasn't manually edited for this exact plot signature
    const sig = `${cfg.plot_type}|${cfg.x_col}|${cfg.y_col}|${cfg.hue_col}|${cfg.title}`;
    if (legendEl.dataset.plotSig !== sig || !legendEl.value.trim()) {
      legendEl.value = info.legend;
      legendEl.dataset.plotSig = sig;
    }
  }
  box.classList.remove("hidden");
  return info;
}

function upsertSyncedReviewPlot(cfg, dataUrl, { forceNew = false } = {}) {
  if (!state.dataset || !dataUrl) return null;
  const dsId = state.dataset.dataset_id;
  const plots = loadSyncedReviewPlots(dsId);
  const info = buildPlainPlotExplanation(cfg);
  const legendText = $("#plot-legend-draft")?.value?.trim() || info.legend;
  const sig = `${cfg.plot_type}|${cfg.x_col || ""}|${cfg.y_col || ""}|${cfg.hue_col || ""}|${(cfg.title || "").trim()}`;
  const now = new Date().toISOString();

  const existingIdx = forceNew ? -1 : plots.findIndex((p) => p.signature === sig);
  const record = {
    plot_id: existingIdx >= 0 ? plots[existingIdx].plot_id : `plt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dataset_id: dsId,
    signature: sig,
    title: info.title,
    plot_type: cfg.plot_type,
    plot_label: PLOT_LABELS[cfg.plot_type] || cfg.plot_type,
    x_col: cfg.x_col || "",
    y_col: cfg.y_col || "",
    hue_col: cfg.hue_col || "",
    summary: info.summary,
    legend: legendText,
    config: { ...cfg, dataset_id: dsId },
    image_data_url: dataUrl,
    timestamp: now,
  };

  if (existingIdx >= 0) {
    plots.splice(existingIdx, 1);
  }
  plots.unshift(record);
  saveSyncedReviewPlots(dsId, plots);
  state.lastRenderedPlot = record;
  if (state.activeTab === "review") {
    renderReviewPlotsGallery(dsId);
  }
  return record;
}

function applyPlotConfigToForm(cfg) {
  if (!cfg) return;
  const setVal = (sel, v) => {
    const el = $(sel);
    if (el && v !== undefined && v !== null) el.value = String(v);
  };
  setVal("#plot-type", cfg.plot_type);
  if (typeof updatePlotColumnVisibility === "function") updatePlotColumnVisibility();
  setVal("#plot-x-col", cfg.x_col || "");
  setVal("#plot-y-col", cfg.y_col || "");
  setVal("#plot-hue-col", cfg.hue_col || "");
  setVal("#plot-title", cfg.title || "");
  setVal("#plot-xlabel", cfg.xlabel || "");
  setVal("#plot-ylabel", cfg.ylabel || "");
  setVal("#plot-legend-title", cfg.legend_title || "");
  setVal("#plot-palette", cfg.palette || "npg");
  setVal("#plot-font", cfg.font_family || "Arial");
  setVal("#plot-width", cfg.width ?? 120);
  setVal("#plot-height", cfg.height ?? 85);
  setVal("#plot-size-unit", cfg.size_unit || "mm");
  setVal("#plot-dpi", cfg.dpi ?? 300);
  setVal("#plot-error-bar", cfg.error_bar || "sd");
  setVal("#plot-legend-position", cfg.legend_position || "auto");
  if ($("#plot-show-points") && cfg.show_points !== undefined) $("#plot-show-points").checked = Boolean(cfg.show_points);
  if ($("#plot-show-sig") && cfg.show_significance !== undefined) $("#plot-show-sig").checked = Boolean(cfg.show_significance);
}

async function renderPlotPreview() {
  if (!state.dataset) return;
  const canvas = $("#plot-canvas");
  const cfg = collectPlotConfig("png");

  try {
    const res = await apiJson("/api/plot/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const dataUrl = `data:${res.media_type};base64,${res.image_base64}`;
    canvas.innerHTML = `<img src="${dataUrl}" alt="Publication Seaborn Preview" />`;
    updatePlotExplanationUI(cfg);
    upsertSyncedReviewPlot(cfg, dataUrl, { forceNew: false });
  } catch (err) {
    canvas.innerHTML = `<div class="banner banner-danger" style="max-width:480px;">${esc(err.message)}</div>`;
  }
}

async function downloadPlot(format) {
  if (!state.dataset) return;
  const cfg = collectPlotConfig(format);
  try {
    showToast(`正在輸出 ${format.toUpperCase()} 出版級檔案...`);
    const resp = await fetch("/api/plot/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      throw new Error(errData.detail || `匯出失敗 (${resp.status})`);
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pubstat_${cfg.plot_type}_${cfg.width}x${cfg.height}${cfg.size_unit}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    loadServerHistory();
    setEnergyLevel(100, { surge: true });
    showToast(`⚡ 已匯出出版級 ${format.toUpperCase()} 圖檔！研究能量罐滿載 100%！`);
  } catch (err) {
    showToast(err.message, true);
  }
}

/* =========================================================================
 * Stage 04 & 05: Dataset Analysis Review Hub (資料檢視區) & Editable Report Studio (分析報告區)
 * ========================================================================= */

const LS_REPORT_PREFIX = "pubstat_report_draft_v1_";
state.reviewDatasetId = null;
state.reviewCategory = "all";
state.reviewOperations = [];
state.reviewDetailOp = null;
state.reportDraft = null;

function _reportKey(dsId) {
  return `${LS_REPORT_PREFIX}${dsId || "default"}`;
}

function createDefaultReportDraft(ds) {
  const today = new Date().toISOString().slice(0, 10);
  const fname = ds?.filename || "研究資料集";
  const rep = ds?.missing_report || {};
  const hc = ds?.health_check || {};
  const cleanNote =
    `本研究使用資料集「${fname}」（原始 ${ds?.raw_n_rows || ds?.n_rows || 0} 筆 × ${ds?.raw_n_cols || ds?.n_cols || 0} 欄，資料完整度 ${hc.completeness_pct ?? "—"}%，品質評級：${hc.quality_grade || "—"}；現行納入分析有效樣本 n = ${ds?.n_rows || 0} × ${ds?.n_cols || 0} 變項）。` +
    (rep.cols_removed > 0 ? `已自訂剔除 ${rep.cols_removed} 個欄目（${(rep.dropped_columns || []).join("、")}）。` : "") +
    (rep.rows_removed > 0 ? `依「${rep.strategy_label || rep.strategy}」共排除 ${rep.rows_removed} 列。` : `缺失值處置採用：${rep.strategy_label || "成對排除"}。`);
  return {
    dataset_id: ds?.dataset_id || "",
    template: "academic_full",
    title: `${fname.replace(/\.[^.]+$/, "")}｜生物統計分析報告`,
    subtitle: "PubStat Studio 出版級生統檢定與視覺化彙整報告",
    author: "PubStat Studio 研究團隊",
    date: today,
    highlights: "• 請點擊上方「＋ 匯入本資料集全部檢定與作圖」或「✨ 一鍵套用學術報告草稿」，系統將自動彙整本次分析之核心統計結論，您亦可隨時自由增修。",
    background: cleanNote,
    include_health_table: true,
    methods: "所有統計運算對標 SPSS、GraphPad Prism 與 R 規範，雙尾顯著水準設定為 α = 0.05。母數檢定皆附帶常態性（Shapiro-Wilk）與變異數同質性（Levene）前設檢核；所有圖表由 Seaborn / Matplotlib 以 300+ DPI 出版標準產出並保留可編輯向量字元（svg.fonttype = 'none'）。",
    conclusion: "請在此撰寫綜合討論、關鍵統計發現、研究限制與臨床／實務意涵。",
    sections: [],
  };
}

function loadReportDraftForDataset(ds) {
  if (!ds) return null;
  const fresh = createDefaultReportDraft(ds);
  try {
    const raw = localStorage.getItem(_reportKey(ds.dataset_id));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.sections)) {
        state.reportDraft = { ...fresh, ...parsed };
        return state.reportDraft;
      }
    }
  } catch {
    /* ignore storage error */
  }
  state.reportDraft = fresh;
  return fresh;
}

function saveReportDraft() {
  if (!state.reportDraft || !state.dataset) return;
  try {
    localStorage.setItem(_reportKey(state.dataset.dataset_id), JSON.stringify(state.reportDraft));
  } catch {
    /* ignore quota errors */
  }
}

function buildCompactTableHtmlFromSnapshot(res) {
  if (!res || !res.results) return "";
  const t = res.test_type;
  const r = res.results;

  if (t === "kaplan_meier") {
    const rows = (r.groups || [])
      .map(
        (g) => `<tr><td><strong>${esc(g.group)}</strong></td><td class="num">${g.n}</td><td class="num">${g.events}</td><td class="num">${g.censored}</td><td class="num">${g.median_survival !== null ? fmtNum(g.median_survival, 2) : "NR"}</td><td class="num">${fmtNum(g.rmst, 2)}</td></tr>`
      )
      .join("");
    return `<table><thead><tr><th>組別</th><th class="num">n</th><th class="num">事件</th><th class="num">設限</th><th class="num">中位存活</th><th class="num">RMST</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "univariate_cox") {
    const rows = (r.rows || [])
      .map(
        (c) => `<tr><td><strong>${esc(c.covariate)}</strong></td><td class="num">${c.n} (${c.events})</td><td class="num">${fmtNum(c.hazard_ratio, 4)}</td><td class="num">[${fmtNum(c.hr_ci_low, 3)}, ${fmtNum(c.hr_ci_high, 3)}]</td><td class="num">${esc(c.p_formatted)} ${esc(c.stars)}</td></tr>`
      )
      .join("");
    return `<table><thead><tr><th>預測變項</th><th class="num">n (事件)</th><th class="num">HR</th><th class="num">95% CI</th><th class="num">p 值</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "cox_ph") {
    const rows = (r.coefficients || [])
      .map(
        (c) => `<tr><td><strong>${esc(c.covariate)}</strong></td><td class="num">${fmtNum(c.beta, 4)}</td><td class="num">${fmtNum(c.hazard_ratio, 4)}</td><td class="num">[${fmtNum(c.hr_ci_low, 3)}, ${fmtNum(c.hr_ci_high, 3)}]</td><td class="num">${esc(c.p_formatted)} ${esc(c.stars)}</td></tr>`
      )
      .join("");
    return `<table><thead><tr><th>共變數</th><th class="num">β</th><th class="num">HR</th><th class="num">95% CI</th><th class="num">p 值</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "table1" && Array.isArray(r.rows)) {
    const grps = r.groups || [];
    const ths = grps.map((g) => `<th class="num">${esc(g)}</th>`).join("");
    const rows = r.rows
      .map(
        (row) => `<tr><td>${esc(row.label)}</td><td class="num">${esc(row.overall)}</td>${grps.map((g) => `<td class="num">${esc(row.by_group?.[g] ?? "—")}</td>`).join("")}<td class="num">${esc(row.p_formatted || "—")}</td></tr>`
      )
      .join("");
    return `<table><thead><tr><th>變項</th><th class="num">全體</th>${ths}<th class="num">p 值</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "ttest_ind" || t === "mann_whitney") {
    const primary = t === "ttest_ind" ? (r.welch || r.student || r) : r;
    const statLbl = t === "ttest_ind" ? `t = ${fmtNum(primary.t_stat ?? primary.statistic, 4)}` : `U = ${fmtNum(primary.u_stat ?? primary.statistic, 2)}`;
    return `<table><thead><tr><th>檢定方法</th><th class="num">統計量</th><th class="num">p 值</th><th class="num">效應量</th></tr></thead><tbody><tr><td>${esc(res.test_name)}</td><td class="num">${statLbl}</td><td class="num">${esc(primary.p_formatted || fmtNum(primary.p_value, 4))}</td><td class="num">${fmtNum(primary.cohens_d ?? primary.rank_biserial_r ?? primary.hedges_g, 3)}</td></tr></tbody></table>`;
  }
  if (t === "oneway_anova" && r.anova_table) {
    const rows = r.anova_table
      .map((row) => `<tr><td>${esc(row.source)}</td><td class="num">${fmtNum(row.ss, 3)}</td><td class="num">${fmtNum(row.df, 0)}</td><td class="num">${row.F !== null ? fmtNum(row.F, 4) : "—"}</td><td class="num">${esc(row.p_formatted || "—")}</td></tr>`)
      .join("");
    return `<table><thead><tr><th>來源</th><th class="num">SS</th><th class="num">df</th><th class="num">F</th><th class="num">p 值</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "ancova" && r.ancova_table) {
    const rows = r.ancova_table
      .map((row) => `<tr><td>${esc(row.source)}</td><td class="num">${fmtNum(row.ss, 3)}</td><td class="num">${fmtNum(row.df, 0)}</td><td class="num">${row.F !== null ? fmtNum(row.F, 4) : "—"}</td><td class="num">${esc(row.p_formatted || "—")}</td><td class="num">${row.partial_eta_sq !== null ? fmtNum(row.partial_eta_sq, 4) : "—"}</td></tr>`)
      .join("");
    return `<table><thead><tr><th>來源</th><th class="num">Type III SS</th><th class="num">df</th><th class="num">F</th><th class="num">p 值</th><th class="num">partial η²</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "rm_anova" && r.rm_table) {
    const rows = r.rm_table
      .map((row) => `<tr><td>${esc(row.correction)}</td><td class="num">${fmtNum(row.df1, 2)}</td><td class="num">${row.F !== null ? fmtNum(row.F, 4) : "—"}</td><td class="num">${esc(row.p_formatted || "—")}</td><td class="num">${row.partial_eta_sq !== null ? fmtNum(row.partial_eta_sq, 4) : "—"}</td></tr>`)
      .join("");
    return `<table><thead><tr><th>校正方法</th><th class="num">df1</th><th class="num">F</th><th class="num">p 值</th><th class="num">partial η²</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (t === "normality_test" && Array.isArray(r.rows)) {
    const rows = r.rows
      .map((row) => `<tr><td>${esc(row.variable)} (${esc(row.group)})</td><td class="num">${row.n}</td><td class="num">${fmtNum(row.shapiro_w, 4)}</td><td class="num">${esc(row.shapiro_p_fmt)}</td><td>${esc(row.verdict)}</td></tr>`)
      .join("");
    return `<table><thead><tr><th>變項 (組別)</th><th class="num">n</th><th class="num">Shapiro W</th><th class="num">p 值</th><th>判定</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  return "";
}

function addCustomStatsResultToReport(res, narrativeText, tablesHtml) {
  if (!state.dataset) {
    showToast("請先匯入資料集", true);
    return;
  }
  const draft = loadReportDraftForDataset(state.dataset);
  const opId = res.operation_id || `stats_${Date.now()}`;
  const existing = draft.sections.find((s) => s.source_op_id === opId);
  if (existing) {
    existing.narrative = narrativeText || res.summary_text || "";
    if (tablesHtml) existing.table_html = tablesHtml;
  } else {
    draft.sections.push({
      id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: "stats",
      source_op_id: opId,
      test_type: res.test_type,
      title: res.test_name || TEST_LABELS[res.test_type] || "統計分析結果",
      narrative: narrativeText || res.summary_text || "",
      table_html: tablesHtml || buildCompactTableHtmlFromSnapshot(res),
      include_table: true,
      image_data_url: null,
    });
  }
  saveReportDraft();
  showToast(`已加入分析報告區：「${res.test_name || res.test_type}」`);
  if (state.activeTab === "report") renderReportStudio();
  if (state.activeTab === "review") renderReviewOperationsGrid();
}

function addSyncedPlotRecordToReport(plotRec) {
  if (!state.dataset || !plotRec) {
    showToast("請先匯入資料集並產出圖表", true);
    return;
  }
  const draft = loadReportDraftForDataset(state.dataset);
  const existing = draft.sections.find((s) => s.source_plot_id === plotRec.plot_id);
  const narrative = plotRec.legend || plotRec.summary || `圖表類型：${plotRec.plot_label}；X 軸：${plotRec.x_col || "—"}，Y 軸：${plotRec.y_col || "—"}。`;
  if (existing) {
    existing.title = plotRec.title;
    existing.narrative = narrative;
    existing.image_data_url = plotRec.image_data_url;
  } else {
    draft.sections.push({
      id: `fig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: "figure",
      source_op_id: null,
      source_plot_id: plotRec.plot_id,
      title: plotRec.title,
      narrative,
      table_html: "",
      include_table: false,
      image_data_url: plotRec.image_data_url,
    });
  }
  saveReportDraft();
  showToast(`已將圖表「${plotRec.title}」加入分析報告區！`);
  if (state.activeTab === "report") renderReportStudio();
  if (state.activeTab === "review") renderReviewPlotsGallery(state.reviewDatasetId || state.dataset.dataset_id);
}

function addCurrentPlotToReport() {
  if (!state.dataset) {
    showToast("請先匯入資料集並產出圖表", true);
    return;
  }
  const imgEl = $("#plot-canvas img");
  if (!imgEl || !imgEl.src) {
    showToast("請先於右側預覽區產出圖表後再加入報告", true);
    return;
  }
  const cfg = collectPlotConfig("png");
  const rec = upsertSyncedReviewPlot(cfg, imgEl.src, { forceNew: false });
  if (rec) addSyncedPlotRecordToReport(rec);
}

async function addOperationByIdToReport(dsId, opId) {
  try {
    const detail = await apiJson(`/api/history/operations/${encodeURIComponent(dsId)}/${encodeURIComponent(opId)}`);
    if (!state.dataset || state.dataset.dataset_id !== dsId) {
      await restoreHistoricalDataset(dsId, { silent: true });
    }
    const snap = detail.result_snapshot;
    if (snap) {
      addCustomStatsResultToReport(
        { ...snap, operation_id: opId },
        snap.summary_text || detail.summary || "",
        buildCompactTableHtmlFromSnapshot(snap)
      );
    } else {
      const draft = loadReportDraftForDataset(state.dataset);
      if (!draft.sections.some((s) => s.source_op_id === opId)) {
        draft.sections.push({
          id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: detail.category || "note",
          source_op_id: opId,
          title: detail.title || "分析紀錄",
          narrative: detail.summary || "",
          table_html: "",
          include_table: false,
          image_data_url: null,
        });
        saveReportDraft();
      }
      showToast(`已加入分析報告區：「${detail.title}」`);
    }
    renderReviewOperationsGrid();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadReviewHub() {
  const dsSelect = $("#review-dataset-select");
  if (dsSelect && state.historicalDatasets.length) {
    const activeId = state.reviewDatasetId || state.dataset?.dataset_id || state.historicalDatasets[0].dataset_id;
    state.reviewDatasetId = activeId;
    dsSelect.innerHTML = state.historicalDatasets
      .map((d) => `<option value="${esc(d.dataset_id)}" ${d.dataset_id === activeId ? "selected" : ""}>${esc(d.filename)} (n=${d.n_rows})</option>`)
      .join("");
  }

  const targetDsId = state.reviewDatasetId || state.dataset?.dataset_id;
  if (!targetDsId) {
    $("#review-no-data")?.classList.remove("hidden");
    $("#review-workspace")?.classList.add("hidden");
    return;
  }

  $("#review-no-data")?.classList.add("hidden");
  $("#review-workspace")?.classList.remove("hidden");

  try {
    const res = await apiJson(`/api/history/operations?dataset_id=${encodeURIComponent(targetDsId)}&limit=100`);
    state.reviewOperations = res.operations || [];
    const statsCount = state.reviewOperations.filter((o) => o.category === "stats").length;
    const syncedPlots = loadSyncedReviewPlots(targetDsId);
    const plotCount = syncedPlots.length;
    const badge = $("#nav-review-badge");
    if (badge) {
      badge.textContent = String(statsCount + plotCount);
      badge.classList.toggle("hidden", statsCount + plotCount === 0);
    }

    const dsMeta =
      state.historicalDatasets.find((d) => d.dataset_id === targetDsId) ||
      (state.dataset?.dataset_id === targetDsId ? state.dataset : null);
    const draft = state.dataset?.dataset_id === targetDsId ? loadReportDraftForDataset(state.dataset) : null;
    const inReportCnt = draft ? draft.sections.length : 0;

    const metricsEl = $("#review-dataset-metrics");
    if (metricsEl && dsMeta) {
      metricsEl.innerHTML = `
        <div class="metric-box"><div class="metric-label">現行檢視資料集</div><div class="metric-value" style="font-size:0.95rem;">${esc(dsMeta.filename)}</div></div>
        <div class="metric-box"><div class="metric-label">樣本數 × 變項數</div><div class="metric-value">${dsMeta.n_rows} × ${dsMeta.n_cols}</div></div>
        <div class="metric-box"><div class="metric-label">本資料集統計檢定數</div><div class="metric-value" style="color:var(--mi-teal);">${statsCount}</div></div>
        <div class="metric-box"><div class="metric-label">同步保留作圖 / 已納入報告</div><div class="metric-value">${plotCount} / <span style="color:var(--mi-gold-deep);">${inReportCnt}</span></div></div>
      `;
    }
    renderReviewPlotsGallery(targetDsId);
    renderReviewOperationsGrid();
  } catch (err) {
    showToast("無法載入資料檢視區：" + err.message, true);
  }
}

function renderReviewPlotsGallery(dsId) {
  const grid = $("#review-plots-grid");
  const countBadge = $("#review-plots-count-badge");
  if (!grid) return;
  const plots = loadSyncedReviewPlots(dsId);
  if (countBadge) countBadge.textContent = `${plots.length} 張`;

  const inReportPlotSet = new Set((state.reportDraft?.sections || []).map((s) => s.source_plot_id).filter(Boolean));
  if (!plots.length) {
    grid.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:1.2rem; color:var(--ink-light); font-size:0.85rem;">尚無同步作圖；前往「期刊繪圖室」產出任何圖表後，系統將自動同步保留於此畫廊。</div>`;
    return;
  }

  grid.innerHTML = plots
    .map((p) => {
      const inRep = inReportPlotSet.has(p.plot_id);
      return `
        <div class="review-plot-card ${inRep ? "in-report" : ""}">
          <div class="review-plot-thumb">
            <img src="${p.image_data_url}" alt="${esc(p.title)}" />
          </div>
          <div class="review-plot-body">
            <div class="review-plot-title">${esc(p.title)}</div>
            <div class="review-plot-meta">
              <span class="badge badge-teal">${esc(p.plot_label)}</span>
              <span>${esc(p.x_col || "—")}${p.y_col ? ` vs ${esc(p.y_col)}` : ""}</span>
              <span>${esc(fmtTimestamp(p.timestamp))}</span>
              ${inRep ? `<span class="badge badge-gold">已納入報告</span>` : ""}
            </div>
            <div class="review-plot-caption">${esc(p.summary || p.legend || "")}</div>
            <div class="review-plot-actions">
              <button type="button" class="btn ${inRep ? "btn-secondary" : "btn-gold"} btn-xs js-rplot-add-rep" data-plot-id="${esc(p.plot_id)}">${inRep ? "更新至報告" : "＋ 納入分析報告"}</button>
              <button type="button" class="btn btn-teal btn-xs js-rplot-reopen" data-plot-id="${esc(p.plot_id)}">帶回繪圖室</button>
              <button type="button" class="btn btn-secondary btn-xs js-rplot-dl" data-plot-id="${esc(p.plot_id)}">下載 PNG</button>
              <button type="button" class="btn btn-secondary btn-xs js-rplot-del" data-plot-id="${esc(p.plot_id)}" style="color:var(--danger-red);">移除</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  $$(".js-rplot-add-rep").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const rec = plots.find((x) => x.plot_id === btn.dataset.plotId);
      if (!rec) return;
      if (!state.dataset || state.dataset.dataset_id !== dsId) {
        await restoreHistoricalDataset(dsId, { silent: true });
      }
      addSyncedPlotRecordToReport(rec);
    });
  });

  $$(".js-rplot-reopen").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const rec = plots.find((x) => x.plot_id === btn.dataset.plotId);
      if (!rec) return;
      if (!state.dataset || state.dataset.dataset_id !== dsId) {
        await restoreHistoricalDataset(dsId, { silent: true });
      }
      applyPlotConfigToForm(rec.config);
      if ($("#plot-legend-draft") && rec.legend) $("#plot-legend-draft").value = rec.legend;
      switchTab("plot");
      await renderPlotPreview();
      showToast(`已將圖表「${rec.title}」帶回期刊繪圖室`);
    });
  });

  $$(".js-rplot-dl").forEach((btn) => {
    btn.addEventListener("click", () => {
      const rec = plots.find((x) => x.plot_id === btn.dataset.plotId);
      if (!rec) return;
      const a = document.createElement("a");
      a.href = rec.image_data_url;
      a.download = `${(rec.title || "pubstat_plot").replace(/[\\/:*?"<>|]/g, "_").slice(0, 48)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  });

  $$(".js-rplot-del").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = plots.filter((x) => x.plot_id !== btn.dataset.plotId);
      saveSyncedReviewPlots(dsId, next);
      renderReviewPlotsGallery(dsId);
      showToast("已從資料檢視區移除該作圖紀錄");
    });
  });
}

function renderReviewOperationsGrid() {
  const grid = $("#review-operations-grid");
  if (!grid) return;
  const cat = state.reviewCategory || "all";
  const ops = cat === "all" ? state.reviewOperations : state.reviewOperations.filter((o) => o.category === cat);
  const inReportSet = new Set((state.reportDraft?.sections || []).map((s) => s.source_op_id).filter(Boolean));

  if (!ops.length) {
    grid.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:1.4rem; color:var(--ink-light); font-size:0.86rem;">此資料集尚無符合條件之分析紀錄；請至「統計推論站」執行檢定後，所有結果皆會自動彙整至此區。</div>`;
    return;
  }

  grid.innerHTML = ops
    .map((op) => {
      const meta = OP_CATEGORY_META[op.category] || { label: op.category, badge: "badge-slate" };
      const inRep = inReportSet.has(op.operation_id);
      return `
        <div class="review-op-card ${inRep ? "in-report" : ""}">
          <div class="review-op-head">
            <span class="review-op-title">${esc(op.title)}</span>
            <span class="badge ${meta.badge}">${meta.label}</span>
          </div>
          <div class="review-op-meta">
            <span>時間：${esc(fmtTimestamp(op.timestamp))}</span>
            ${inRep ? `<span class="badge badge-gold">已納入報告</span>` : ""}
          </div>
          <div class="review-op-summary">${esc(op.summary || "（無摘要說明）")}</div>
          <div class="review-op-actions">
            ${op.category === "stats" ? `<button type="button" class="btn btn-teal btn-xs js-review-inspect" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}">檢視報表</button>` : ""}
            <button type="button" class="btn ${inRep ? "btn-secondary" : "btn-gold"} btn-xs js-review-add-rep" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}">${inRep ? "更新至報告" : "＋ 納入分析報告"}</button>
            ${op.category === "stats" || op.category === "plot" ? `<button type="button" class="btn btn-secondary btn-xs js-review-reopen" data-ds-id="${esc(op.dataset_id)}" data-op-id="${esc(op.operation_id)}">帶回工作站</button>` : ""}
          </div>
        </div>
      `;
    })
    .join("");

  $$(".js-review-inspect").forEach((btn) => {
    btn.addEventListener("click", () => openReviewDetail(btn.dataset.dsId, btn.dataset.opId));
  });
  $$(".js-review-add-rep").forEach((btn) => {
    btn.addEventListener("click", () => addOperationByIdToReport(btn.dataset.dsId, btn.dataset.opId));
  });
  $$(".js-review-reopen").forEach((btn) => {
    btn.addEventListener("click", () => restoreHistoricalOperation(btn.dataset.dsId, btn.dataset.opId));
  });
}

async function openReviewDetail(dsId, opId) {
  try {
    const detail = await apiJson(`/api/history/operations/${encodeURIComponent(dsId)}/${encodeURIComponent(opId)}`);
    state.reviewDetailOp = detail;
    const card = $("#review-detail-card");
    $("#review-detail-title").textContent = detail.title || "檢定報表詳情";
    $("#review-detail-meta").textContent = `${detail.filename} · ${fmtTimestamp(detail.timestamp)}`;
    const snap = detail.result_snapshot;
    const tbl = snap ? buildCompactTableHtmlFromSnapshot(snap) : "";
    $("#review-detail-body").innerHTML = `
      <div class="banner banner-info" style="margin-bottom:0.8rem;"><strong>APA 結果摘要：</strong>${esc(snap?.summary_text || detail.summary || "")}</div>
      ${snap?.method_details ? `<p style="font-size:0.83rem; color:var(--ink-muted); margin-bottom:0.8rem;"><strong>方法說明：</strong>${esc(snap.method_details)}</p>` : ""}
      ${tbl ? `<div class="table-wrap">${tbl}</div>` : `<div style="font-size:0.82rem; color:var(--ink-light);">此項目可點擊「帶回統計推論站」檢視完整細部報表。</div>`}
    `;
    card?.classList.remove("hidden");
    card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderReportStudio() {
  if (!state.dataset) {
    $("#report-no-data")?.classList.remove("hidden");
    $("#report-workspace")?.classList.add("hidden");
    return;
  }
  $("#report-no-data")?.classList.add("hidden");
  $("#report-workspace")?.classList.remove("hidden");

  const draft = loadReportDraftForDataset(state.dataset);
  if ($("#report-template-select")) $("#report-template-select").value = draft.template || "academic_full";
  if ($("#report-subtitle-input")) $("#report-subtitle-input").value = draft.subtitle || "";
  $("#report-title-input").value = draft.title || "";
  $("#report-author-input").value = draft.author || "";
  $("#report-date-input").value = draft.date || "";
  if ($("#report-highlights-input")) $("#report-highlights-input").value = draft.highlights || "";
  $("#report-background-input").value = draft.background || "";
  if ($("#report-include-health-table")) $("#report-include-health-table").checked = draft.include_health_table !== false;
  $("#report-methods-input").value = draft.methods || "";
  $("#report-conclusion-input").value = draft.conclusion || "";

  renderReportSectionsEditor();
  renderReportLivePreview();
}

function renderReportSectionsEditor() {
  const wrap = $("#report-sections-editor");
  const draft = state.reportDraft;
  if (!wrap || !draft) return;

  if (!draft.sections.length) {
    wrap.innerHTML = `<div class="history-empty">尚未納入任何統計分析或圖表區塊。請點擊上方「＋ 匯入本資料集全部檢定」、至「資料檢視區」勾選，或點「＋ 新增自訂段落」。</div>`;
    return;
  }

  wrap.innerHTML = draft.sections
    .map(
      (sec, idx) => `
      <div class="report-section-card" data-sec-idx="${idx}">
        <div class="report-sec-toolbar">
          <strong style="font-size:0.84rem; color:var(--steel-dark);">區塊 ${idx + 1}（${sec.kind === "figure" ? "附圖" : sec.kind === "note" ? "自訂段落" : "統計分析"}）</strong>
          <div class="report-sec-controls">
            ${sec.table_html ? `<label class="checkbox-row" style="font-size:0.75rem;"><input type="checkbox" class="js-rp-toggle-tbl" data-idx="${idx}" ${sec.include_table ? "checked" : ""} /> 顯示表格</label>` : ""}
            <button type="button" class="btn btn-secondary btn-xs js-rp-move" data-idx="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>▲</button>
            <button type="button" class="btn btn-secondary btn-xs js-rp-move" data-idx="${idx}" data-dir="1" ${idx === draft.sections.length - 1 ? "disabled" : ""}>▼</button>
            <button type="button" class="btn btn-secondary btn-xs js-rp-del" data-idx="${idx}" style="color:var(--danger-red);">刪除</button>
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0.45rem;">
          <input type="text" class="js-rp-title" data-idx="${idx}" value="${esc(sec.title)}" placeholder="小節標題" />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <textarea class="js-rp-text" data-idx="${idx}" rows="3" placeholder="編輯此小節解讀文字...">${esc(sec.narrative)}</textarea>
        </div>
      </div>`
    )
    .join("");

  $$(".js-rp-title").forEach((inp) => {
    inp.addEventListener("input", () => {
      draft.sections[Number(inp.dataset.idx)].title = inp.value;
      saveReportDraft();
      renderReportLivePreview();
    });
  });
  $$(".js-rp-text").forEach((ta) => {
    ta.addEventListener("input", () => {
      draft.sections[Number(ta.dataset.idx)].narrative = ta.value;
      saveReportDraft();
      renderReportLivePreview();
    });
  });
  $$(".js-rp-toggle-tbl").forEach((cb) => {
    cb.addEventListener("change", () => {
      draft.sections[Number(cb.dataset.idx)].include_table = cb.checked;
      saveReportDraft();
      renderReportLivePreview();
    });
  });
  $$(".js-rp-move").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.idx);
      const j = i + Number(btn.dataset.dir);
      if (j < 0 || j >= draft.sections.length) return;
      [draft.sections[i], draft.sections[j]] = [draft.sections[j], draft.sections[i]];
      saveReportDraft();
      renderReportSectionsEditor();
      renderReportLivePreview();
    });
  });
  $$(".js-rp-del").forEach((btn) => {
    btn.addEventListener("click", () => {
      draft.sections.splice(Number(btn.dataset.idx), 1);
      saveReportDraft();
      renderReportSectionsEditor();
      renderReportLivePreview();
    });
  });
}

function buildDataHealthAuditTableHtml() {
  const ds = state.dataset;
  if (!ds) return "";
  const hc = ds.health_check || {};
  const rep = ds.missing_report || {};
  return `
    <div class="rp-table-caption">Table 0. 資料健檢與缺失值清理透明摘要表（Data Quality &amp; Missingness Audit）</div>
    <table>
      <thead><tr><th>檢核項目</th><th class="num">數值／處置紀錄</th></tr></thead>
      <tbody>
        <tr><td>原始資料規模（列 × 欄）</td><td class="num">${ds.raw_n_rows ?? ds.n_rows} × ${ds.raw_n_cols ?? ds.n_cols}</td></tr>
        <tr><td>現行納入分析規模（列 × 欄）</td><td class="num">${ds.n_rows} × ${ds.n_cols}</td></tr>
        <tr><td>原始資料完整度 / 品質評級</td><td class="num">${hc.completeness_pct ?? "—"}%（${esc(hc.quality_grade || "—")}）</td></tr>
        <tr><td>完整列 / 含缺失值列 / 重複列</td><td class="num">${hc.complete_rows ?? "—"} / ${hc.incomplete_rows ?? "—"} / ${hc.duplicate_rows ?? 0}</td></tr>
        <tr><td>缺失值處置策略</td><td class="num">${esc(rep.strategy_label || rep.strategy || "成對排除")}</td></tr>
        <tr><td>已排除列數 / 已填補儲存格數</td><td class="num">${rep.rows_removed ?? 0} 列 / ${rep.total_imputed_cells ?? 0} 格</td></tr>
      </tbody>
    </table>
  `;
}

function buildReportInnerHtml(draft) {
  const tpl = draft.template || "academic_full";
  let tblNum = 0;
  let figNum = 0;

  const sectionsHtml = (draft.sections || [])
    .map((sec, idx) => {
      let tbl = "";
      if (sec.include_table && sec.table_html) {
        tblNum += 1;
        tbl = `<div class="rp-table-caption">Table ${tblNum}. ${esc(sec.title)}</div>${sec.table_html}`;
      }
      let fig = "";
      if (sec.image_data_url) {
        figNum += 1;
        fig = `<div class="rp-figure"><img src="${sec.image_data_url}" alt="${esc(sec.title)}" /><div class="rp-fig-caption"><strong>Figure ${figNum}. ${esc(sec.title)}.</strong> ${esc(sec.narrative || "")}</div></div>`;
      }
      const prose = sec.image_data_url ? "" : `<p>${esc(sec.narrative)}</p>`;
      const secPrefix = tpl === "freeform" ? `${idx + 1}.` : tpl === "clinical_brief" ? `2.${idx + 1}` : `3.${idx + 1}`;
      return `<h3>${secPrefix} ${esc(sec.title)}</h3>${prose}${tbl}${fig}`;
    })
    .join("\n");

  const coverHtml = `
    <div class="rp-cover">
      <h1>${esc(draft.title || "生物統計分析報告")}</h1>
      ${draft.subtitle ? `<div class="rp-subtitle">${esc(draft.subtitle)}</div>` : ""}
      <div class="rp-meta">作者／單位：${esc(draft.author || "—")} ｜ 日期：${esc(draft.date || "—")} ｜ 資料集：${esc(state.dataset?.filename || "—")}</div>
    </div>
  `;

  const highlightsHtml = draft.highlights
    ? `<div class="rp-callout"><div class="rp-callout-title">EXECUTIVE SUMMARY · 重點結論摘要</div><p style="margin:0;">${esc(draft.highlights)}</p></div>`
    : "";

  const healthTblHtml = draft.include_health_table !== false ? buildDataHealthAuditTableHtml() : "";

  if (tpl === "freeform") {
    return `
      ${coverHtml}
      ${highlightsHtml}
      ${draft.background ? `<h2>背景與資料說明</h2><p>${esc(draft.background)}</p>` : ""}
      ${healthTblHtml}
      ${draft.methods ? `<h2>統計方法</h2><p>${esc(draft.methods)}</p>` : ""}
      ${sectionsHtml || "<p style='color:#6b7280;'>（尚未納入任何分析結果區塊）</p>"}
      ${draft.conclusion ? `<h2>結論</h2><p>${esc(draft.conclusion)}</p>` : ""}
    `;
  }

  if (tpl === "clinical_brief") {
    return `
      ${coverHtml}
      ${highlightsHtml}
      <h2>1. 資料概況與統計方法</h2>
      <p>${esc(draft.background || "")}</p>
      <p>${esc(draft.methods || "")}</p>
      ${healthTblHtml}
      <h2>2. 關鍵分析結果與圖表</h2>
      ${sectionsHtml || "<p style='color:#6b7280;'>（尚未納入任何分析結果或圖表區塊）</p>"}
      <h2>3. 臨床判讀與後續建議</h2>
      <p>${esc(draft.conclusion || "")}</p>
    `;
  }

  return `
    ${coverHtml}
    ${highlightsHtml}
    <h2>1. 研究背景、資料來源與遺漏值清理（Background &amp; Data Audit）</h2>
    <p>${esc(draft.background || "")}</p>
    ${healthTblHtml}
    <h2>2. 統計分析方法（Statistical Methods）</h2>
    <p>${esc(draft.methods || "")}</p>
    <h2>3. 統計分析結果與出版級圖表（Results &amp; Figures）</h2>
    ${sectionsHtml || "<p style='color:#6b7280;'>（尚未納入任何分析結果區塊，可點擊「＋ 匯入本資料集全部檢定與作圖」）</p>"}
    <h2>4. 綜合討論、研究限制與結論（Discussion &amp; Conclusion）</h2>
    <p>${esc(draft.conclusion || "")}</p>
  `;
}

function renderReportLivePreview() {
  const preview = $("#report-live-preview");
  if (!preview || !state.reportDraft) return;
  preview.innerHTML = buildReportInnerHtml(state.reportDraft);
}

function buildStandaloneReportHtml(draft) {
  return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><title>${esc(draft.title || "PubStat Report")}</title>
<style>
body{font-family:"Microsoft JhengHei",Arial,sans-serif;max-width:920px;margin:2rem auto;color:#111;line-height:1.72;font-size:10.5pt;}
.rp-cover{border-bottom:2.5px solid #192938;padding-bottom:10px;margin-bottom:16px;}
h1{font-size:17pt;margin:0 0 4px;color:#14212e;}
.rp-subtitle{font-size:10pt;color:#3f5568;font-weight:600;margin-bottom:4px;}
.rp-meta{font-size:9.2pt;color:#4b5563;}
.rp-callout{background:#f4f8fb;border:1px solid #cbd9e6;border-left:4px solid #0f8a7e;border-radius:6px;padding:10px 14px;margin:12px 0 16px;}
.rp-callout-title{font-size:9pt;font-weight:800;color:#0f5f57;margin-bottom:4px;letter-spacing:0.04em;}
h2{font-size:12.5pt;color:#192938;border-left:4px solid #e2a218;padding-left:8px;margin:20px 0 8px;page-break-after:avoid;}
h3{font-size:11pt;color:#20364a;margin:14px 0 6px;page-break-after:avoid;}
p{margin:4px 0 10px;white-space:pre-wrap;}
.rp-table-caption{font-size:9.5pt;font-weight:700;color:#192938;margin:10px 0 4px;}
table{width:100%;border-collapse:collapse;margin:4px 0 14px;border-top:2px solid #000;border-bottom:2px solid #000;font-size:9.3pt;page-break-inside:avoid;}
thead tr{border-bottom:1px solid #000;}
th,td{padding:5px 8px;text-align:left;border:none;}
th.num,td.num{text-align:right;font-variant-numeric:tabular-nums;}
.rp-figure{text-align:center;margin:14px 0;page-break-inside:avoid;}
.rp-figure img{max-width:100%;height:auto;border:1px solid #e5e7eb;}
.rp-fig-caption{font-size:9pt;color:#374151;margin-top:5px;text-align:left;line-height:1.5;}
</style></head><body>${buildReportInnerHtml(draft)}</body></html>`;
}

function bindReviewAndReportEvents() {
  $("#review-dataset-select")?.addEventListener("change", () => {
    state.reviewDatasetId = $("#review-dataset-select").value;
    loadReviewHub();
  });
  $("#btn-review-refresh")?.addEventListener("click", () => {
    loadReviewHub();
    showToast("已重新整理本資料集之分析彙整");
  });
  $("#btn-review-goto-report")?.addEventListener("click", () => switchTab("report"));

  $$("#review-category-filters [data-review-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.reviewCategory = btn.dataset.reviewCat || "all";
      $$("#review-category-filters [data-review-cat]").forEach((b) => {
        b.classList.toggle("btn-steel", b === btn);
        b.classList.toggle("btn-secondary", b !== btn);
      });
      renderReviewOperationsGrid();
    });
  });

  $("#btn-review-add-all-stats")?.addEventListener("click", async () => {
    const statsOps = state.reviewOperations.filter((o) => o.category === "stats");
    if (!statsOps.length) {
      showToast("此資料集尚無統計檢定可納入報告", true);
      return;
    }
    for (const op of [...statsOps].reverse()) {
      await addOperationByIdToReport(op.dataset_id, op.operation_id);
    }
    showToast(`已將 ${statsOps.length} 項統計檢定全部納入分析報告區！`);
  });

  $("#btn-review-detail-close")?.addEventListener("click", () => {
    $("#review-detail-card")?.classList.add("hidden");
  });
  $("#btn-review-detail-add-report")?.addEventListener("click", () => {
    if (state.reviewDetailOp) {
      addOperationByIdToReport(state.reviewDetailOp.dataset_id, state.reviewDetailOp.operation_id);
    }
  });
  $("#btn-review-detail-open-stats")?.addEventListener("click", () => {
    if (state.reviewDetailOp) {
      restoreHistoricalOperation(state.reviewDetailOp.dataset_id, state.reviewDetailOp.operation_id);
    }
  });

  // Plot explanation actions (copy Figure Legend + save new figure snapshot to Review Hub)
  $("#btn-copy-plot-legend")?.addEventListener("click", async () => {
    const txt = $("#plot-legend-draft")?.value?.trim() || $("#plot-explain-text")?.textContent || "";
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
      showToast("已複製 Figure Legend 至剪貼簿！");
    } catch {
      showToast("請手動選取複製", true);
    }
  });

  $("#btn-save-plot-to-review")?.addEventListener("click", () => {
    const imgEl = $("#plot-canvas img");
    if (!state.dataset || !imgEl?.src) {
      showToast("請先產出圖表後再保存至資料檢視區", true);
      return;
    }
    const cfg = collectPlotConfig("png");
    const rec = upsertSyncedReviewPlot(cfg, imgEl.src, { forceNew: true });
    if (rec) showToast(`已另存新圖「${rec.title}」至資料檢視區！`);
  });

  $("#plot-legend-draft")?.addEventListener("input", () => {
    if (!state.dataset || !state.lastRenderedPlot) return;
    const dsId = state.dataset.dataset_id;
    const plots = loadSyncedReviewPlots(dsId);
    const target = plots.find((p) => p.plot_id === state.lastRenderedPlot.plot_id);
    if (target) {
      target.legend = $("#plot-legend-draft").value;
      saveSyncedReviewPlots(dsId, plots);
    }
  });

  $("#btn-review-goto-plot")?.addEventListener("click", () => switchTab("plot"));

  $("#btn-review-add-all-plots")?.addEventListener("click", async () => {
    const dsId = state.reviewDatasetId || state.dataset?.dataset_id;
    const plots = loadSyncedReviewPlots(dsId);
    if (!plots.length) {
      showToast("目前資料集尚無同步保留之作圖", true);
      return;
    }
    if (!state.dataset || state.dataset.dataset_id !== dsId) {
      await restoreHistoricalDataset(dsId, { silent: true });
    }
    for (const p of [...plots].reverse()) {
      addSyncedPlotRecordToReport(p);
    }
    showToast(`已將 ${plots.length} 張同步作圖全部納入分析報告區！`);
  });

  // Report meta inputs (live preview + auto-save)
  [
    ["#report-template-select", "template"],
    ["#report-subtitle-input", "subtitle"],
    ["#report-title-input", "title"],
    ["#report-author-input", "author"],
    ["#report-date-input", "date"],
    ["#report-highlights-input", "highlights"],
    ["#report-background-input", "background"],
    ["#report-methods-input", "methods"],
    ["#report-conclusion-input", "conclusion"],
  ].forEach(([sel, key]) => {
    const el = $(sel);
    if (!el) return;
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, () => {
      if (!state.reportDraft) return;
      state.reportDraft[key] = el.value;
      saveReportDraft();
      renderReportLivePreview();
    });
  });

  $("#report-include-health-table")?.addEventListener("change", () => {
    if (!state.reportDraft) return;
    state.reportDraft.include_health_table = $("#report-include-health-table").checked;
    saveReportDraft();
    renderReportLivePreview();
  });

  $("#btn-report-sync-all")?.addEventListener("click", async () => {
    if (!state.dataset) return;
    const res = await apiJson(`/api/history/operations?dataset_id=${encodeURIComponent(state.dataset.dataset_id)}&limit=100`);
    const statsOps = (res.operations || []).filter((o) => o.category === "stats");
    const syncedPlots = loadSyncedReviewPlots(state.dataset.dataset_id);
    if (!statsOps.length && !syncedPlots.length) {
      showToast("目前資料集尚未執行任何統計檢定或繪圖", true);
      return;
    }
    for (const op of [...statsOps].reverse()) {
      await addOperationByIdToReport(op.dataset_id, op.operation_id);
    }
    for (const p of [...syncedPlots].reverse()) {
      addSyncedPlotRecordToReport(p);
    }
    renderReportStudio();
    showToast(`已同步匯入 ${statsOps.length} 項統計檢定與 ${syncedPlots.length} 張圖表至報告！`);
  });

  $("#btn-report-auto-full")?.addEventListener("click", () => {
    if (!state.reportDraft || !state.dataset) return;
    const d = state.reportDraft;
    const ds = state.dataset;
    const hc = ds.health_check || {};
    const rep = ds.missing_report || {};
    const statsSecs = (d.sections || []).filter((s) => s.kind === "stats");
    const figSecs = (d.sections || []).filter((s) => s.kind === "figure");
    const names = Array.from(new Set(statsSecs.map((s) => s.title)));

    const highlightLines = [
      `• 資料規模與品質：共納入「${ds.filename}」有效樣本 n = ${ds.n_rows}（${ds.n_cols} 個變項），原始完整度 ${hc.completeness_pct ?? "—"}%，缺失值策略為「${rep.strategy_label || "成對排除"}」。`,
      ...statsSecs.slice(0, 4).map((s) => `• ${s.title}：${(s.narrative || "").slice(0, 140)}`),
    ];
    if (figSecs.length) {
      highlightLines.push(`• 視覺化成果：本報告共附帶 ${figSecs.length} 張出版級圖表（Figure 1–${figSecs.length}），皆已完成期刊級防重疊排版。`);
    }

    d.highlights = highlightLines.join("\n");
    d.methods =
      `本研究使用 PubStat Studio（演算法對標 SPSS、GraphPad Prism 與 R）執行生物統計分析，雙尾顯著水準設定為 α = 0.05。` +
      `資料缺失值採「${rep.strategy_label || "成對排除"}」透明處置（排除 ${rep.rows_removed ?? 0} 列、填補 ${rep.total_imputed_cells ?? 0} 格）。` +
      (names.length ? `依研究設計與變項型態，分別執行：${names.join("、")}。` : "") +
      `母數檢定均附帶 Shapiro-Wilk 常態性與 Levene 變異數同質性檢核，並明確揭露有效樣本數 n、統計量、精確 p 值、95% 信賴區間與效應量；所有圖表以 Seaborn / Matplotlib 300+ DPI 產出。`;
    d.conclusion =
      `綜合上述 ${statsSecs.length} 項統計檢定與 ${figSecs.length} 張視覺化圖表結果，本研究已完整呈現「${ds.filename}」之主要組間差異／關聯趨勢與效應大小。` +
      (hc.high_missing_columns?.length
        ? `惟須注意高遺漏率變項（${hc.high_missing_columns.slice(0, 3).map((x) => `${x.column} ${x.missing_pct}%`).join("、")}）可能對推論造成潛在偏誤，建議後續搭配敏感度分析驗證。`
        : "整體資料品質良好，結果具高度可重現性，後續可依臨床情境進一步探討機轉與外推性。");

    saveReportDraft();
    renderReportStudio();
    showToast("✨ 已一鍵套用完整學術報告草稿（所有欄位皆可繼續自由編撰）！");
  });

  $("#btn-report-add-note")?.addEventListener("click", () => {
    if (!state.dataset) return;
    const draft = loadReportDraftForDataset(state.dataset);
    draft.sections.push({
      id: `note_${Date.now()}`,
      kind: "note",
      source_op_id: null,
      title: "自訂補充說明",
      narrative: "請在此輸入額外補充分析、臨床觀察或敏感度分析說明。",
      table_html: "",
      include_table: false,
      image_data_url: null,
    });
    saveReportDraft();
    renderReportSectionsEditor();
    renderReportLivePreview();
  });

  $("#btn-report-auto-methods")?.addEventListener("click", () => {
    if (!state.reportDraft) return;
    const names = Array.from(new Set((state.reportDraft.sections || []).filter((s) => s.kind === "stats").map((s) => s.title)));
    const autoText =
      `本研究使用 PubStat Studio（演算法對標 SPSS、GraphPad Prism 與 R）進行統計分析，雙尾顯著水準設定為 α = 0.05。` +
      (names.length ? `依研究設計與變項型態，分別執行：${names.join("、")}。` : "") +
      `所有檢定均明確揭露有效樣本數 n、統計量、精確 p 值、95% 信賴區間與效應量。`;
    state.reportDraft.methods = autoText;
    $("#report-methods-input").value = autoText;
    saveReportDraft();
    renderReportLivePreview();
    showToast("已依納入之檢定自動產生 Statistical Methods 段落");
  });

  $("#btn-report-clear-sections")?.addEventListener("click", () => {
    if (!state.reportDraft) return;
    if (!window.confirm("確定要清空報告中所有分析區塊嗎？（不會刪除原始統計紀錄）")) return;
    state.reportDraft.sections = [];
    saveReportDraft();
    renderReportSectionsEditor();
    renderReportLivePreview();
  });

  const downloadDoc = (ext, mime) => {
    if (!state.reportDraft) return;
    const htmlDoc = buildStandaloneReportHtml(state.reportDraft);
    const blob = new Blob(["\uFEFF" + htmlDoc], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName = (state.reportDraft.title || "pubstat_report").replace(/[\\/:*?"<>|]/g, "_").slice(0, 50);
    a.download = `${safeName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已匯出完整分析報告（.${ext}）`);
  };

  $("#btn-report-export-word")?.addEventListener("click", () => downloadDoc("doc", "application/msword;charset=utf-8"));
  $("#btn-report-export-html")?.addEventListener("click", () => downloadDoc("html", "text/html;charset=utf-8"));
  $("#btn-report-print")?.addEventListener("click", () => window.print());

  $("#btn-report-copy-md")?.addEventListener("click", async () => {
    if (!state.reportDraft) return;
    const d = state.reportDraft;
    const md = [
      `# ${d.title}`,
      ...(d.subtitle ? [`*${d.subtitle}*`] : []),
      `> 作者／單位：${d.author} ｜ 日期：${d.date} ｜ 資料集：${state.dataset?.filename || ""}`,
      "",
      ...(d.highlights ? [`## 重點結論摘要（Executive Summary）`, d.highlights, ""] : []),
      `## 1. 研究背景與資料清理摘要`,
      d.background,
      "",
      `## 2. 統計分析方法`,
      d.methods,
      "",
      `## 3. 統計分析結果與圖表`,
      ...(d.sections || []).map((s, i) => `### 3.${i + 1} ${s.title}\n\n${s.narrative}\n`),
      `## 4. 綜合討論與結論`,
      d.conclusion,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(md);
      showToast("已複製完整 Markdown 報告至剪貼簿！");
    } catch {
      showToast("剪貼簿權限受限，請改用匯出 HTML / Word", true);
    }
  });
}

/* =========================================================================
 * 3F Data Health: Variable Grouping / Dichotomization & Binning Builder
 * ========================================================================= */
function _syncGroupTargetName() {
  const src = $("#group-source-col")?.value || "";
  const method = $("#group-method")?.value || "median";
  const targetInput = $("#group-target-col");
  if (!targetInput || !src) return;
  const suffixMap = {
    median: "med_grp",
    mean: "mean_grp",
    tertiles: "tertile_grp",
    quartiles: "quartile_grp",
    sd_bands: "sd_grp",
    custom: "custom_grp",
  };
  const autoName = `${src}_${suffixMap[method] || "group"}`;
  if (!targetInput.dataset.userEdited || !targetInput.value.trim()) {
    targetInput.value = autoName;
  }
}

function renderDerivedGroupsUI(data) {
  const srcSel = $("#group-source-col");
  const listEl = $("#derived-groups-list");
  const clearBtn = $("#btn-clear-all-groups");
  if (!srcSel || !listEl || !data) return;

  // Populate numeric/continuous raw columns (excluding already-derived group columns)
  const derivedNames = new Set((data.derived_groups || []).map((g) => g.target_col));
  const rawCols = (data.all_raw_columns || data.columns || []).filter((c) => !derivedNames.has(c.name));
  const numericCols = rawCols.filter(
    (c) => c.role === "continuous" || /^(int|float)/i.test(String(c.dtype || ""))
  );
  const candidates = numericCols.length ? numericCols : rawCols;

  const prevSrc = srcSel.value;
  srcSel.innerHTML = candidates.length
    ? candidates
        .map(
          (c) =>
            `<option value="${esc(c.name)}" ${c.name === prevSrc ? "selected" : ""}>${esc(c.name)}（${esc(roleLabelZh(c.role))} · 有效 n=${c.non_null_count}）</option>`
        )
        .join("")
    : `<option value="">（無可用數值欄位）</option>`;

  if (!prevSrc || !candidates.some((c) => c.name === prevSrc)) {
    const targetInput = $("#group-target-col");
    if (targetInput) targetInput.dataset.userEdited = "";
  }
  _syncGroupTargetName();

  const groups = data.derived_groups || [];
  clearBtn?.classList.toggle("hidden", groups.length === 0);

  if (!groups.length) {
    listEl.innerHTML = `<div style="grid-column:1 / -1; font-size:0.82rem; color:var(--ink-light); padding:0.45rem 0;">尚未建立任何衍生分群欄位；選擇上方數值欄位與分群方式（中位數、平均值、三分位／四分位、±1SD 或自訂切點）即可一鍵產生。</div>`;
    return;
  }

  listEl.innerHTML = groups
    .map((g) => {
      const pills = Object.entries(g.counts || {})
        .map(([lbl, cnt]) => `<span class="derived-group-pill">${esc(lbl)}：n = ${cnt}</span>`)
        .join("");
      const cutTxt = (g.cutoffs || []).join(" / ");
      const isEqHigh = g.include_equal_high !== false;
      const boundaryLabel = isEqHigh ? "切點歸入高組 (< vs >=)" : "切點歸入低組 (<= vs >)";
      const flipLabel = isEqHigh ? "⇄ 改為切點歸入低組 (<=)" : "⇄ 改為切點歸入高組 (>=)";
      return `
        <div class="derived-group-card">
          <div class="derived-group-head">
            <div>
              <strong style="color:var(--steel-dark);">${esc(g.target_col)}</strong>
              <span class="badge badge-teal" style="margin-left:0.35rem;">${esc(g.method_label || g.method)}</span>
            </div>
            <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-gold btn-xs js-toggle-group-boundary" data-group-id="${esc(g.id)}">${flipLabel}</button>
              <button type="button" class="btn btn-secondary btn-xs js-del-derived-group" data-group-id="${esc(g.id)}" style="color:var(--danger-red);">移除</button>
            </div>
          </div>
          <div style="font-size:0.76rem; color:var(--ink-muted);">
            來源：<strong>${esc(g.source_col)}</strong> ｜ 切點：<code>${esc(cutTxt)}</code> ｜ <strong>${esc(boundaryLabel)}</strong>${g.missing_count ? ` ｜ NA 保留：${g.missing_count} 筆` : ""}
          </div>
          <div class="derived-group-pills">${pills}</div>
        </div>
      `;
    })
    .join("");

  $$(".js-toggle-group-boundary").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idToFlip = btn.dataset.groupId;
      let flippedToLow = false;
      const nextRules = (state.dataset?.derived_groups || []).map((g) => {
        const nextEqHigh = g.id === idToFlip ? !(g.include_equal_high !== false) : g.include_equal_high !== false;
        if (g.id === idToFlip) flippedToLow = !nextEqHigh;
        return {
          id: g.id,
          source_col: g.source_col,
          target_col: g.target_col,
          method: g.method,
          cutoffs: g.cutoffs,
          labels: g.labels,
          include_equal_high: nextEqHigh,
        };
      });
      await configureDataset({ derived_groups: nextRules });
      showToast(flippedToLow ? "已切換為「切點歸入低組（≤ 切點 vs > 切點）」！" : "已切換為「切點歸入高組（< 切點 vs ≥ 切點）」！");
    });
  });

  $$(".js-del-derived-group").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idToDel = btn.dataset.groupId;
      const nextRules = (state.dataset?.derived_groups || [])
        .filter((g) => g.id !== idToDel)
        .map((g) => ({
          id: g.id,
          source_col: g.source_col,
          target_col: g.target_col,
          method: g.method,
          cutoffs: g.cutoffs,
          labels: g.labels,
          include_equal_high: g.include_equal_high,
        }));
      await configureDataset({ derived_groups: nextRules });
      showToast("已移除該衍生分群欄位");
    });
  });
}

function bindDerivedGroupingEvents() {
  const methodSel = $("#group-method");
  const cutoffsWrap = $("#group-cutoffs-wrap");
  const targetInput = $("#group-target-col");

  const updateMethodUI = () => {
    const m = methodSel?.value || "median";
    cutoffsWrap?.classList.toggle("hidden", m !== "custom");
    if (targetInput && !targetInput.dataset.userEdited) {
      _syncGroupTargetName();
    }
    const hint = $("#group-builder-hint");
    if (hint) {
      if (m === "custom") {
        hint.textContent = "自訂模式：輸入 1 個切點分 2 組、2 個切點分 3 組（例如 BMI 輸入 18.5, 24, 27 分成 4 組）。";
      } else {
        hint.textContent = "系統將自動依有效觀測值計算切點，缺失值保留為 NA；建立後即可直接至 4F 統計與 5F 繪圖使用。";
      }
    }
  };

  methodSel?.addEventListener("change", updateMethodUI);
  $("#group-source-col")?.addEventListener("change", () => {
    if (targetInput) targetInput.dataset.userEdited = "";
    _syncGroupTargetName();
  });
  targetInput?.addEventListener("input", () => {
    targetInput.dataset.userEdited = targetInput.value.trim() ? "1" : "";
  });

  $("#btn-add-derived-group")?.addEventListener("click", async () => {
    if (!state.dataset) return;
    const sourceCol = $("#group-source-col")?.value || "";
    const method = $("#group-method")?.value || "median";
    const targetCol = ($("#group-target-col")?.value || "").trim() || `${sourceCol}_group`;
    const includeEqualHigh = ($("#group-boundary-mode")?.value || "high") === "high";
    const rawCutoffs = ($("#group-cutoffs-input")?.value || "")
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const rawLabels = ($("#group-labels-input")?.value || "")
      .split(/[,，]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (!sourceCol) {
      showToast("請先選擇欲分群的數值欄位", true);
      return;
    }

    let cutoffs = [];
    if (method === "custom") {
      if (!rawCutoffs.length) {
        showToast("請輸入至少 1 個自訂切點數值（例：60 或 18.5, 24, 27）", true);
        return;
      }
      cutoffs = rawCutoffs.map((x) => Number(x));
      if (cutoffs.some((v) => !Number.isFinite(v))) {
        showToast("自訂切點必須皆為有效數字", true);
        return;
      }
    }

    const existing = (state.dataset.derived_groups || []).map((g) => ({
      id: g.id,
      source_col: g.source_col,
      target_col: g.target_col,
      method: g.method,
      cutoffs: g.cutoffs,
      labels: g.labels,
      include_equal_high: g.include_equal_high,
    }));

    const newRule = {
      id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      source_col: sourceCol,
      target_col: targetCol,
      method,
      cutoffs,
      labels: rawLabels,
      include_equal_high: includeEqualHigh,
    };

    try {
      await configureDataset({ derived_groups: [...existing, newRule] });
      if ($("#group-labels-input")) $("#group-labels-input").value = "";
      if ($("#group-cutoffs-input")) $("#group-cutoffs-input").value = "";
      if (targetInput) targetInput.dataset.userEdited = "";
      _syncGroupTargetName();
      showToast(`✅ 已建立分群欄位「${targetCol}」，現在可直接於 4F 統計推論與 5F 繪圖使用！`);
    } catch (err) {
      showToast(err.message || "建立分群失敗", true);
    }
  });

  $("#btn-group-preset-hilo")?.addEventListener("click", () => {
    if ($("#group-method")) $("#group-method").value = "median";
    if ($("#group-labels-input")) $("#group-labels-input").value = "低表現組, 高表現組";
    updateMethodUI();
    const modeTxt = ($("#group-boundary-mode")?.value || "low") === "low" ? "切點歸入低組 (≤ vs >)" : "切點歸入高組 (< vs ≥)";
    showToast(`已套用「低表現組 / 高表現組」中位數標籤（維持目前邊界設定：${modeTxt}），請按「＋ 建立分群欄位」`);
  });

  $("#btn-clear-all-groups")?.addEventListener("click", async () => {
    if (!state.dataset) return;
    if (!window.confirm("確定要移除全部衍生分群欄位嗎？（不會影響原始欄位）")) return;
    await configureDataset({ derived_groups: [] });
    showToast("已清除所有衍生分群欄位");
  });

  updateMethodUI();
}

document.addEventListener("DOMContentLoaded", initApp);
