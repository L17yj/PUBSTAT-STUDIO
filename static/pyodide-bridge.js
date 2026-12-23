/* PubStat Studio — GitHub Pages In-Browser Python Runtime Bridge
 * Runs the exact same FastAPI statistics & Seaborn plotting engines client-side via
 * Pyodide (WebAssembly). Pure-Python packages (seaborn, openpyxl, et_xmlfile) are
 * pre-bundled in pubstat_core.zip so boot NEVER depends on micropip or PyPI!
 */
(function () {
  const PYODIDE_VERSION = "0.27.2";
  const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
  const HOME = "/home/pyodide";
  const PERSIST_DIR = `${HOME}/data/uploads`;
  const nativeFetch = window.fetch.bind(window);

  let engineReadyFlag = false;
  let persistChain = Promise.resolve();
  let pyodide = null;
  let handleFn = null;
  let bootPromise = null;

  // ---------- Non-blocking engine status pill ----------
  function ensurePill() {
    let pill = document.getElementById("py-engine-pill");
    if (pill) return pill;
    pill = document.createElement("div");
    pill.id = "py-engine-pill";
    pill.setAttribute("role", "status");
    pill.style.cssText = [
      "position:fixed", "left:18px", "bottom:18px", "z-index:9990", "max-width:420px",
      "padding:10px 14px", "border-radius:9px", "font:600 13px/1.45 'Microsoft JhengHei',sans-serif",
      "color:#f4f8fb", "background:linear-gradient(135deg,#192938,#273e54)",
      "border:1px solid rgba(245,195,60,.55)", "box-shadow:0 12px 30px rgba(0,0,0,.35)",
      "transition:opacity .4s ease", "display:flex", "flex-direction:column", "gap:6px",
    ].join(";");
    (document.body || document.documentElement).appendChild(pill);
    return pill;
  }

  function setStatus(text, done = false, isError = false) {
    const show = () => {
      const pill = ensurePill();
      pill.innerHTML = "";
      const span = document.createElement("span");
      span.textContent = text;
      pill.appendChild(span);
      pill.style.opacity = "1";
      pill.style.background = isError
        ? "linear-gradient(135deg,#b52e24,#821d16)"
        : "linear-gradient(135deg,#192938,#273e54)";
      if (isError) {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.textContent = "🔄 重新啟動統計引擎";
        retryBtn.style.cssText = "align-self:flex-start;padding:4px 10px;border-radius:6px;border:1px solid #f5c33c;background:#f5c33c;color:#141e28;font-weight:700;font-size:12px;cursor:pointer;";
        retryBtn.addEventListener("click", () => {
          bootPromise = null;
          ensureBooted().catch(() => {});
        });
        pill.appendChild(retryBtn);
      }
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
      if (typeof window.loadPyodide === "function") {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`無法下載 Pyodide 引擎（${src}）`));
      document.head.appendChild(s);
    });
  }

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

  function ensureBooted() {
    if (bootPromise) return bootPromise;
    let currentStep = "1/4 下載 Python WebAssembly 核心";

    bootPromise = (async () => {
      setStatus("⚙️ [1/4] 正在啟動瀏覽器內 Python 統計引擎（首次約 15–35 秒，之後瀏覽器自動快取）…");
      await loadScript(`${PYODIDE_BASE}pyodide.js`);
      if (!pyodide) {
        pyodide = await window.loadPyodide({ indexURL: PYODIDE_BASE });
      }

      currentStep = "2/4 載入 NumPy / pandas / SciPy / statsmodels / Matplotlib";
      setStatus("📦 [2/4] 載入科學統計核心套件（NumPy / pandas / SciPy / statsmodels / Matplotlib）…");
      await pyodide.loadPackage(["numpy", "pandas", "scipy", "statsmodels", "matplotlib"]);

      currentStep = "3/4 解開 PubStat Studio 核心與 Seaborn / Excel 模組";
      setStatus("🚪 [3/4] 解開 PubStat Studio 分析核心（內建 Seaborn 與 Excel 模組）…");
      const bundleUrl = new URL("static/py/pubstat_core.zip?v=pages21", document.baseURI).href;
      const bundleResp = await nativeFetch(bundleUrl, { cache: "no-cache" });
      if (!bundleResp.ok) throw new Error(`無法載入分析核心 pubstat_core.zip（HTTP ${bundleResp.status}）`);
      pyodide.unpackArchive(await bundleResp.arrayBuffer(), "zip", { extractDir: HOME });

      // Persistent history (IndexedDB) survives page reloads & browser restarts
      try {
        pyodide.FS.mkdirTree(PERSIST_DIR);
        pyodide.FS.mount(pyodide.FS.filesystems.IDBFS, {}, PERSIST_DIR);
        await syncPersist(true);
      } catch (e) {
        console.warn("IndexedDB 持久化不可用，將改為僅本次工作階段保存：", e);
      }

      currentStep = "4/4 初始化生統與繪圖引擎";
      setStatus("⚡ [4/4] 初始化生統檢定與期刊繪圖引擎…");
      await pyodide.runPythonAsync(`
import os, sys
os.chdir("${HOME}")
for p in ("${HOME}", "${HOME}/vendor"):
    if p not in sys.path:
        sys.path.insert(0, p)
import matplotlib
matplotlib.use("Agg")
from app import browser_api
`);
      handleFn = pyodide.globals.get("browser_api").handle;
      engineReadyFlag = true;
      setStatus("✅ 統計引擎已就緒！所有運算皆在您的瀏覽器內完成，資料不會上傳。", true);
    })().catch((err) => {
      console.error("[PubStat Pyodide Boot Error]", currentStep, err);
      bootPromise = null; // Allow automatic retry on next click!
      const msg = (err && err.message ? err.message : String(err)).slice(0, 140);
      setStatus(`❌ 統計引擎啟動失敗（${currentStep}）：${msg}`, false, true);
      throw err;
    });

    return bootPromise;
  }

  // Start booting immediately on page load
  ensureBooted().catch(() => {});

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

    await ensureBooted();

    const proxy = handleFn(method, u.pathname, u.search.replace(/^\?/, ""), bodyText, fileB64, fileName);
    const res = proxy.toJs({ dict_converter: Object.fromEntries });
    proxy.destroy();

    if (method !== "GET") {
      syncPersist(false);
    }

    if (res.kind === "binary") {
      const safeAsciiName = String(res.filename || "download").replace(/[^\x20-\x7E]/g, "_");
      return new Response(base64ToBytes(res.body), {
        status: res.status,
        headers: {
          "Content-Type": res.media_type,
          "Content-Disposition": `attachment; filename="${safeAsciiName}"; filename*=UTF-8''${encodeURIComponent(res.filename || "download")}`,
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
  window.__pubstatEnsureBooted = ensureBooted;
})();
