/* PubStat Studio — GitHub Pages In-Browser Python Runtime Bridge
 * Runs the exact same FastAPI statistics & Seaborn plotting engines client-side via
 * Pyodide (WebAssembly). Every `/api/...` fetch is served locally; no data leaves the browser.
 */
(function () {
  const PYODIDE_VERSION = "0.27.2";
  const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
  const HOME = "/home/pyodide";
  const PERSIST_DIR = `${HOME}/data/uploads`;
  const nativeFetch = window.fetch.bind(window);

  let engineReadyFlag = false;
  let persistChain = Promise.resolve();

  // ---------- Non-blocking engine status pill ----------
  function ensurePill() {
    let pill = document.getElementById("py-engine-pill");
    if (pill) return pill;
    pill = document.createElement("div");
    pill.id = "py-engine-pill";
    pill.setAttribute("role", "status");
    pill.style.cssText = [
      "position:fixed", "left:18px", "bottom:18px", "z-index:9990", "max-width:390px",
      "padding:10px 14px", "border-radius:9px", "font:600 13px/1.45 'Microsoft JhengHei',sans-serif",
      "color:#f4f8fb", "background:linear-gradient(135deg,#192938,#273e54)",
      "border:1px solid rgba(245,195,60,.55)", "box-shadow:0 12px 30px rgba(0,0,0,.35)",
      "transition:opacity .4s ease",
    ].join(";");
    (document.body || document.documentElement).appendChild(pill);
    return pill;
  }

  function setStatus(text, done = false, isError = false) {
    const show = () => {
      const pill = ensurePill();
      pill.textContent = text;
      pill.style.opacity = "1";
      pill.style.background = isError
        ? "linear-gradient(135deg,#b52e24,#821d16)"
        : "linear-gradient(135deg,#192938,#273e54)";
      if (done) {
        setTimeout(() => {
          pill.style.opacity = "0";
          setTimeout(() => pill.remove(), 500);
        }, 3000);
      }
    };
    if (document.body) show();
    else document.addEventListener("DOMContentLoaded", show, { once: true });
  }

  // ---------- Boot Pyodide + scientific stack ----------
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`無法載入 ${src}`));
      document.head.appendChild(s);
    });
  }

  let pyodide = null;
  let handleFn = null;

  function syncPersist(populate) {
    if (!pyodide) return Promise.resolve();
    persistChain = persistChain.then(
      () =>
        new Promise((resolve) => {
          try {
            pyodide.FS.syncfs(populate, () => resolve());
          } catch {
            resolve();
          }
        })
    );
    return persistChain;
  }

  const ready = (async () => {
    setStatus("⚙️ 正在啟動瀏覽器內 Python 統計引擎（首次約 20–45 秒，之後會快取）…");
    await loadScript(`${PYODIDE_BASE}pyodide.js`);
    pyodide = await window.loadPyodide({ indexURL: PYODIDE_BASE });

    setStatus("📦 載入 NumPy / pandas / SciPy / statsmodels / Matplotlib …");
    await pyodide.loadPackage(["numpy", "pandas", "scipy", "statsmodels", "matplotlib", "micropip"]);

    setStatus("🎨 安裝 Seaborn 與 Excel 讀寫模組 …");
    await pyodide.runPythonAsync(`
import micropip
await micropip.install("seaborn", deps=False)
await micropip.install("openpyxl")
try:
    await micropip.install("xlrd")
except Exception:
    pass
`);

    setStatus("🚪 解開 PubStat Studio 分析核心 …");
    const bundleUrl = new URL("static/py/pubstat_core.zip?v=pages4", document.baseURI).href;
    const bundleResp = await nativeFetch(bundleUrl, { cache: "no-cache" });
    if (!bundleResp.ok) throw new Error(`找不到分析核心套件 (${bundleResp.status})`);
    pyodide.unpackArchive(await bundleResp.arrayBuffer(), "zip", { extractDir: HOME });

    // Persistent history (IndexedDB) survives page reloads & browser restarts
    try {
      pyodide.FS.mkdirTree(PERSIST_DIR);
      pyodide.FS.mount(pyodide.FS.filesystems.IDBFS, {}, PERSIST_DIR);
      await syncPersist(true);
    } catch (e) {
      console.warn("IndexedDB 持久化不可用，將改為僅本次工作階段保存：", e);
    }

    await pyodide.runPythonAsync(`
import os, sys
os.chdir("${HOME}")
if "${HOME}" not in sys.path:
    sys.path.insert(0, "${HOME}")
import matplotlib
matplotlib.use("Agg")
from app import browser_api
`);
    handleFn = pyodide.globals.get("browser_api").handle;
    engineReadyFlag = true;
    setStatus("✅ 統計引擎已就緒！所有運算皆在您的瀏覽器內完成，資料不會上傳。", true);
  })().catch((err) => {
    console.error("[PubStat Pyodide Boot Error]", err);
    setStatus(`❌ 統計引擎啟動失敗：${err.message}（請重新整理頁面）`, false, true);
    throw err;
  });

  // ---------- Request translation ----------
  function bytesToBase64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function serveApi(urlStr, init = {}) {
    // CRITICAL: Read FormData file bytes IMMEDIATELY before awaiting Pyodide boot!
    // Otherwise clearing <input type="file"> or browser GC during boot can break file reading.
    const u = new URL(urlStr, "https://pubstat.local");
    const method = (init.method || "GET").toUpperCase();
    let bodyText = "";
    let fileB64 = "";
    let fileName = "";

    if (init.body instanceof FormData) {
      const file = init.body.get("file");
      if (file && typeof file.arrayBuffer === "function") {
        fileName = file.name || "dataset.csv";
        const buf = await file.arrayBuffer();
        fileB64 = bytesToBase64(new Uint8Array(buf));
        if (!engineReadyFlag) {
          setStatus(`⏳ 已收到檔案「${fileName}」，等待 Python 引擎啟動完成後將自動解析…`);
        }
      }
    } else if (typeof init.body === "string") {
      bodyText = init.body;
    }

    await ready;

    const proxy = handleFn(method, u.pathname, u.search.replace(/^\?/, ""), bodyText, fileB64, fileName);
    const res = proxy.toJs({ dict_converter: Object.fromEntries });
    proxy.destroy();

    if (method !== "GET") {
      syncPersist(false);
    }

    if (res.kind === "binary") {
      return new Response(base64ToBytes(res.body), {
        status: res.status,
        headers: {
          "Content-Type": res.media_type,
          "Content-Disposition": `attachment; filename="${res.filename}"`,
        },
      });
    }
    return new Response(res.body, {
      status: res.status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  window.fetch = function (input, init) {
    const urlStr = typeof input === "string" ? input : input && input.url ? input.url : String(input);
    if (urlStr.startsWith("/api/")) {
      return serveApi(urlStr, init || {});
    }
    return nativeFetch(input, init);
  };

  window.__PUBSTAT_PAGES__ = true;
  window.__pubstatEngineReady = ready;
})();
