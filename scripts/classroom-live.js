(() => {
  const byId = id => document.getElementById(id);
  const charts = () => window.WorkbenchCharts;

  // Core DOM refs
  const startBtn = byId("live-start");
  const heroStartBtn = byId("hero-start-btn");
  const openBtn = byId("live-open");
  const providerSel = byId("live-provider");
  const modelSel = byId("live-model");
  const apiKeyInput = byId("live-api-key");
  const bohrModelInput = byId("live-bohr-model");
  const bohrKeyInput = byId("live-bohr-key");
  const bohrBadge = byId("bohr-env-badge");
  let bohrConfigured = false;
  const statusEl = byId("live-status");
  const railStateEl = byId("rail-service-state");
  const traceEl = byId("live-trace");
  const noticeEl = byId("live-notice");
  const dialog = byId("live-dialog");
  const dialogBody = byId("live-dialog-content");
  const receiptDialog = byId("receipt-dialog");
  const receiptBody = byId("receipt-dialog-content");
  const canvasStage = byId("knowledge-canvas-stage");
  const canvasViewport = byId("knowledge-canvas-viewport");
  const canvasEdgesSvg = byId("knowledge-canvas-edges");
  const canvasNodesLayer = byId("knowledge-canvas-nodes");
  const canvasZoomLabel = byId("canvas-zoom-label");
  let canvasBounds = { width: 1396, height: 640 };

  const rows = new Map();
  const nodeToEventId = new Map();
  const dagStates = {};
  const kinds = { skill: "Skill", tool: "Tool", search: "Search", model: "LLM" };

  let source = null;
  let currentRun = null;
  let output = null;
  let available = false;
  let completed = false;
  let progressiveMode = false;
  let activeDialog = null;
  let atlasData = null;
  let experimentsData = null;
  let liveSummary = null;
  let activeVizTarget = "ADNP";
  let currentGateMode = "full";
  let currentSensMetric = "r";
  let atlasTier = "all";
  let atlasCellLine = "all";
  let canvasMode = "run"; // "run" | "search" | "dag"
  let canvasState = { tx: 24, ty: 24, scale: 0.85 };
  let searchBoard = null;

  function createEmptyRunBoard() {
    return {
      query: '(\"neuronal differentiation\" OR \"human neurons\") AND \"single-cell\" AND CRISPRi',
      hits: 4,
      discoverElapsed: null,
      discoverEventId: null,
      paper: null,
      candidates: null,
      intake: null,
      llm: null,
      geo: null,
      prepare: null,
      records: [],
      computeEventId: null,
      exportInfo: null,
    };
  }
  let runBoard = createEmptyRunBoard();

  const DEFAULT_CANDIDATES = [
    {
      pmid: "32887689",
      title: "High-throughput single-cell functional elucidation of neurodevelopmental disease-associated genes reveals convergent mechanisms altering neuronal differentiation.",
      url: "https://pubmed.ncbi.nlm.nih.gov/32887689/",
      role: "primary_live",
      role_label: "入选篇 #1 · 本轮实跑",
    },
    {
      pmid: "31422865",
      title: "CRISPR Interference-Based Platform for Multimodal Genetic Screens in Human iPSC-Derived Neurons.",
      url: "https://pubmed.ncbi.nlm.nih.gov/31422865/",
      role: "secondary_verified",
      role_label: "入选篇 #2 · 归档核验",
      zh_summary: "在人源 iPSC 衍生神经元中建立多模态单细胞 CRISPRi 筛选平台（Neuron, 2019），系统解析神经元存活与转录组扰动响应，已收录核验记录 Tian2019_MAT2A。",
    },
    {
      pmid: "34031600",
      title: "Genome-wide CRISPRi/a screens in human neurons link lysosomal failure to ferroptosis.",
      url: "https://pubmed.ncbi.nlm.nih.gov/34031600/",
      role: "atlas_archived",
      role_label: "已入图谱 · 跳过重算",
      zh_summary: "全基因组人源神经元 CRISPRi/a 筛选揭示溶酶体功能障碍与铁死亡机制（Nat Neurosci, 2021），已收录至 16 条总图谱（Tian2021_CREBBP）。",
    },
    {
      pmid: "39386704",
      title: "A scalable, high-throughput neural development platform identifies shared impact of neurodevelopmental risk genes.",
      url: "https://pubmed.ncbi.nlm.nih.gov/39386704/",
      role: "screened_out",
      role_label: "分流候选 · 待扩展",
      zh_summary: "2024 年神经发育高通量 CRISPRi 平台新研究；本机尚未归档其单细胞原始矩阵，本轮自动分流留待后续批次扩展。",
    },
  ];

  const formatNum = v => typeof v === "number" ? v.toLocaleString("zh-CN") : "—";
  const formatDims = s => Array.isArray(s) ? s.map(formatNum).join(" × ") : "—";

  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = String(text);
    if (className) el.className = className;
    return el;
  }

  /* ================= THEME & TAB ROUTING ================= */
  const themeBtn = byId("theme-toggle");
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("ece449-theme", theme); } catch {}
    if (themeBtn) themeBtn.textContent = theme === "light" ? "🌙 深色科研" : "☀ 浅色纸面";
    redrawDAG();
    renderCanvas();
    if (experimentsData) renderAllExperiments();
    if (liveSummary) renderLiveSummaryViz(activeVizTarget);
  }
  const savedTheme = (() => { try { return localStorage.getItem("ece449-theme"); } catch { return null; } })();
  applyTheme(savedTheme === "dark" ? "dark" : "light");
  themeBtn?.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });

  function switchTab(tabName) {
    const valid = ["studio", "atlas", "experiments", "architecture", "benchmark"];
    const target = valid.includes(tabName) ? tabName : "studio";
    document.querySelectorAll(".wb-nav-btn").forEach(btn => {
      const on = btn.dataset.tab === target;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".wb-view").forEach(v => {
      v.classList.toggle("active", v.dataset.view === target);
    });
    if (target === "studio" && canvasMode !== "dag") renderCanvas(true);
    if (target === "atlas" && !atlasData) loadAtlas();
    if (target === "experiments" && !experimentsData) loadExperiments();
  }

  document.querySelectorAll(".wb-nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-jump]").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.jump));
  });

  // Handle initial hash (#classroom-demo -> studio)
  const initHash = location.hash.replace(/^#/, "");
  if (["studio", "atlas", "experiments", "architecture", "benchmark"].includes(initHash)) {
    switchTab(initHash);
  }

  /* ================= MODALS & FILE INSPECTOR ================= */
  function openMainDialog(title, kind) {
    byId("live-dialog-title").textContent = title;
    byId("live-dialog-kind").textContent = kind;
    dialogBody.replaceChildren();
    if (!dialog.open) dialog.showModal();
  }

  function renderStructuredRecordsViewer(container, data) {
    const recs = Array.isArray(data?.records) ? data.records : [];
    if (!recs.length) return false;
    let activeIdx = 0;

    const head = node("div", null, "rec-viewer-head");
    const tabs = node("div", null, "seg-group");
    const metaTag = node("span", `共 ${recs.length} 条结构化记录 · Schema 分条视图`, "wb-tag ok");
    head.append(tabs, metaTag);
    const body = node("div");
    container.append(head, body);

    function addKv(dl, label, value) {
      if (value == null || value === "") return;
      dl.append(node("dt", label), node("dd", String(value)));
    }

    function renderOne(idx) {
      activeIdx = idx;
      tabs.querySelectorAll(".seg-btn").forEach((b, i) => b.classList.toggle("active", i === idx));
      const r = recs[idx];
      const ctx = r.context || {};
      const pert = r.perturbation || {};
      const con = r.contrast || {};
      const mat = r.matrix || {};
      const prov = r.provenance || {};
      body.replaceChildren();

      const grid = node("div", null, "rec-section-grid");

      // 1. Context
      const b1 = node("div", null, "rec-block");
      b1.innerHTML = `<div class="rec-block-title"><span>① 实验背景 (context)</span><span>${r.status || "verified"}</span></div>`;
      const dl1 = node("dl", null, "rec-kv");
      addKv(dl1, "记录 ID", r.record_id);
      addKv(dl1, "研究编号", r.study_id);
      addKv(dl1, "物种", ctx.organism);
      addKv(dl1, "细胞系", ctx.cell_line);
      addKv(dl1, "GEO 样本", ctx.sample);
      addKv(dl1, "时间口径", ctx.time);
      b1.append(dl1);

      // 2. Perturbation
      const b2 = node("div", null, "rec-block");
      b2.innerHTML = `<div class="rec-block-title"><span>② 扰动设计 (perturbation)</span><span>${pert.modality || "CRISPRi"}</span></div>`;
      const dl2 = node("dl", null, "rec-kv");
      addKv(dl2, "目标基因", pert.target_gene || r.target_gene);
      addKv(dl2, "扰动技术", pert.modality);
      addKv(dl2, "解析粒度", pert.identity_resolution);
      addKv(dl2, "标签来源", pert.assignment_source);
      b2.append(dl2);

      // 3. Contrast & Control Rule (Full width)
      const b3 = node("div", null, "rec-block full");
      b3.innerHTML = `<div class="rec-block-title"><span>③ 分组与对照规则 (contrast)</span><span>扰动 ${formatNum(con.n_perturbed)} vs 对照 ${formatNum(con.n_control)}</span></div>`;
      const dl3 = node("dl", null, "rec-kv");
      addKv(dl3, "对照规则", con.control_rule);
      if (Array.isArray(con.perturbed_cells) && con.perturbed_cells.length) {
        const dtP = node("dt", `扰动细胞 (${con.perturbed_cells.length})`);
        const ddP = node("dd");
        const chipsP = node("div", null, "rec-barcode-row");
        for (const bc of con.perturbed_cells.slice(0, 5)) chipsP.append(node("span", bc, "rec-barcode-chip"));
        if (con.perturbed_cells.length > 5) chipsP.append(node("span", `… 共 ${con.perturbed_cells.length} 个唯一条码`, "rec-barcode-chip"));
        ddP.append(chipsP);
        dl3.append(dtP, ddP);
      }
      if (Array.isArray(con.control_cells) && con.control_cells.length) {
        const dtC = node("dt", `对照细胞 (${con.control_cells.length})`);
        const ddC = node("dd");
        const chipsC = node("div", null, "rec-barcode-row");
        for (const bc of con.control_cells.slice(0, 5)) chipsC.append(node("span", bc, "rec-barcode-chip"));
        if (con.control_cells.length > 5) chipsC.append(node("span", `… 共 ${con.control_cells.length} 个唯一条码`, "rec-barcode-chip"));
        ddC.append(chipsC);
        dl3.append(dtC, ddC);
      }
      b3.append(dl3);

      // 4. Matrix
      const b4 = node("div", null, "rec-block");
      b4.innerHTML = `<div class="rec-block-title"><span>④ 关联表达矩阵 (matrix)</span><span>${(mat.format || "h5ad").toUpperCase()}</span></div>`;
      const dl4 = node("dl", null, "rec-kv");
      addKv(dl4, "矩阵格式", mat.format);
      addKv(dl4, "矩阵层", mat.layer);
      addKv(dl4, "表达尺度", mat.scale);
      addKv(dl4, "矩阵方向", mat.orientation);
      addKv(dl4, "本地路径", mat.path ? mat.path.split(/[\\/]/).slice(-2).join("/") : null);
      b4.append(dl4);

      // 5. Provenance & Limitations
      const b5 = node("div", null, "rec-block");
      b5.innerHTML = `<div class="rec-block-title"><span>⑤ 溯源与适用边界 (provenance)</span><span>${(prov.evidence || []).length} 条证据</span></div>`;
      const dl5 = node("dl", null, "rec-kv");
      addKv(dl5, "匹配规则", prov.join);
      addKv(dl5, "尺度证明", prov.scale);
      if (Array.isArray(r.limitations) && r.limitations.length) addKv(dl5, "局限说明", r.limitations.join("；"));
      if (Array.isArray(prov.evidence) && prov.evidence.length) {
        const dtE = node("dt", "原文/库链接");
        const ddE = node("dd");
        for (const ev of prov.evidence) {
          const a = node("a", `↗ ${ev.locator || ev.url}`, "canvas-node-link");
          a.href = ev.url; a.target = "_blank"; a.rel = "noopener";
          a.style.cssText = "display:block;font-size:12px;margin-bottom:3px;white-space:normal";
          ddE.append(a);
        }
        dl5.append(dtE, ddE);
      }
      b5.append(dl5);

      grid.append(b1, b2, b3, b4, b5);
      body.append(grid);
    }

    recs.forEach((r, idx) => {
      const gene = r.perturbation?.target_gene || r.target_gene || r.record_id;
      const btn = node("button", `${gene} (${r.record_id})`, "seg-btn" + (idx === 0 ? " active" : ""));
      btn.type = "button";
      btn.addEventListener("click", () => renderOne(idx));
      tabs.append(btn);
    });
    renderOne(0);
    return true;
  }

  async function inspectFile(label, urlOrPath, fallbackUrls = []) {
    const candidates = [urlOrPath, ...(Array.isArray(fallbackUrls) ? fallbackUrls : [])].filter(Boolean);
    const firstStr = String(urlOrPath || "");
    if (firstStr.endsWith("/32887689/article.xml")) {
      candidates.push("/reports/workflow_runs/classroom-live/20261207-005131-fca26730/paper-intake/32887689/article.xml");
    } else if (firstStr.endsWith("/32887689/evidence-candidates.json")) {
      candidates.push("/reports/workflow_runs/classroom-live/20261207-005131-fca26730/paper-intake/32887689/evidence-candidates.json");
    }
    byId("receipt-dialog-title").textContent = label;
    receiptBody.replaceChildren(node("p", "正在读取文件…"));
    if (!receiptDialog.open) receiptDialog.showModal();
    try {
      let url = null;
      let res = null;
      let usedFallback = false;
      for (let i = 0; i < candidates.length; i++) {
        let rawPath = String(candidates[i] || "").trim();
        if (rawPath && !/^https?:\/\//i.test(rawPath) && !rawPath.startsWith("/")) {
          rawPath = "/" + rawPath;
        }
        const tryUrl = new URL(rawPath, document.baseURI || (location.origin + "/"));
        const tryRes = await fetch(tryUrl);
        if (tryRes.ok) {
          url = tryUrl;
          res = tryRes;
          usedFallback = i > 0;
          break;
        }
        if (i === candidates.length - 1) throw new Error("HTTP " + tryRes.status);
      }
      const blob = await res.blob();
      receiptBody.replaceChildren();
      if (usedFallback) {
        const note = node("p", `本轮目录未生成该文件（网络超时或复用缓存），已自动回退展示已归档同源原件：${url.pathname}`);
        note.style.cssText = "font-size:12px;color:var(--muted);margin:0 0 10px";
        receiptBody.append(note);
      }
      if (/\.(npz|pptx|xlsx)$/i.test(url.pathname)) {
        receiptBody.append(node("p", "这是二进制数据/Excel/演示文稿文件，可点击下方按钮下载到本地直接打开查看。"));
      } else if (/\.gz$/i.test(url.pathname)) {
        let previewText = "";
        try {
          if (typeof DecompressionStream !== "undefined") {
            const ds = new DecompressionStream("gzip");
            const reader = blob.stream().pipeThrough(ds).getReader();
            const decoder = new TextDecoder("utf-8");
            let chunks = "";
            while (chunks.length < 12000) {
              const { value, done } = await reader.read();
              if (done) break;
              chunks += decoder.decode(value, { stream: true });
            }
            reader.cancel().catch(() => {});
            const lines = chunks.split(/\r?\n/).slice(0, 60);
            previewText = lines.join("\n") + "\n\n...（实时解压预览前 60 行，完整文件请点击下方下载）";
          } else {
            previewText = "当前浏览器不支持在线解压 .gz，请点击下方按钮下载查看。";
          }
        } catch (gzErr) {
          previewText = "在线解压预览失败：" + gzErr.message + "，可点击下方下载原文件。";
        }
        receiptBody.append(
          node("p", "已在线实时解压预览原始数据文件前 60 行（零篡改原件）："),
          node("pre", previewText)
        );
      } else {
        const text = await blob.text();
        let renderedStructured = false;
        let display = text;
        if (url.pathname.endsWith(".json")) {
          try {
            const parsed = JSON.parse(text);
            display = JSON.stringify(parsed, null, 2);
            if (Array.isArray(parsed?.records) && parsed.records[0]?.context && parsed.records[0]?.contrast) {
              renderedStructured = renderStructuredRecordsViewer(receiptBody, parsed);
            }
          } catch {}
        }
        if (renderedStructured) {
          const details = document.createElement("details");
          details.style.margin = "8px 0 12px";
          const sum = node("summary", "展开原始 JSON 原文（含全部细胞条码列表）");
          sum.style.cssText = "cursor:pointer;color:var(--teal-bright);font-size:13px;font-weight:600";
          details.append(sum, node("pre", display));
          receiptBody.append(details);
        } else {
          receiptBody.append(node("pre", display));
        }
      }
      const dl = node("a", "⬇ 下载原文件", "wb-btn primary sm");
      const blobUrl = URL.createObjectURL(blob);
      dl.href = blobUrl;
      dl.download = url.pathname.split("/").at(-1);
      dl.addEventListener("click", () => setTimeout(() => URL.revokeObjectURL(blobUrl), 1500));
      receiptBody.append(dl);
    } catch (err) {
      receiptBody.replaceChildren(node("p", `文件读取失败（${err.message}）。请确认本机运行台已启动。`));
    }
  }

  async function inspectReceipt(label, urlOrPath, gene, recordId) {
    const url = new URL(urlOrPath, location.href);
    byId("receipt-dialog-title").textContent = gene ? `${gene} · ${label}` : label;
    receiptBody.replaceChildren(node("p", "正在加载核验回执…"));
    if (!receiptDialog.open) receiptDialog.showModal();
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      receiptBody.replaceChildren();

      if (Array.isArray(data.comparisons)) {
        if (gene) {
          byId("receipt-dialog-title").textContent = `${gene} 所属批次全量${label}（共 ${data.comparisons.length} 项）`;
        }
        receiptBody.append(node("p", `同一批源矩阵 ${formatDims(data.source_matrix_shape)} · 唯一作者标签匹配细胞 ${formatNum(data.single_label_overlap)} 个` + (gene ? `（下表为同批次全部条件，已高亮当前抽查项 ${gene}）。` : "。")));
        const wrap = node("div", null, "wb-table-wrap");
        const tbl = node("table", null, "wb-table");
        tbl.innerHTML = `<thead><tr><th>比较条件</th><th>扰动细胞</th><th>对照细胞</th><th>矩阵维度</th><th>准入结论</th></tr></thead>`;
        const tb = node("tbody");
        for (const item of data.comparisons) {
          const tr = node("tr");
          const g = item.record_id.split("_").at(-1);
          const isCur = Boolean(gene && g === gene);
          if (isCur) {
            tr.style.background = "var(--teal-soft)";
            tr.style.outline = "2px solid var(--teal-bright)";
          }
          const badge = isCur ? ` <span class="wb-tag ok">当前抽查</span>` : "";
          tr.innerHTML = `<td><code>${g}</code>${badge}</td><td>${formatNum(item.n_perturbed)}</td><td>${formatNum(item.n_control)}</td><td>${formatDims(item.shape)}</td><td><span class="wb-tag ok">可做描述性比较</span></td>`;
          tb.append(tr);
        }
        tbl.append(tb);
        wrap.append(tbl);
        receiptBody.append(wrap);
        if (data.paper_day_disagreement) {
          const p = node("p", "时间口径说明：" + data.paper_day_disagreement);
          p.style.cssText = "font-size:12.5px;color:var(--muted);margin-top:10px";
          receiptBody.append(p);
        }
      } else if (Array.isArray(data.records)) {
        const rec = data.records.find(x => (recordId && x.record_id === recordId) || (gene && x.target_gene === gene)) || data.records[0];
        if (rec) {
          const comp = rec.comparison || {};
          const ctx = rec.context || {};
          const mat = rec.matrix || {};
          receiptBody.append(node("p", `${rec.record_id}（研究 ${rec.study_id}）· 状态：${rec.status} · 扰动 ${formatNum(comp.n_perturbed)} 个 vs 对照 ${formatNum(comp.n_control)} 个。`));
          const wrap = node("div", null, "wb-table-wrap");
          const tbl = node("table", null, "wb-table");
          tbl.innerHTML = `<thead><tr><th>核验项目</th><th>核验内容</th></tr></thead>
            <tbody>
              <tr><td>细胞背景</td><td>${ctx.cell_line || "见原始文献"} (${ctx.organism || "Homo sapiens"}) · ${ctx.time || "见原文"}</td></tr>
              <tr><td>对照分组规则</td><td>${comp.control_rule || "同批次非靶向对照"}</td></tr>
              <tr><td>矩阵格式与尺度</td><td><code>${mat.format || "h5ad"}</code> · ${mat.scale || "未标注"}（${mat.orientation || "cells_by_genes"}）</td></tr>
              <tr><td>出处链接数</td><td><span class="wb-tag ok">${(rec.evidence || []).length} 项可定位证据</span></td></tr>
            </tbody>`;
          wrap.append(tbl);
          receiptBody.append(wrap);
        }
      } else if (data.result?.groups) {
        const r = data.result;
        receiptBody.append(
          node("p", `${r.record_id} · 退出码 ${data.exit_code} · 扰动 ${formatNum(r.groups.perturbed)} 个 · 对照 ${formatNum(r.groups.control)} 个 · 矩阵 ${formatDims(r.shape)}。`)
        );
      } else if (data.feedback) {
        receiptBody.append(
          node("p", `准入状态：仅展示（已拦截进入下游计算）。待补证字段：${data.feedback.field}。`)
        );
      }

      const details = document.createElement("details");
      details.style.marginTop = "12px";
      const sum = node("summary", Array.isArray(data.records) ? `展开当前记录原始 JSON（所属总表共 ${data.records.length} 条）` : "展开原始 JSON 回执");
      sum.style.cssText = "cursor:pointer;color:var(--teal-bright);font-size:13px;font-weight:600";
      const shownJson = Array.isArray(data.records)
        ? (data.records.find(x => (recordId && x.record_id === recordId) || (gene && x.target_gene === gene)) || data)
        : data;
      details.append(sum, node("pre", JSON.stringify(shownJson, null, 2)));
      receiptBody.append(details);
    } catch (err) {
      receiptBody.replaceChildren(node("p", "读取回执失败：" + err.message));
    }
  }

  document.querySelectorAll("[data-preview-file]").forEach(btn => {
    btn.addEventListener("click", () => inspectFile(btn.dataset.previewTitle || btn.dataset.previewFile, btn.dataset.previewFile));
  });

  for (const modal of [dialog, receiptDialog]) {
    modal.addEventListener("click", evt => {
      if (evt.target !== modal) return;
      const b = modal.getBoundingClientRect();
      if (evt.clientX < b.left || evt.clientX > b.right || evt.clientY < b.top || evt.clientY > b.bottom) modal.close();
    });
  }

  /* ================= DAG STATE MAPPING ================= */
  function titleToDagNode(title) {
    if (!title) return null;
    if (title.includes("discover_papers") || title.includes("ESearch") || title.includes("EFetch")) return "discover";
    if (title.includes("GEO") || title.includes("paper_intake")) return "geo";
    if (title.includes("DeepSeek") || title.includes("Bohr API")) return "llm";
    if (title.includes("prepare") || title === "retrieve-link") return "prepare";
    if (title.includes("read_record") || title === "validate-compare-export") return "verify";
    if (title.includes("compute") || title.includes("计算表达响应") || title.includes("响应与统计汇总")) return "compute";
    if (title.includes("validate_lalli") || title.includes("校验并导出") || title.includes("保存本轮产物")) return "export";
    return null;
  }

  function redrawDAG() {
    const dagContainer = byId("pipeline-dag");
    if (!dagContainer || !charts()) return;
    charts().renderPipelineDAG(dagContainer, dagStates, nodeId => {
      const evId = nodeToEventId.get(nodeId);
      if (evId) inspectCall(evId);
    });
  }

  /* ================= INTERACTIVE MIND-MAP CANVAS ================= */
  function applyCanvasTransform() {
    if (!canvasViewport) return;
    canvasViewport.style.transform = `translate(${canvasState.tx}px, ${canvasState.ty}px) scale(${canvasState.scale})`;
    if (canvasZoomLabel) canvasZoomLabel.textContent = Math.round(canvasState.scale * 100) + "%";
  }

  function fitCanvas() {
    if (!canvasStage || canvasMode === "dag") return;
    const sw = canvasStage.clientWidth || 1000;
    const sh = canvasStage.clientHeight || 540;
    const pad = 28;
    const scale = Math.min(1.05, Math.max(0.45, Math.min((sw - pad * 2) / canvasBounds.width, (sh - pad * 2) / canvasBounds.height)));
    canvasState.scale = scale;
    canvasState.tx = Math.round((sw - canvasBounds.width * scale) / 2);
    canvasState.ty = Math.round((sh - canvasBounds.height * scale) / 2);
    applyCanvasTransform();
  }

  function setCanvasMode(mode) {
    canvasMode = mode === "search" ? "search" : "run";
    document.querySelectorAll("#canvas-mode-tabs .seg-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.canvasMode === canvasMode);
    });
    const zoomBar = byId("canvas-zoom-bar");
    if (canvasStage) canvasStage.hidden = false;
    if (zoomBar) zoomBar.hidden = false;
    renderCanvas(true);
    redrawDAG();
  }

  document.querySelectorAll("#canvas-mode-tabs .seg-btn").forEach(btn => {
    btn.addEventListener("click", () => setCanvasMode(btn.dataset.canvasMode));
  });
  byId("canvas-zoom-in")?.addEventListener("click", () => {
    canvasState.scale = Math.min(1.6, +(canvasState.scale + 0.12).toFixed(2));
    applyCanvasTransform();
  });
  byId("canvas-zoom-out")?.addEventListener("click", () => {
    canvasState.scale = Math.max(0.42, +(canvasState.scale - 0.12).toFixed(2));
    applyCanvasTransform();
  });
  byId("canvas-zoom-fit")?.addEventListener("click", fitCanvas);

  if (canvasStage) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origTx = 0;
    let origTy = 0;
    canvasStage.addEventListener("pointerdown", evt => {
      if (evt.target.closest(".canvas-node, button, a")) return;
      dragging = true;
      startX = evt.clientX;
      startY = evt.clientY;
      origTx = canvasState.tx;
      origTy = canvasState.ty;
      canvasStage.classList.add("dragging");
      canvasStage.setPointerCapture(evt.pointerId);
    });
    canvasStage.addEventListener("pointermove", evt => {
      if (!dragging) return;
      canvasState.tx = origTx + (evt.clientX - startX);
      canvasState.ty = origTy + (evt.clientY - startY);
      applyCanvasTransform();
    });
    const endDrag = () => {
      dragging = false;
      canvasStage.classList.remove("dragging");
    };
    canvasStage.addEventListener("pointerup", endDrag);
    canvasStage.addEventListener("pointercancel", endDrag);
    canvasStage.addEventListener("wheel", evt => {
      evt.preventDefault();
      const rect = canvasStage.getBoundingClientRect();
      const mx = evt.clientX - rect.left;
      const my = evt.clientY - rect.top;
      const factor = evt.deltaY < 0 ? 1.09 : 0.92;
      const nextScale = Math.min(1.6, Math.max(0.42, canvasState.scale * factor));
      const ratio = nextScale / canvasState.scale;
      canvasState.tx = mx - (mx - canvasState.tx) * ratio;
      canvasState.ty = my - (my - canvasState.ty) * ratio;
      canvasState.scale = nextScale;
      applyCanvasTransform();
    }, { passive: false });
    window.addEventListener("resize", () => { if (canvasMode !== "dag") fitCanvas(); });
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }

  function drawCanvasEdges(edges) {
    if (!canvasEdgesSvg) return;
    canvasEdgesSvg.replaceChildren();
    const defs = svgEl("defs");
    const markerFeedback = svgEl("marker", {
      id: "arrow-feedback", viewBox: "0 0 10 10", refX: "8", refY: "5",
      markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse"
    });
    markerFeedback.append(svgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "#dc2626" }));
    const markerHandoff = svgEl("marker", {
      id: "arrow-handoff", viewBox: "0 0 10 10", refX: "8", refY: "5",
      markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse"
    });
    markerHandoff.append(svgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "#0d9488" }));
    defs.append(markerFeedback, markerHandoff);
    canvasEdgesSvg.append(defs);

    for (const e of edges) {
      if (e.kind === "feedback" || e.kind === "handoff") {
        const isFb = e.kind === "feedback";
        const d = e.d || `M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`;
        const path = svgEl("path", {
          d,
          class: isFb ? "canvas-edge feedback" : "canvas-edge handoff",
          "marker-end": isFb ? "url(#arrow-feedback)" : "url(#arrow-handoff)",
        });
        canvasEdgesSvg.append(path);
        if (e.label) {
          const lx = e.lx ?? (e.x1 + e.x2) / 2;
          const ly = e.ly ?? (e.y1 + e.y2) / 2;
          const tw = Math.max(106, e.label.length * 10.2 + 18);
          const rect = svgEl("rect", {
            x: lx - tw / 2, y: ly - 12, width: tw, height: 24, rx: 12,
            fill: isFb ? "#fef2f2" : "#f0fdfa",
            stroke: isFb ? "#dc2626" : "#0d9488",
            "stroke-width": "1.4",
          });
          const txt = svgEl("text", {
            x: lx, y: ly + 4, "text-anchor": "middle",
            fill: isFb ? "#b91c1c" : "#0f766e",
            "font-size": "11", "font-weight": "700",
          });
          txt.textContent = e.label;
          canvasEdgesSvg.append(rect, txt);
        }
        continue;
      }
      const dx = Math.max(48, Math.abs(e.x2 - e.x1) * 0.48);
      const d = `M ${e.x1} ${e.y1} C ${e.x1 + dx} ${e.y1}, ${e.x2 - dx} ${e.y2}, ${e.x2} ${e.y2}`;
      const path = svgEl("path", { d, class: "canvas-edge " + (e.state || "") });
      canvasEdgesSvg.append(path);
      const dot = svgEl("circle", { cx: e.x2, cy: e.y2, r: 4, fill: e.state === "running" ? "var(--amber)" : (e.state === "search" ? "var(--cyan)" : (e.state === "ok" ? "var(--teal)" : "var(--line-strong)")) });
      canvasEdgesSvg.append(dot);
    }
  }

  function openPaperDetailModal(paper, receiptUrl) {
    openMainDialog(paper.title || "已命中论文详情", `PubMed · PMID ${paper.pmid || "—"}`);
    const qa = node("div", null, "wb-qa-grid");
    const cards = [
      ["📌 这篇论文研究什么", "在分化中的人源中脑神经元（LUHMES）中，将高通量单细胞 CRISPRi 基因抑制与单细胞转录组测序（scRNA-seq）结合，系统解析 13 个自闭症谱系障碍（ASD）相关风险基因的分子机制。"],
      ["🔬 核心实验发现", "揭示两大功能收敛模块：一组延缓神经分化，另一组加速神经分化；其中 ADNP、ARID1B、ASH1L、CHD2、DYRK1A 五个基因高度汇聚，共同失调细胞周期与神经祖细胞增殖通路，并经活细胞成像验证。"],
      ["🧬 本系统如何利用它", "自动从 PubMed 拉取文献与 PMC 正文，定位公开单细胞表达矩阵 GSM4219576（LUHMES Run 2），抽取 ADNP / ARID1B / CHD8 三个代表性扰动条件完成对照核验与 33,756 维响应重算。"],
    ];
    for (const [k, v] of cards) {
      const c = node("div", null, "wb-qa-card");
      c.append(node("strong", k), node("p", v));
      qa.append(c);
    }
    dialogBody.append(qa);
    if (paper.abstract) {
      dialogBody.append(node("h4", "PubMed 原始英文摘要 (Abstract)"), node("pre", paper.abstract));
    }
    const actions = node("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:12px";
    if (paper.url) {
      const a = node("a", "↗ 打开 PubMed 原文页", "wb-btn primary sm");
      a.href = paper.url;
      a.target = "_blank";
      a.rel = "noopener";
      actions.append(a);
    }
    if (receiptUrl) {
      const btn = node("button", "查看 paper-discovery.json 回执 ›", "wb-btn sm");
      btn.type = "button";
      btn.addEventListener("click", () => inspectFile("检索回执 paper-discovery.json", receiptUrl));
      actions.append(btn);
    }
    dialogBody.append(actions);
  }

  function hydratePaperAbstract(receiptUrl) {
    if (!receiptUrl || runBoard.paper?.abstract) return;
    fetch(new URL(receiptUrl, location.href))
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const hit = data?.papers?.[0];
        if (hit && runBoard.paper) {
          runBoard.paper.abstract = hit.abstract || runBoard.paper.abstract;
          runBoard.paper.title = hit.title || runBoard.paper.title;
          renderCanvas(false);
        }
      })
      .catch(() => {});
  }

  function makeCanvasCard({ x, y, w, kicker, badge, badgeState, title, state, extraClass, onClick }) {
    const card = node("article", null, ["canvas-node", state ? `state-${state}` : "", extraClass || ""].filter(Boolean).join(" "));
    card.style.left = x + "px";
    card.style.top = y + "px";
    card.style.width = w + "px";
    const head = node("div", null, "canvas-node-head");
    head.append(node("span", kicker, "canvas-node-kicker"));
    if (badge) head.append(node("span", badge, "canvas-node-badge " + (badgeState || "")));
    card.append(head);
    if (title) card.append(node("h4", title, "canvas-node-title"));
    if (onClick) card.addEventListener("click", evt => {
      if (evt.target.closest("a, button")) return;
      onClick();
    });
    return card;
  }

  function openCandidatePaperModal(cand) {
    if (cand.pmid === "32887689") {
      openPaperDetailModal(runBoard.paper || cand, runBoard.paper?.receiptUrl);
      return;
    }
    openMainDialog(cand.title || `PMID ${cand.pmid}`, `${cand.role_label || "检索候选"} · PMID ${cand.pmid}`);
    const qa = node("div", null, "wb-qa-grid");
    const c1 = node("div", null, "wb-qa-card");
    c1.append(node("strong", "📌 这篇论文讲什么 & 本轮筛选去向"), node("p", cand.zh_summary || "同主题 PubMed 真实检索命中的单细胞 CRISPRi 候选文献。"));
    qa.append(c1);
    dialogBody.append(qa);
    if (cand.abstract) {
      dialogBody.append(node("h4", "PubMed 原始英文摘要 (Abstract)"), node("pre", cand.abstract));
    }
    const actions = node("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:12px";
    if (cand.url) {
      const a = node("a", "↗ 打开 PubMed 原文页", "wb-btn primary sm");
      a.href = cand.url; a.target = "_blank"; a.rel = "noopener";
      actions.append(a);
    }
    if (cand.pmid === "31422865") {
      const b = node("button", "🔎 抽查核验记录 Tian2019_MAT2A ›", "wb-btn sm");
      b.type = "button";
      b.addEventListener("click", () => openSpotCheckById("Tian2019_MAT2A"));
      actions.append(b);
    } else if (cand.pmid === "34031600") {
      const b = node("button", "🔎 抽查图谱记录 Tian2021_CREBBP ›", "wb-btn sm");
      b.type = "button";
      b.addEventListener("click", () => openSpotCheckById("Tian2021_CREBBP"));
      actions.append(b);
    }
    dialogBody.append(actions);
  }

  function renderRunMindmap() {
    canvasNodesLayer.replaceChildren();
    const discoverSt = dagStates.discover || "idle";
    const geoSt = dagStates.geo || "idle";
    const llmSt = dagStates.llm || "idle";
    const prepSt = dagStates.prepare || "idle";
    const verSt = dagStates.verify || "idle";
    const compSt = dagStates.compute || "idle";
    const expSt = dagStates.export || "idle";

    const showAll = !progressiveMode;
    const isCustom = Boolean(runBoard.isCustomTopic);
    const activeQuery = runBoard.query || "(neuronal differentiation OR human neurons) AND single-cell AND CRISPRi";
    const candList = isCustom && Array.isArray(runBoard.candidates) && runBoard.candidates.length
      ? runBoard.candidates
      : (() => {
          const candMap = new Map(DEFAULT_CANDIDATES.map(c => [c.pmid, { ...c }]));
          if (Array.isArray(runBoard.candidates)) {
            for (const c of runBoard.candidates) {
              const prev = candMap.get(c.pmid) || {};
              candMap.set(c.pmid, { ...prev, ...c });
            }
          }
          return [
            candMap.get("32887689"),
            candMap.get("31422865"),
            ...[...candMap.values()].filter(c => c.pmid !== "32887689" && c.pmid !== "31422865").slice(0, 2),
          ].filter(Boolean);
        })();
    const primaryCand = candList[0] || DEFAULT_CANDIDATES[0];
    const secondaryCand = candList[1] || DEFAULT_CANDIDATES[1];
    const otherCands = candList.slice(2, 4);

    const paperFound = Boolean(runBoard.paper?.pmid);
    const pmid = runBoard.paper?.pmid || primaryCand.pmid;
    const paperTitle = runBoard.paper?.title || primaryCand.title;
    const totalHits = Math.max(runBoard.hits || 0, candList.length);

    // Node 1: PubMed Multi-Paper Topic Query
    const c1 = makeCanvasCard({
      x: 20, y: 230, w: 252,
      kicker: "01 · PubMed 主题检索 (Skill 1 · 发现)",
      badge: discoverSt === "ok" ? `✓ 命中 ${totalHits} 篇候选` : (discoverSt === "running" ? "◉ 检索中…" : `命中 ${totalHits} 篇候选`),
      badgeState: discoverSt === "running" ? "running" : "ok",
      title: isCustom ? "自定义主题实时 PubMed 检索" : "神经分化单细胞 CRISPRi 主题检索",
      state: discoverSt,
      onClick: () => runBoard.discoverEventId ? inspectCall(runBoard.discoverEventId) : triggerStartRun(),
    });
    c1.append(node("p", "Query: " + activeQuery, "canvas-node-sub"));
    if (showAll || discoverSt === "ok") {
      const screen1 = node("div", null, "canvas-screen-box");
      screen1.innerHTML = isCustom
        ? `<b>实时联网检索：</b>PubMed 命中 <b>${totalHits}</b> 篇 → 抓取前 <b>${candList.length}</b> 篇元数据并实时进入 PMC 全文与 GEO 编号提取`
        : `<b>Skill 1 文献筛除漏斗：</b>初检 36 篇 → <span class="rej">✕ 筛除 24 篇</span>（非单细胞 / 非 CRISPRi / 缺公开表达矩阵）→ <span class="keep">✓ 入选 12 篇</span>`;
      c1.append(screen1);
      c1.append(node("p", isCustom ? "新主题端到端在线抓论文、抽 GEO 并导出汇总表。" : "本轮聚焦：2 篇入选展示（Lalli 2020 端到端实跑 + Tian 2019 归档），2 篇分流待扩。", "canvas-abstract-snippet"));
    } else {
      c1.append(node("p", "正在实时调用 NCBI PubMed ESearch / EFetch 检索候选文献，结果返回后将展开筛除漏斗…", "canvas-abstract-snippet"));
    }
    const m1 = node("div", null, "canvas-node-meta");
    m1.append(
      node("span", runBoard.discoverElapsed != null ? `耗时 ${runBoard.discoverElapsed.toFixed(2)}s` : "discover_papers.py"),
      node("span", runBoard.discoverEventId ? "查回执 ›" : "点击实跑 ›", "canvas-node-link")
    );
    c1.append(m1);

    const rejectedSet = new Set(runBoard.rejectedPmids || []);
    const activeIdx = isCustom ? Math.min(runBoard.activeCandidateIdx || 0, Math.max(0, candList.length - 1)) : 0;
    const p1Rejected = isCustom && rejectedSet.has(String(primaryCand.pmid));
    const p2Active = isCustom && activeIdx === 1;
    const p2Rejected = isCustom && rejectedSet.has(String(secondaryCand.pmid));

    // Node 2A: HERO PAPER #1
    const cPaper = makeCanvasCard({
      x: 320, y: 16, w: 388,
      kicker: isCustom ? `入选篇 #1 · PMID ${primaryCand.pmid} · 实时命中` : `入选篇 #1 · PMID ${pmid} · Lalli 2020`,
      badge: p1Rejected ? "✕ 初审未通过 · 已切下篇" : (paperFound ? "✓ 本轮实时深挖" : (discoverSt === "running" ? "◉ 正在解析…" : "本轮实跑目标")),
      badgeState: p1Rejected ? "warn" : (paperFound ? "ok" : discoverSt),
      title: isCustom ? primaryCand.title : paperTitle,
      state: p1Rejected ? "failed" : (paperFound ? "ok" : discoverSt),
      extraClass: "hero-paper",
      onClick: () => openPaperDetailModal(isCustom ? primaryCand : (runBoard.paper || primaryCand), runBoard.paper?.receiptUrl),
    });
    if (isCustom) {
      cPaper.append(node("p", (runBoard.paper?.abstract || primaryCand.abstract || "正在抓取实时论文摘要…").slice(0, 175) + "…", "canvas-node-sub"));
    } else {
      const bullets = document.createElement("ul");
      bullets.className = "canvas-paper-bullets";
      bullets.innerHTML = `
        <li><b>研究对象：</b>分化中人源神经元（LUHMES），单细胞 CRISPRi 敲低 13 个 ASD 风险基因。</li>
        <li><b>核心发现：</b>揭示延缓/加速神经分化两大收敛模块；ADNP、ARID1B 等 5 基因汇聚调控细胞周期与祖细胞增殖。</li>`;
      cPaper.append(bullets);
    }
    const mPaper = node("div", null, "canvas-node-meta");
    const pubLink = node("a", "PubMed 原文 ↗", "canvas-node-link");
    pubLink.href = runBoard.paper?.url || primaryCand.url;
    pubLink.target = "_blank";
    pubLink.rel = "noopener";
    mPaper.append(node("span", isCustom ? "实时 PubMed 命中 · 点击看完整摘要" : "Genome Res 2020 · 点击看完整摘要"), pubLink);
    cPaper.append(mPaper);

    // Node 2B: SELECTED PAPER #2
    const cPaper2 = makeCanvasCard({
      x: 320, y: 318, w: 388,
      kicker: isCustom ? `入选篇 #2 · PMID ${secondaryCand.pmid} · ${p2Active ? "当前接管实跑" : "同主题候选"}` : `入选篇 #2 · PMID ${secondaryCand.pmid} · Tian 2019`,
      badge: p2Rejected ? "✕ 初审未通过 · 已切下篇" : (p2Active ? "◉ 自动接管运行中" : (isCustom ? "✓ 已入主题汇总" : "✓ 同主题归档核验")),
      badgeState: p2Rejected ? "warn" : (p2Active ? "running" : "ok"),
      title: secondaryCand.title,
      state: p2Rejected ? "failed" : (p2Active ? "running" : "ok"),
      extraClass: p2Active ? "hero-paper" : "secondary-paper",
      onClick: () => openCandidatePaperModal(secondaryCand),
    });
    cPaper2.append(node("p", isCustom ? ((secondaryCand.abstract || "同主题实时检索命中的候选论文，已纳入本轮文献汇总表。").slice(0, 125) + "…") : secondaryCand.zh_summary, "canvas-node-sub"));
    const mPaper2 = node("div", null, "canvas-node-meta");
    if (isCustom) {
      const pub2 = node("a", "PubMed 原文 ↗", "canvas-node-link");
      pub2.href = secondaryCand.url || "#"; pub2.target = "_blank"; pub2.rel = "noopener";
      mPaper2.append(node("span", "实时 PubMed 候选 · 点击看摘要"), pub2);
    } else {
      const spotBtn2 = node("button", "🔎 抽查 Tian2019_MAT2A ›", "wb-btn sm ghost");
      spotBtn2.type = "button";
      spotBtn2.style.padding = "3px 8px";
      spotBtn2.addEventListener("click", evt => { evt.stopPropagation(); openSpotCheckById("Tian2019_MAT2A"); });
      mPaper2.append(node("span", "Neuron 2019 · iPSC 神经元"), spotBtn2);
    }
    cPaper2.append(mPaper2);

    // Node 2C & 2D: Screened-out / Archived Sibling Candidates
    const siblingNodes = [];
    otherCands.forEach((cand, idx) => {
      const sx = 320 + idx * 199;
      const sy = 548;
      const cSib = makeCanvasCard({
        x: sx, y: sy, w: 189,
        kicker: `候选 #${idx + 3} · PMID ${cand.pmid}`,
        badge: isCustom ? "已入汇总表" : (cand.role === "atlas_archived" ? "已入图谱" : "分流待扩"),
        badgeState: isCustom ? "ok" : "warn",
        title: cand.title,
        extraClass: "sibling-paper",
        onClick: () => openCandidatePaperModal(cand),
      });
      const mSib = node("div", null, "canvas-node-meta");
      mSib.append(node("span", isCustom ? "实时 PubMed" : (cand.role === "atlas_archived" ? "Tian 2021" : "2024 新文献")), node("span", "看摘要 ›", "canvas-node-link"));
      cSib.append(mSib);
      siblingNodes.push(cSib);
    });

    // Node 3: Full-text Intake & LLM Review (Top Right)
    const intakeDone = Boolean(runBoard.intake && runBoard.intake.fulltext != null);
    const cIntake = makeCanvasCard({
      x: 760, y: 12, w: 348,
      kicker: "03 · 正文抓取 · 证据提取 & 初审 (Skill 1 · 解析)",
      badge: intakeDone ? "✓ PMC 全文已落盘" : ((runBoard.intake || geoSt === "running") ? "◉ 抓取中…" : "全文+补材"),
      badgeState: intakeDone ? "ok" : (runBoard.intake ? "running" : geoSt),
      title: "全文 XML · 补充材料防反爬 · 准入初审",
      state: intakeDone ? "ok" : ((runBoard.intake || llmSt === "running") ? "running" : geoSt),
      onClick: () => {
        const eid = runBoard.llm?.eventId || runBoard.intake?.eventId;
        if (eid) inspectCall(eid);
      },
    });
    const suppNote = intakeDone
      ? `PMC 原文 XML 已获取（${runBoard.intake.fulltext} 篇）；${runBoard.intake.unavailableCount ?? 0}/${runBoard.intake.supplementsCount ?? 0} 份补充表遇 HTML 验证页已拦截并记入 limitations。`
      : (runBoard.intake
        ? "正在实时抓取 PMC 开放全文 XML、切分章节并检测补充材料可访问性…"
        : "抓取 PMC 开放全文 XML、切分章节与候选证据句，拦截反爬 HTML 假补材并留痕。");
    cIntake.append(node("p", suppNote, "canvas-node-sub"));
    const makePreviewBtn = (label, filePath, title, fallbacks = []) => {
      const b = node("button", label, "canvas-file-btn");
      b.type = "button";
      b.title = "点击直接在线预览该原始文件";
      b.addEventListener("click", evt => {
        evt.stopPropagation();
        inspectFile(title || label, filePath, fallbacks);
      });
      return b;
    };

    if (showAll || intakeDone) {
      const fIntake = node("div", null, "canvas-file-tags");
      const fallbackIntake = "reports/workflow_runs/classroom-live/20261208-012509-d84c623a/paper-intake/intake.json";
      const fallbackXml = "reports/workflow_runs/classroom-live/20261207-005131-fca26730/paper-intake/32887689/article.xml";
      const fallbackEv = "reports/workflow_runs/classroom-live/20261207-005131-fca26730/paper-intake/32887689/evidence-candidates.json";
      const fallbackCand = "reports/workflow_runs/classroom-live/20261208-012509-d84c623a/paper-intake/candidates.json";
      const intakeFiles = runBoard.intake?.files || {};
      const intakeFallbackUrl = (currentRun && !isCustom) ? `reports/workflow_runs/classroom-live/${currentRun}/paper-intake/intake.json` : fallbackIntake;
      fIntake.append(
        makePreviewBtn("📄 article.xml / intake 摘要", intakeFiles["论文原文 XML"] || intakeFiles["全文 XML"] || fallbackXml, "论文全文 XML / Intake 摘要", [fallbackXml, intakeFiles["论文材料获取回执"], intakeFallbackUrl]),
        makePreviewBtn("📑 intake.json 抓取回执", intakeFiles["论文材料获取回执"] || intakeFallbackUrl, "PMC 全文与补充材料抓取回执", [fallbackIntake]),
        makePreviewBtn("🔎 evidence-candidates.json", intakeFiles["候选证据段落"] || intakeFiles["候选证据"] || fallbackEv, "候选证据句索引", [fallbackEv, fallbackCand]),
      );
      cIntake.append(fIntake);
    }
    const llmText = runBoard.llm
      ? (runBoard.llm.eligible ? `✓ ${runBoard.llm.label} 初审通过` : `⚠ ${runBoard.llm.label} 标记证据不足`)
      : (llmSt === "skipped" ? "– 本机固定流程跳过 LLM 门控" : "可选 Bohr / DeepSeek 初审");
    const mIntake = node("div", null, "canvas-node-meta");
    mIntake.append(node("span", llmText), node("span", runBoard.intake ? "查详情 ›" : "", "canvas-node-link"));
    cIntake.append(mIntake);

    // Node 4: GEO Public Dataset Linking & Schema Construction (Middle Right)
    const liveGeoAcc = runBoard.geo?.sample || (isCustom ? "实时提取 GEO…" : "GSM4219576");
    const cGeo = makeCanvasCard({
      x: 760, y: 266, w: 348,
      kicker: isCustom ? "04 · 实时 GEO 仓库定位 & 候选打包 (Skill 1)" : "04 · 公共数据关联 & 6跳全链路 (Skill 1 · 联接)",
      badge: prepSt === "ok" ? (isCustom ? "✓ 已打包交接" : "✓ 已对齐细胞") : (prepSt === "running" || geoSt === "running" ? "◉ 匹配中…" : liveGeoAcc),
      badgeState: prepSt === "ok" ? "ok" : (prepSt === "running" ? "running" : geoSt),
      title: runBoard.geo?.title || (isCustom ? `GEO 实时定位：${liveGeoAcc}` : "GEO 矩阵关联 · 研究共享层 vs 单扰动层"),
      state: prepSt === "ok" ? "ok" : geoSt,
      onClick: () => {
        const eid = runBoard.prepare?.eventId || runBoard.geo?.eventId;
        if (eid) inspectCall(eid);
      },
    });
    const prepDone = showAll || prepSt === "ok";
    if (isCustom) {
      const geoDescCustom = prepDone
        ? `已从新论文 PMID ${pmid} 全文/摘要中实时提取公开仓库编号 ${liveGeoAcc}，并完成结构化候选交接打包。`
        : `正在实时从 PMID ${pmid} 全文/摘要提取 GEO 编号、拉取 NCBI 元数据并下载轻量级公开补充文件…`;
      cGeo.append(node("p", geoDescCustom, "canvas-node-sub"));
      if (prepDone) {
        const chainCustom = node("div", null, "canvas-chain-strip");
        chainCustom.innerHTML = `
          <span>📄 实时论文<br><b>PMID ${pmid}</b></span><i>→</i>
          <span>🧪 实时 GEO<br><b>${liveGeoAcc}</b></span><i>→</i>
          <span>📑 全文解析<br><b>PMC XML</b></span><i>→</i>
          <span>📦 候选交接<br><b>${candList.length} 篇文献</b></span>
        `;
        cGeo.append(chainCustom);
        const fGeo = node("div", null, "canvas-file-tags");
        if (currentRun) {
          fGeo.append(
            makePreviewBtn("📦 topic-handoff.json 主题交接包 ↗", `reports/workflow_runs/classroom-live/${currentRun}/topic-handoff.json`, "自定义主题候选交接包 (topic-handoff.json)"),
            makePreviewBtn("📄 paper-discovery.json 检索回执 ↗", `reports/workflow_runs/classroom-live/${currentRun}/paper-discovery.json`, "PubMed 实时检索回执 (paper-discovery.json)"),
          );
        }
        if (runBoard.geo?.sample && /^GS[EM]\d+/.test(runBoard.geo.sample)) {
          const gLink = node("a", `🌐 打开 NCBI ${runBoard.geo.sample} ↗`, "canvas-file-btn");
          gLink.href = `https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${runBoard.geo.sample}`;
          gLink.target = "_blank"; gLink.rel = "noopener";
          gLink.addEventListener("click", evt => evt.stopPropagation());
          fGeo.append(gLink);
        }
        cGeo.append(fGeo);
      }
      const mGeo = node("div", null, "canvas-node-meta");
      mGeo.append(node("span", prepDone ? `Skill 1 实时联接 · ${candList.length} 篇候选` : "正在抓取 GEO 与打包候选…"), node("span", prepDone ? "查联接 ›" : "", "canvas-node-link"));
      cGeo.append(mGeo);
    } else {
      const geoDesc = prepDone
        ? `源矩阵 ${formatDims(runBoard.prepare?.shape || [4683, 33756])}（Homo sapiens）· 已打通 6 跳全链路并打包交接。`
        : "正在读取 GEO GSM4219576 原始矩阵、条码与作者 sgRNA 注释，执行单细胞过滤与条码对齐…";
      cGeo.append(node("p", geoDesc, "canvas-node-sub"));
      if (prepDone) {
        const screen4 = node("div", null, "canvas-screen-box");
        screen4.innerHTML = `<b>Skill 1 实验/细胞筛除：</b>原始 4,683 细胞 → <span class="rej">✕ 筛除 2,247 个</span>（无 sgRNA 标签 / 多向导 doublet 冲突）→ <span class="keep">✓ 保留 2,436 个唯一单标细胞</span>（点击下方文件可直接预览）`;
        cGeo.append(screen4);
        const chainStrip = node("div", null, "canvas-chain-strip");
        chainStrip.innerHTML = `
          <span>📄 论文<br><b>Lalli2020</b></span><i>→</i>
          <span>🧪 实验<br><b>GSM4219576</b></span><i>→</i>
          <span>🎯 sgRNA/基因<br><b>ADNP/CTNND2</b></span><i>→</i>
          <span>🟣 扰动细胞<br><b>185 / 140</b></span><i>→</i>
          <span>⚪ 对照细胞<br><b>263 NTC</b></span><i>→</i>
          <span>🧬 表达矩阵<br><b>33756×4683</b></span>
        `;
        cGeo.append(chainStrip);
        const fGeo = node("div", null, "canvas-file-tags");
        fGeo.append(
          makePreviewBtn("🧬 matrix_fresh.mtx.gz ↗", "data/GSM4219576/GSM4219576_Run2_matrix_fresh.mtx.gz", "原始稀疏计数矩阵 (GSM4219576_Run2_matrix_fresh.mtx.gz)"),
          makePreviewBtn("🏷️ Cell_Guide_Lookup.csv.gz ↗", "data/GSM4219576/GSM4219576_Run2_Cell_Guide_Lookup.csv.gz", "作者细胞-向导映射表 (GSM4219576_Run2_Cell_Guide_Lookup.csv.gz)"),
          makePreviewBtn("📦 lalli-handoff.json ↗", currentRun ? `reports/workflow_runs/classroom-live/${currentRun}/lalli-handoff.json` : "reports/workflow_runs/classroom-live/20261207-151300-full14/lalli-handoff.json", "Skill 1 候选交接包 (lalli-handoff.json)"),
        );
        cGeo.append(fGeo);
      }
      const mGeo = node("div", null, "canvas-node-meta");
      mGeo.append(node("span", prepDone ? "Skill 1 全链路打通 · 3 候选条件" : "正在执行单标过滤与矩阵对齐…"), node("span", prepDone ? "查联接 ›" : "", "canvas-node-link"));
      cGeo.append(mGeo);
    }

    // Node 5: Verified Perturbation Conditions & 7 Hard Checks (Bottom Right — Skill 2 Gold Theme)
    const customDlCount = Number(runBoard.geo?.downloadedCount || 0);
    const customSuppTotal = Number(runBoard.geo?.supplementaryTotal || 0);
    const customVerifiedCount = isCustom ? (runBoard.records?.length || 0) : 0;
    const cGenes = makeCanvasCard({
      x: 760, y: 744, w: 348,
      kicker: isCustom ? "05 · Skill 2 在线数据核验 & 准入判定" : "05 · 七道硬核验 & 响应重算 (Skill 2 · 核验闸门)",
      badge: isCustom ? (verSt === "ok" ? (customVerifiedCount > 0 ? `✓ Skill 2 通过 · ${customVerifiedCount} 条实测` : (customDlCount > 0 ? `✓ 已在线下载 ${customDlCount} 份 GEO` : "✓ 诚实门控拦截")) : "◉ 核验中…") : (compSt === "ok" ? "✓ 准入重算通过" : (verSt === "running" || compSt === "running" ? "◉ 核验计算中…" : "7 道断言")),
      badgeState: isCustom ? (verSt === "ok" ? ((customVerifiedCount > 0 || customDlCount > 0) ? "ok" : "warn") : verSt) : (compSt === "ok" ? "warn" : (verSt === "running" || compSt === "running" ? "running" : verSt)),
      title: isCustom ? (customVerifiedCount > 0 ? `Skill 2 核验通过 · ${liveGeoAcc} 实测产出 ${customVerifiedCount} 条记录` : (customDlCount > 0 ? `已联网下载 ${customDlCount} 份 GEO 数据 · SHA-256 通过` : "新主题大矩阵保留直链 · 诚实门控不编造")) : "映射/批次/索引 7 道核验 · 同批次 NTC 响应",
      state: (isCustom ? verSt : compSt) === "ok" ? "ok" : verSt,
      extraClass: "skill2-card",
      onClick: () => {
        const eid = runBoard.computeEventId || nodeToEventId.get("verify");
        if (eid) inspectCall(eid);
      },
    });
    const step5Done = showAll || (isCustom ? verSt === "ok" : compSt === "ok");
    if (!step5Done) {
      cGenes.append(node("p", isCustom
        ? "正在执行 Skill 2 独立核验，解析在线下载的 GEO 原始文件、核对 SHA-256 与分组互斥…"
        : "正在执行 read_record() 7 道硬核验断言与同批次 CP10K + log1p 逐基因响应重算…", "canvas-node-sub"));
      const mWait5 = node("div", null, "canvas-node-meta");
      mWait5.append(node("span", "等待核验与重算返回…"), node("span", ""));
      cGenes.append(mWait5);
    } else if (isCustom) {
      const gateBoxC = node("div", null, "canvas-skill2-box");
      if (customVerifiedCount > 0) {
        gateBoxC.innerHTML = `<b>✅ Skill 2 端到端核验通过：</b>已实时检索 <b>${candList.length}</b> 篇论文、联网下载 <b>${liveGeoAcc}</b>（${customDlCount} 份原始文件），完成 SHA-256 / 非空 / 去重 / 数值断言，实测产出 <b>${customVerifiedCount}</b> 条验证记录！`;
      } else if (customDlCount > 0) {
        gateBoxC.innerHTML = `<b>✅ Skill 2 在线下载核验通过：</b>已实证检索 <b>${candList.length}</b> 篇论文，定位 <b>${liveGeoAcc}</b> 并直接联网下载 <b>${customDlCount}</b> 份原始文件（共 ${customSuppTotal} 份，已完成 SHA-256 校验）。`;
      } else {
        gateBoxC.innerHTML = `<b>⚡ Skill 2 诚实准入闸门：</b>已实证检索 <b>${candList.length}</b> 篇论文并定位 <b>${liveGeoAcc}</b>；因对应原始矩阵超过 25MB 课堂在线下载上限（已保留 GEO 直链），系统诚实定级为 <span class="rej">linked_only_pending_matrix</span>，绝不凭空编造基因响应数字。`;
      }
      cGenes.append(gateBoxC);
      if (customVerifiedCount > 0) {
        const geneRowC = node("div", null, "canvas-gene-row");
        geneRowC.style.maxHeight = "190px";
        geneRowC.style.overflowY = "auto";
        for (const g of runBoard.records) {
          const chip = node("button", null, "canvas-gene-chip");
          chip.type = "button";
          chip.innerHTML = `<strong>${g.gene}</strong><span>${g.n_perturbed} vs ${g.n_control}</span>`;
          chip.addEventListener("click", evt => {
            evt.stopPropagation();
            if (currentRun) inspectFile(`${g.record_id} 实测核验记录`, `reports/workflow_runs/classroom-live/${currentRun}/topic-verified-records.json`);
          });
          geneRowC.append(chip);
        }
        cGenes.append(geneRowC);
      }
      const fGenesC = node("div", null, "canvas-file-tags");
      if (currentRun) {
        if (customVerifiedCount > 0) {
          fGenesC.append(
            makePreviewBtn("✅ topic-verified-records.json ↗", `reports/workflow_runs/classroom-live/${currentRun}/topic-verified-records.json`, "Skill 2 实测验证记录 (topic-verified-records.json)")
          );
        }
        fGenesC.append(
          makePreviewBtn("🧾 topic-receipt.json 核验回执 ↗", `reports/workflow_runs/classroom-live/${currentRun}/topic-receipt.json`, "Skill 2 核验回执 (topic-receipt.json)"),
          makePreviewBtn("🛡️ read_record.py 校验器 ↗", "scripts/read_record.py", "七道硬核验读取器 (scripts/read_record.py)"),
        );
      }
      cGenes.append(fGenesC);
      const mGenesC = node("div", null, "canvas-node-meta");
      mGenesC.append(node("span", customVerifiedCount > 0 ? "Skill 2 全链路实测通过" : "宁缺毋滥 · 诚实留痕"), node("span", "点击看核验回执 ›", "canvas-node-link"));
      cGenes.append(mGenesC);
    } else {
      const gateBox = node("div", null, "canvas-skill2-box");
      gateBox.innerHTML = `<b>⚡ Skill 2 独立核验闸门：</b>非空 ✓ · 去重 ✓ · 零交集 ✓ · 尺度证明 ✓；任一项缺证立即拦截为 <span class="rej">linked_only</span> 并沿上方红线退回 Skill 1 补证。`;
      cGenes.append(gateBox);
      const geneRow = node("div", null, "canvas-gene-row");
      const defaultGenes = [
        { record_id: "lalli2020_Run2_ADNP", gene: "ADNP", n_perturbed: 185, n_control: 263 },
        { record_id: "lalli2020_Run2_ARID1B", gene: "ARID1B", n_perturbed: 130, n_control: 263 },
        { record_id: "lalli2020_Run2_CHD8", gene: "CHD8", n_perturbed: 279, n_control: 263 },
      ];
      const geneList = runBoard.records.length ? runBoard.records : defaultGenes;
      for (const g of geneList) {
        const cond = liveSummary?.conditions?.find(c => c.target === g.gene);
        const deltaStr = cond?.target_effect ? `Δ=${cond.target_effect.delta.toFixed(2)}` : `${g.n_perturbed} vs ${g.n_control}`;
        const chip = node("button", null, "canvas-gene-chip");
        chip.type = "button";
        chip.innerHTML = `<strong>${g.gene}</strong><span>${deltaStr}</span>`;
        chip.addEventListener("click", evt => {
          evt.stopPropagation();
          openSpotCheckById(g.record_id);
        });
        geneRow.append(chip);
      }
      cGenes.append(geneRow);
      const fGenes = node("div", null, "canvas-file-tags");
      fGenes.append(
        makePreviewBtn("🛡️ read_record.py ↗", "scripts/read_record.py", "七道硬核验读取器 (scripts/read_record.py)"),
        makePreviewBtn("🧾 lalli-receipt.json ↗", "reports/workflow_runs/classroom-live/20261207-151300-full14/lalli-receipt.json", "Skill 2 准入核验回执 (lalli-receipt.json)"),
        makePreviewBtn("📊 CTNND2_response.csv ↗", "reports/workflow_runs/classroom-live/20261207-151300-full14/lalli2020_Run2_CTNND2_response.csv", "逐基因响应表 (lalli2020_Run2_CTNND2_response.csv)"),
      );
      cGenes.append(fGenes);
      const mGenes = node("div", null, "canvas-node-meta");
      mGenes.append(node("span", "点击基因芯片抽查双层溯源"), node("span", "CP10K + log1p"));
      cGenes.append(mGenes);
    }

    // Node 6: Model-Ready Export & Anti-Leakage Firewall (Far Right — Skill 2 Gold Theme)
    const cExport = makeCanvasCard({
      x: 1172, y: 210, w: 336,
      kicker: isCustom ? "06 · 实时主题文献与数据汇总导出" : "06 · 模型就绪导出 & 零泄漏防火墙 (Skill 2 · 导出)",
      badge: expSt === "ok" ? "✓ SHA256 匹配" : (expSt === "running" ? "◉ 校验中…" : (isCustom ? "CSV + JSON" : "4 键白名单")),
      badgeState: expSt === "ok" ? "warn" : expSt,
      title: isCustom ? "新主题结构化文献汇总表 & SHA256 封条" : "Input / Target 数值数组 · 防泄漏校验",
      state: expSt,
      extraClass: "skill2-card",
      onClick: () => {
        if (runBoard.exportInfo?.eventId) inspectCall(runBoard.exportInfo.eventId);
        else if (!byId("live-result").hidden) byId("live-result").scrollIntoView({ behavior: "smooth" });
      },
    });
    const step6Done = showAll || expSt === "ok";
    if (!step6Done) {
      cExport.append(node("p", isCustom
        ? "正在汇总实时检索文献、GEO 编号并生成 SHA256 校验指纹…"
        : "正在执行 SHA256 指纹核验、101,268 次逐基因复算与 4 键白名单防泄漏校验…", "canvas-node-sub"));
      const mWait6 = node("div", null, "canvas-node-meta");
      mWait6.append(node("span", "校验与导出执行中…"), node("span", ""));
      cExport.append(mWait6);
    } else if (isCustom) {
      cExport.append(node("p", `已将本轮实时检索的 ${candList.length} 篇论文、提取到的 GEO 编号（${liveGeoAcc}）与摘要汇总导出为 CSV + JSON，并生成 SHA256 指纹校验。`, "canvas-node-sub"));
      const fExpC = node("div", null, "canvas-file-tags");
      if (currentRun) {
        fExpC.append(
          makePreviewBtn("📊 topic-papers-summary.csv 文献汇总表 ↗", `reports/workflow_runs/classroom-live/${currentRun}/topic-papers-summary.csv`, "实时主题文献汇总表 (topic-papers-summary.csv)"),
          makePreviewBtn("✅ topic-summary.json 摘要报告 ↗", `reports/workflow_runs/classroom-live/${currentRun}/topic-summary.json`, "实时主题结构化摘要 (topic-summary.json)"),
          makePreviewBtn("🔐 response-sha256.txt 指纹封条 ↗", `reports/workflow_runs/classroom-live/${currentRun}/response-sha256.txt`, "产物 SHA256 指纹 (response-sha256.txt)"),
        );
      }
      cExport.append(fExpC);
      const mExpC = node("div", null, "canvas-node-meta");
      mExpC.append(node("span", "validate-compare-export"), node("span", "点击文件直接预览 ›", "canvas-node-link"));
      cExport.append(mExpC);
    } else {
      cExport.append(node("p", runBoard.exportInfo
        ? `导出维度 ${formatDims(runBoard.exportInfo.shape)}，${runBoard.exportInfo.hashes} 份响应 CSV 指纹一致，101,268 次逐基因复算零误差；4 键白名单 + split_group 锁死零泄漏。`
        : "导出 3 × 33,756 维标准 Input（对照基线）/ Target（Δ 响应）数组；4 键白名单与 split_group 杜绝数据泄漏。", "canvas-node-sub"));
      const fExp = node("div", null, "canvas-file-tags");
      const runDir = currentRun ? `reports/workflow_runs/classroom-live/${currentRun}` : "reports/workflow_runs/classroom-live/20261207-151300-full14";
      const fbDir = "reports/workflow_runs/classroom-live/20261207-151300-full14";
      fExp.append(
        makePreviewBtn("📋 records.json 结构化记录 ↗", `${runDir}/records.json`, "结构化记录 (records.json)", [`${fbDir}/records.json`]),
        makePreviewBtn("📦 lalli-model-arrays.npz 模型数组 ↗", `${runDir}/lalli-model-arrays.npz`, "模型数组 Input / Target (lalli-model-arrays.npz)", [`${fbDir}/lalli-model-arrays.npz`]),
        makePreviewBtn("✅ lalli-validation.json 导出校验 ↗", `${runDir}/lalli-validation.json`, "SHA256 与防泄漏校验报告 (lalli-validation.json)", [`${fbDir}/lalli-validation.json`]),
        makePreviewBtn("📗 最终汇总表.xlsx ↗", "reports/ECE449_CRISPRi_Perturbation_Dataset_Final.xlsx", "最终版汇总数据集 (ECE449_CRISPRi_Perturbation_Dataset_Final.xlsx)"),
        makePreviewBtn("📜 events.jsonl 执行日志 ↗", `${runDir}/events.jsonl`, "全流程可复现执行日志 (events.jsonl)", [`${fbDir}/events.jsonl`]),
        makePreviewBtn("🔒 classroom_validate.py ↗", "scripts/classroom_validate.py", "4 键白名单防泄漏校验器 (scripts/classroom_validate.py)"),
      );
      cExport.append(fExp);
      const mExp = node("div", null, "canvas-node-meta");
      mExp.append(node("span", "validate-compare-export"), node("span", runBoard.exportInfo ? "查校验 ›" : "", "canvas-node-link"));
      cExport.append(mExp);
    }

    const show1 = showAll || discoverSt !== "idle" || rows.size > 0;
    const show2 = showAll || (show1 && (discoverSt === "ok" || paperFound));
    const show3 = showAll || (show2 && (Boolean(runBoard.intake) || llmSt !== "idle"));
    const show4 = showAll || (show2 && (Boolean(runBoard.geo) || Boolean(runBoard.prepare) || prepSt !== "idle"));
    const show5 = showAll || (show4 && prepSt === "ok" && (verSt !== "idle" || compSt !== "idle"));
    const show6 = showAll || (show5 && (compSt === "ok" || (isCustom && verSt === "ok")) && (expSt !== "idle" || Boolean(runBoard.exportInfo) || completed));

    if (!show1) {
      const boot = makeCanvasCard({
        x: 420, y: 260, w: 420,
        kicker: "LIVE RUN INITIALIZING",
        badge: "◉ 启动中…",
        badgeState: "running",
        title: "已清空画板，正在从零启动端到端实跑…",
        state: "running",
      });
      boot.append(node("p", "节点将按 Skill 1（检索 → 全文解析 → 6跳数据关联）→ Skill 2（7道硬核验 ⇄ 退回补证 → 零泄漏导出）的真实执行顺序逐个出现。", "canvas-node-sub"));
      canvasNodesLayer.append(boot);
      canvasBounds = { width: 1260, height: 640 };
      drawCanvasEdges([]);
      return;
    }

    const activeNodes = [];
    const activeEdges = [];
    if (show1) activeNodes.push(c1);
    if (show2) {
      activeNodes.push(cPaper, cPaper2, ...siblingNodes);
      activeEdges.push(
        { x1: 272, y1: 280, x2: 320, y2: 145, state: discoverSt === "ok" ? "ok" : discoverSt },
        { x1: 272, y1: 310, x2: 320, y2: 396, state: "search" },
        { x1: 272, y1: 334, x2: 320, y2: 596, state: "" },
      );
    }
    const activePaperY1 = activeIdx === 1 ? 390 : (activeIdx >= 2 ? 590 : 110);
    const activePaperY2 = activeIdx === 1 ? 430 : (activeIdx >= 2 ? 610 : 162);
    if (show3) {
      activeNodes.push(cIntake);
      activeEdges.push({ x1: 708, y1: activePaperY1, x2: 760, y2: 120, state: intakeDone ? "ok" : geoSt });
    }
    if (show4) {
      activeNodes.push(cGeo);
      activeEdges.push({ x1: 708, y1: activePaperY2, x2: 760, y2: 384, state: prepSt === "ok" ? "ok" : geoSt });
    }
    if (show5) {
      activeNodes.push(cGenes);
    }
    if (show6) {
      activeNodes.push(cExport);
      activeEdges.push(
        { x1: 1108, y1: 120, x2: 1172, y2: 295, state: expSt === "ok" ? "ok" : (intakeDone ? "ok" : "") },
        { x1: 1108, y1: 384, x2: 1172, y2: 365, state: expSt === "ok" ? "ok" : prepSt },
        { x1: 1108, y1: 860, x2: 1172, y2: 435, state: expSt === "ok" ? "ok" : compSt },
      );
    }

    canvasNodesLayer.append(...activeNodes);
    if (show4 && show5) {
      const y4Bottom = cGeo.offsetTop + cGeo.offsetHeight;
      const y5Top = Math.max(y4Bottom + 86, cGenes.offsetTop);
      cGenes.style.top = y5Top + "px";
      const midY = Math.round((y4Bottom + y5Top) / 2);
      activeEdges.push(
        { kind: "handoff", d: `M 822 ${y4Bottom} L 822 ${y5Top - 4}`, label: "handoff 交接包 ↓", lx: 822, ly: midY },
        { kind: "feedback", d: `M 1034 ${y5Top} L 1034 ${y4Bottom + 4}`, label: "↺ 不通过 · 退回 Skill 1 补证", lx: 1034, ly: midY },
      );
    }
    canvasBounds = { width: 1544, height: Math.max(1180, show5 ? (cGenes.offsetTop + cGenes.offsetHeight + 48) : 1180) };
    drawCanvasEdges(activeEdges);
  }

  function openSearchedPaperModal(item) {
    const scr = item.screening;
    const kindText = scr ? `${scr.label} (${scr.score}分) · ${item.publication_year || "年份未知"}` : `联网检索命中 · ${item.publication_year || "年份未知"}`;
    openMainDialog(item.title || "未提供标题", kindText);
    if (scr) {
      const sbox = node("div", null, "wb-qa-card");
      sbox.style.marginBottom = "10px";
      sbox.append(
        node("strong", `自动初筛判定：${scr.label}（评分 ${scr.score} / 100）`),
        node("p", `${scr.reason}${scr.signals?.length ? "  [" + scr.signals.join(" · ") + "]" : ""}`)
      );
      dialogBody.append(sbox);
    }
    const meta = [
      item.authors?.length ? `作者：${item.authors.join(", ")}` : null,
      item.venue ? `期刊/来源：${item.venue}` : null,
      item.doi ? `DOI：${item.doi}` : null,
      typeof item.cited_by_count === "number" ? `被引次数：${item.cited_by_count}` : null,
    ].filter(Boolean);
    if (meta.length) {
      const box = node("div", null, "wb-qa-card");
      box.style.marginBottom = "12px";
      box.append(node("strong", "文献元数据"), node("p", meta.join("  |  ")));
      dialogBody.append(box);
    }
    dialogBody.append(
      node("h4", "这篇论文讲什么（摘要 / Abstract）"),
      node("pre", item.abstract || "该条目在当前开放接口中未返回完整摘要，可点击下方链接直达出版商或 PubMed 原文页。")
    );
    const links = node("div");
    links.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:12px";
    const seen = new Set();
    for (const loc of item.locations || []) {
      const url = loc.pdf_url || loc.landing_page_url;
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const a = node("a", `↗ ${loc.source_name || "原文链接"}${loc.pdf_url ? " (PDF)" : ""}`, "wb-btn sm " + (loc.pdf_url ? "primary" : "ghost"));
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      links.append(a);
    }
    if (!seen.size && item.id) {
      const a = node("a", "↗ 打开文献主页", "wb-btn primary sm");
      a.href = item.id;
      a.target = "_blank";
      a.rel = "noopener";
      links.append(a);
    }
    dialogBody.append(links);
  }

  function renderSearchMindmap() {
    canvasNodesLayer.replaceChildren();
    if (!searchBoard || !searchBoard.results?.length) {
      const hub = makeCanvasCard({
        x: 340, y: 150, w: 420,
        kicker: "OPEN LITERATURE MIND-MAP",
        badge: "等待检索",
        title: "在下方输入任意基因 / 细胞系 / 论文主题，即时生成文献脑图",
        extraClass: "search-hub",
        onClick: () => byId("live-search-button")?.click(),
      });
      hub.append(node("p", "例如输入「Lalli neuronal differentiation CRISPRi」或「Replogle Perturb-seq K562」，系统将实时查询 OpenAlex / PubMed，并在画板上展开每篇命中论文的标题、作者、年份与核心内容摘要。", "canvas-node-sub"));
      const m = node("div", null, "canvas-node-meta");
      m.append(node("span", "支持任意主题实时联网检索"), node("span", "点击立即检索默认主题 ›", "canvas-node-link"));
      hub.append(m);
      canvasNodesLayer.append(hub);
      canvasBounds = { width: 1100, height: 480 };
      drawCanvasEdges([]);
      return;
    }

    const items = searchBoard.results.slice(0, 6);
    const hubY = Math.max(150, (Math.ceil(items.length / 2) * 190) / 2 - 70);
    const hub = makeCanvasCard({
      x: 28, y: hubY, w: 260,
      kicker: `联网检索主题 · ${searchBoard.provider}`,
      badge: `✓ 命中 ${searchBoard.results.length} 篇`,
      badgeState: "ok",
      title: searchBoard.query,
      extraClass: "search-hub",
      onClick: () => byId("live-search-query")?.focus(),
    });
    hub.append(node("p", `画板展示前 ${items.length} 篇高相关候选论文及其内容摘要，点击任意论文卡片查看完整摘要与 PDF/原文链接。`, "canvas-node-sub"));
    canvasNodesLayer.append(hub);

    const edges = [];
    const colX = [350, 760];
    const rowH = 196;
    items.forEach((item, idx) => {
      const col = idx < 3 ? 0 : 1;
      const row = idx % 3;
      const x = colX[col];
      const y = 20 + row * rowH;
      const card = makeCanvasCard({
        x, y, w: 368,
        kicker: `候选 #${idx + 1} · ${item.publication_year || "—"} ${item.venue ? "· " + item.venue.slice(0, 22) : ""}`,
        badge: typeof item.cited_by_count === "number" ? `被引 ${item.cited_by_count}` : "PubMed/OA",
        badgeState: "ok",
        title: item.title || "未提供标题",
        state: "ok",
        onClick: () => openSearchedPaperModal(item),
      });
      if (item.authors?.length) {
        card.append(node("p", "作者：" + item.authors.join(", "), "canvas-node-sub"));
      }
      card.append(node("p", item.abstract ? item.abstract : "点击卡片查看 DOI 与开放获取原文链接。", "canvas-abstract-snippet"));
      const m = node("div", null, "canvas-node-meta");
      m.append(node("span", item.doi ? item.doi.replace("https://doi.org/", "DOI: ") : "开放检索记录"), node("span", "看摘要与原文 ›", "canvas-node-link"));
      card.append(m);
      canvasNodesLayer.append(card);

      edges.push({ x1: 288, y1: hubY + 66, x2: x, y2: y + 72, state: "search" });
    });

    canvasBounds = { width: items.length > 3 ? 1160 : 750, height: Math.max(460, Math.min(3, items.length) * rowH + 40) };
    drawCanvasEdges(edges);
  }

  function renderCanvas(shouldFit = false) {
    if (!canvasNodesLayer || canvasMode === "dag") return;
    if (canvasMode === "run") renderRunMindmap();
    else renderSearchMindmap();
    if (shouldFit) fitCanvas();
  }

  /* ================= LIVE STUDIO SSE STREAMING ================= */
  function setStatus(label, state) {
    statusEl.textContent = label;
    statusEl.dataset.state = state;
  }
  function setNotice(text) {
    noticeEl.hidden = !text;
    noticeEl.textContent = text || "";
  }

  function makeFileButtons(container, files, gene) {
    const fileHints = {
      "paper-discovery.json": "PubMed 检索候选论文清单",
      "intake.json": "PMC 全文与补充材料抓取摘要",
      "article.xml": "PMC 论文原始全文 XML",
      "sections.json": "论文结构化章节切分",
      "evidence-candidates.json": "自动提取的候选证据句",
      "lalli-handoff.json": "Skill 1 候选交接包（研究共享+单扰动层）",
      "lalli-receipt.json": "Skill 2 七道硬校验准入回执",
      "records.json": "核验通过的标准化扰动记录",
      "lalli-validation.json": "SHA256 与 101,268 逐基因防泄漏校验报告",
      "lalli-model-arrays.npz": "模型可读 Input/Target 数值数组 (3×33,756)",
      "events.jsonl": "全流程可复现执行日志",
    };
    for (const [label, path] of Object.entries(files || {})) {
      const url = new URL(path, location.href);
      if (!["http:", "https:", "file:"].includes(url.protocol)) continue;
      const base = url.pathname.split("/").pop() || "";
      const hint = fileHints[base] || (base.endsWith("_response.csv") ? "逐基因 CP10K+log1p 响应表" : "");
      const displayLabel = hint && !label.includes(base) ? `${label} · ${hint} (${base})` : `${label}${base && !label.includes(base) ? ` (${base})` : ""}`;
      const btn = node("button", displayLabel + " ›", "wb-btn sm");
      btn.type = "button";
      const isReceipt = ["核验回执", "矩阵核验", "退回回执"].includes(label) && url.pathname.endsWith(".json");
      btn.addEventListener("click", () => isReceipt ? inspectReceipt(label, url, gene) : inspectFile(displayLabel, url));
      container.append(btn);
    }
  }

  function describeToolStep(title = "", kind = "") {
    const t = String(title);
    if (t.includes("retrieve-link")) {
      return {
        tool: "Skill 1 · 文献检索、解析与数据联接编排器",
        source: "本组自研 Skill (skills/crispri-retrieve-and-link/SKILL.md)",
        net: "🌐 联网检索 + 💻 本地联接",
        role: "统筹前半程全部工具：依次调用 PubMed 检索、GEO 定位、PMC 全文抓取、LLM 初审与单细胞细胞-向导对齐，产出候选交接包（不含最终数值重算）。",
        inputDesc: "检索主题/目标论文参数（如 Lalli 2020 神经分化单细胞 CRISPRi）",
        outputDesc: "结构化候选交接包 lalli-handoff.json（含研究共享层 + 单扰动层 + 原始证据定位）",
      };
    }
    if (t.includes("discover_papers")) {
      return {
        tool: "Tool 1 · 文献发现与初筛工具 (scripts/discover_papers.py)",
        source: "本组自研 Tool（封装 NCBI PubMed E-utilities）",
        net: "🌐 实时联网请求",
        role: "根据主题词或作者/年份自动检索 PubMed，过滤非单细胞/非 CRISPRi 论文，获取目标论文 PMID 与摘要元数据。",
        inputDesc: "PubMed 查询语句、返回上限 retmax",
        outputDesc: "命中的候选论文清单 paper-discovery.json（PMID、标题、期刊、摘要与筛选结论）",
      };
    }
    if (t.includes("ESearch")) {
      return {
        tool: "外部 API · NCBI PubMed ESearch 接口",
        source: "现有外部官方接口 (eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi)",
        net: "🌐 实时联网 HTTP GET",
        role: "向美国国立生物技术信息中心（NCBI）PubMed 数据库提交检索式，实时查回匹配的论文 PMID 列表。",
        inputDesc: "db=pubmed、检索式 term、retmax=5、retmode=json",
        outputDesc: "命中数量 hits 与真实 PMID 数组（如 32887689）",
      };
    }
    if (t.includes("EFetch")) {
      return {
        tool: "外部 API · NCBI PubMed EFetch 接口",
        source: "现有外部官方接口 (eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi)",
        net: "🌐 实时联网 HTTP GET",
        role: "根据上一步查到的 PMID，实时拉取论文的完整标题、作者列表、发表期刊、DOI 与英文摘要（Abstract）。",
        inputDesc: "PMID 列表（如 32887689）",
        outputDesc: "论文完整结构化元数据与摘要文本",
      };
    }
    if (t.includes("定位 GEO")) {
      return {
        tool: "Tool 2 · GEO 样本与源文件定位工具 (scripts/fetch_classroom_inputs.py)",
        source: "本组自研 Tool（实时解析 NCBI GEO SOFT/网页元数据）",
        net: "🌐 实时联网请求",
        role: "依据论文关联的 accession（GSM4219576），抓取 GEO 样本页元数据、时间口径（如 day 8）、Data processing 说明及 4 个原始压缩包下载链接。",
        inputDesc: "GEO 样本号（GSM4219576）",
        outputDesc: "样本物种/细胞系/处理时间元数据 + 4 个原始数据文件清单",
      };
    }
    if (t.includes("paper_intake")) {
      return {
        tool: "Tool 3 · 论文全文与补充材料抓取解析器 (scripts/paper_intake.py)",
        source: "本组自研 Tool（调用 PMC OA / JATS XML 接口 + 防反爬校验）",
        net: "🌐 实时联网请求",
        role: "自动下载 PMC 开放全文 XML、切分章节（Methods/Results/Figures）、抽取候选证据句；若补充材料返回反爬 HTML 验证页则拦截并如实记入 limitations。",
        inputDesc: "PMC ID / DOI 与论文元数据",
        outputDesc: "article.xml、sections.json、evidence-candidates.json、intake.json",
      };
    }
    if (t.includes("Bohr API") || t.includes("DeepSeek") || kind === "llm") {
      return {
        tool: "LLM 门控 · Bohr API (DeepSeek) 准入初审",
        source: "外部大模型推理接口 (scripts/classroom_deepseek.py 调用 Bohr API)",
        net: "🌐 实时联网 API 调用",
        role: "综合论文摘要、正文章节与 GEO 样本元数据，判断该研究是否满足单细胞 CRISPRi 准入标准（是否含对照、是否公开矩阵、有无口径冲突）。",
        inputDesc: "论文摘要 + 候选证据句 + GEO 样本元数据",
        outputDesc: "结构化初审判定 eligible=true/false 与理由说明",
      };
    }
    if (t.includes("准备 GEO 数据")) {
      return {
        tool: "Tool 4 · 原始数据下载与 SHA-256 指纹核验器 (scripts/fetch_classroom_inputs.py)",
        source: "本组自研 Tool",
        net: "💻 本地缓存校验 / 缺省时 🌐 联网下载",
        role: "检查 data/GSM4219576/ 下 4 个原始 .gz 文件是否齐全并逐一核对 SHA-256 防篡改指纹（已缓存时秒级校验通过，避免课堂重复等待下载）。",
        inputDesc: "目标样本 GSM4219576 与 SHA256SUMS.txt 基准指纹",
        outputDesc: "4 个原始压缩包本地路径及 SHA-256 一致性确认",
      };
    }
    if (t.includes("自定义主题") && t.includes("prepare")) {
      return {
        tool: "Tool 5 · 自定义主题候选文献结构化打包器 (scripts/classroom_harness.py)",
        source: "本组自研 Tool（自定义新主题实跑分支）",
        net: "💻 本地结构化打包",
        role: "将本次联网新检索到的 6 篇候选论文、全文提取结果与 GEO 仓库号（若有）按统一 Schema 打包成 topic-handoff.json，移交给 Skill 2 审查是否具备本地单细胞矩阵。",
        inputDesc: "本次新主题检索式、命中的 6 篇候选论文与提取到的 GEO accession 列表",
        outputDesc: "新主题候选交接包 topic-handoff.json（移交 Skill 2 判定是否可进入矩阵计算）",
      };
    }
    if (t.includes("prepare")) {
      return {
        tool: "Tool 5 · 单细胞矩阵与细胞向导对齐工具 (scripts/classroom_lalli.py prepare)",
        source: "本组自研 Tool",
        net: "💻 本地矩阵解析与筛选",
        role: "读取 33,756×4,683 原始计数矩阵与 Cell_Guide_Lookup.csv.gz，筛除 2,247 个无标签/多向导冲突细胞，保留 2,436 个唯一单标细胞，按 Schema 分层生成 14 个候选条件交接包。",
        inputDesc: "GSM4219576 4 个原始 .gz 文件（mtx / barcodes / genes / lookup）",
        outputDesc: "author-labels-linked.h5ad + 候选交接包 lalli-handoff.json（14 个候选基因）",
      };
    }
    if (t.includes("validate-compare-export")) {
      return {
        tool: "Skill 2 · 独立核验、响应重算与防泄漏导出编排器",
        source: "本组自研 Skill (skills/crispri-verify-and-analyze/SKILL.md)",
        net: "💻 本地独立复算与校验",
        role: "与 Skill 1 严格隔离：只读交接包，依次执行 7 道代码断言核验、CP10K+log1p 独立重算、SHA-256 校验与 4 键白名单防泄漏导出；任一项缺证即退回 Skill 1。",
        inputDesc: "Skill 1 移交的候选交接包 lalli-handoff.json",
        outputDesc: "核验回执 lalli-receipt.json、逐基因响应 CSV、模型数组 .npz 与校验报告",
      };
    }
    if (t.includes("read_record")) {
      return {
        tool: "Tool 6 · 通用七道硬核验读取器 (scripts/read_record.py)",
        source: "本组自研 Tool（跨 10 篇研究通用）",
        net: "💻 本地矩阵与断言校验",
        role: "对每条扰动记录执行 7 道代码级硬断言：非空、组内去重、扰动/对照严格零交集、人数匹配、矩阵索引 100% 命中、target/is_control 反向核对、非负整数计数 > 0。",
        inputDesc: "候选记录列表 + H5AD 表达矩阵路径",
        outputDesc: "逐条通过/退回核验回执 lalli-receipt.json（14/14 通过）",
      };
    }
    if (t.includes("compute")) {
      return {
        tool: "Tool 7 · 单细胞扰动响应重算工具 (scripts/classroom_lalli.py compute)",
        source: "本组自研 Tool",
        net: "💻 本地向量化统计计算",
        role: "仅在核验通过的细胞上计算全基因组（33,756 维）CP10K + log1p 归一化表达均值，求扰动组减同批次 NTC 对照组的响应差 Δ，与作者原文结论严格隔离存储。",
        inputDesc: "通过核验的扰动细胞索引 + 263 个 NTC 对照细胞索引 + H5AD 矩阵",
        outputDesc: "14 份逐基因响应表 (*_response.csv) 与模型输入/目标矩阵",
      };
    }
    if (t.includes("validate_lalli") || t.includes("校验并导出")) {
      return {
        tool: "Tool 8 · 零泄漏防火墙与逐基因复算校验器 (scripts/classroom_validate.py)",
        source: "本组自研 Tool",
        net: "💻 本地终审与导出校验",
        role: "核对全部响应 CSV 的 SHA-256 指纹、随机/全量逐基因复算验证零算术误差、断言模型 Input 仅含 4 键实验前白名单 + 绑定 split_group 防止数据泄漏。",
        inputDesc: "records.json、*_response.csv 与 lalli-model-arrays.npz",
        outputDesc: "终审校验报告 lalli-validation.json 与可直接训练的 Input/Target 数组",
      };
    }
    return {
      tool: `执行步骤 · ${t}`,
      source: "本组工作流组件",
      net: "💻 本地执行",
      role: "持久化保存本轮运行的结构化产物与可复现执行日志。",
      inputDesc: "上一步骤产出的结构化数据",
      outputDesc: "落盘到 reports/workflow_runs/ 目录的可复现文件",
    };
  }

  function inspectCall(id) {
    const entry = rows.get(id);
    if (!entry) return;
    activeDialog = id;
    const res = entry.result;
    const spec = describeToolStep(entry.event.title, entry.kind);
    openMainDialog(entry.event.title, (kinds[entry.kind] || entry.kind) + (res ? (res.status === "ok" ? " · 已完成" : " · 失败") : " · 执行中"));

    const specCard = node("section", null, "tool-spec-card");
    specCard.innerHTML = `
      <div class="tool-spec-head">
        <b>${spec.tool}</b>
        <span class="tool-net-pill">${spec.net}</span>
      </div>
      <div class="tool-spec-grid">
        <div><label>工具归属（自研 vs 外部）</label><span>${spec.source}</span></div>
        <div><label>这一步干了什么</label><span>${spec.role}</span></div>
        <div><label>输入说明 (Input)</label><span>${spec.inputDesc}</span></div>
        <div><label>输出说明 (Output)</label><span>${spec.outputDesc}</span></div>
      </div>
    `;
    dialogBody.append(specCard);

    dialogBody.append(node("h4", "原始调用输入 (JSON)"), node("pre", JSON.stringify(entry.event.input, null, 2)));
    if (res) {
      dialogBody.append(node("h4", "原始工具回执 (JSON)"), node("pre", JSON.stringify(res.output, null, 2)));
      if (res.output?.files) {
        const actions = node("div");
        actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:10px";
        makeFileButtons(actions, res.output.files);
        dialogBody.append(actions);
      }
    } else {
      dialogBody.append(node("p", "正在等待此步骤返回真实执行结果…"));
    }
  }

  function addCall(event, kind) {
    if (rows.has(event.id)) return;
    const follow = traceEl.scrollHeight - traceEl.scrollTop - traceEl.clientHeight < 60;
    traceEl.querySelector(".live-empty")?.remove();
    const li = node("li", null, "trace-item");
    li.dataset.kind = kind;
    const btn = node("button", null, "trace-row");
    btn.type = "button";
    btn.dataset.kind = kind;
    btn.dataset.status = "running";
    const dot = node("span", "◉", "trace-state");
    const meta = node("span", "执行中…", "trace-meta");
    btn.append(dot, node("span", kinds[kind] || kind, "trace-kind"), node("span", event.title, "trace-title"), meta, node("span", "›", "trace-arrow"));
    btn.addEventListener("click", () => inspectCall(event.id));
    li.append(btn);
    traceEl.append(li);
    rows.set(event.id, { event, kind, btn, dot, meta });
    if (follow) traceEl.scrollTop = traceEl.scrollHeight;

    const dagNode = titleToDagNode(event.title);
    if (dagNode) {
      dagStates[dagNode] = "running";
      nodeToEventId.set(dagNode, event.id);
      redrawDAG();
    }
    if (event.title?.includes("discover_papers")) {
      runBoard.discoverEventId = event.id;
      if (event.input?.query) runBoard.query = event.input.query;
    } else if (event.title?.includes("paper_intake")) {
      runBoard.intake = { ...(runBoard.intake || {}), eventId: event.id };
    } else if (event.title?.includes("GEO 样本")) {
      runBoard.geo = { ...(runBoard.geo || {}), eventId: event.id };
    } else if (event.title?.includes("prepare")) {
      runBoard.prepare = { ...(runBoard.prepare || {}), eventId: event.id };
    } else if (event.title?.includes("compute")) {
      runBoard.computeEventId = event.id;
    } else if (event.title?.includes("validate_lalli")) {
      runBoard.exportInfo = { ...(runBoard.exportInfo || {}), eventId: event.id };
    }
    renderCanvas(false);
  }

  function finishCall(event) {
    const entry = rows.get(event.call);
    if (!entry) return;
    entry.result = event;
    entry.btn.dataset.status = event.status;
    entry.dot.textContent = event.status === "ok" ? "✓" : "!";
    const data = event.output || {};
    let sig = "";
    if (Number.isInteger(data.hits)) sig = `命中 ${data.hits} · `;
    else if (Number.isInteger(data.records_received)) sig = `取回 ${data.records_received} 篇 · `;
    else if (data.source === "live_geo_metadata") sig = "GEO 已定位 · ";
    else if (data.source === "cached_source_manifest") sig = "缓存回退 · ";
    else if (Number.isInteger(data.candidates)) sig = `${data.candidates} 候选 · `;
    else if (Number.isInteger(data.admitted)) sig = `${data.admitted} 通过 · `;
    else if (typeof data.eligible === "boolean") sig = data.eligible ? "初审通过 · " : "证据不足 · ";
    entry.meta.textContent = event.status === "ok" ? sig + event.elapsed.toFixed(2) + " s" : "失败";

    const title = entry.event.title || "";
    if (title.includes("discover_papers") && data.paper) {
      runBoard.hits = data.total_hits ?? 4;
      runBoard.discoverElapsed = event.elapsed;
      runBoard.paper = { ...data.paper, receiptUrl: data.files?.["检索回执"] || null };
      if (Array.isArray(data.candidates) && data.candidates.length) {
        runBoard.candidates = data.candidates;
      }
      if (!runBoard.paper.abstract && runBoard.paper.receiptUrl) hydratePaperAbstract(runBoard.paper.receiptUrl);
    } else if (title.includes("GEO 样本")) {
      runBoard.geo = {
        eventId: event.call,
        sample: data.sample || "GSM4219576",
        title: data.metadata?.title
          ? `${data.sample || "GEO"} · ${data.metadata.title}`
          : (runBoard.isCustomTopic ? `GEO 实时定位：${data.sample || "待补查"}` : "GSM4219576 · LUHMES Run 2"),
        organism: data.metadata?.organism_ch1 || "Homo sapiens",
        downloadedCount: Number(data.downloaded_count || 0),
        supplementaryTotal: Number(data.supplementary_total || 0),
        files: data.files || {},
      };
    } else if (title.includes("自动切换至候选")) {
      if (!Array.isArray(runBoard.rejectedPmids)) runBoard.rejectedPmids = [];
      if (data.rejected_pmid && !runBoard.rejectedPmids.includes(String(data.rejected_pmid))) {
        runBoard.rejectedPmids.push(String(data.rejected_pmid));
      }
      runBoard.activeCandidateIdx = (runBoard.activeCandidateIdx || 0) + 1;
      const nextItem = (runBoard.candidates || []).find(c => String(c.pmid) === String(data.next_pmid));
      if (nextItem) runBoard.paper = { ...nextItem, receiptUrl: runBoard.paper?.receiptUrl || null };
      runBoard.intake = null;
      runBoard.geo = null;
      runBoard.llm = null;
    } else if (title.includes("paper_intake")) {
      const supps = Array.isArray(data.supplements) ? data.supplements : [];
      runBoard.intake = {
        eventId: event.call,
        fulltext: data.fulltext_downloaded ?? 0,
        supplementsCount: supps.length,
        unavailableCount: supps.filter(s => s.status !== "downloaded").length,
        files: data.files || {},
      };
    } else if (title.includes("DeepSeek") || title.includes("Bohr API")) {
      runBoard.llm = {
        eventId: event.call,
        label: title.split("·")[0].trim(),
        eligible: Boolean(data.eligible),
      };
    } else if (title.includes("prepare")) {
      runBoard.prepare = {
        eventId: event.call,
        shape: data.source_matrix_shape,
        matchedCells: data.matched_cells,
        candidates: data.candidates,
      };
    } else if (title.includes("read_record") && Array.isArray(data.records)) {
      runBoard.records = data.records.map(r => ({
        record_id: r.record_id,
        gene: r.target_gene || r.record_id.split("_").at(-1),
        n_perturbed: r.n_perturbed,
        n_control: r.n_control,
        shape: r.shape,
      }));
    } else if (title.includes("validate_lalli") || title.includes("校验并导出")) {
      runBoard.exportInfo = {
        eventId: event.call,
        shape: data.shape,
        hashes: data.hashes,
        geneDelta: data.gene_delta_recomputed,
        files: data.files || {},
      };
    }

    const dagNode = titleToDagNode(entry.event.title);
    if (dagNode) {
      dagStates[dagNode] = event.status === "ok" ? "ok" : "failed";
      redrawDAG();
    }
    renderCanvas(false);
    if (dialog.open && activeDialog === event.call) inspectCall(event.call);
  }

  async function loadRunSummary(runId) {
    if (!available || !runId) return;
    try {
      const res = await fetch("/api/runs/" + encodeURIComponent(runId) + "/summary");
      if (!res.ok) return;
      liveSummary = await res.json();
      const vizTabs = byId("live-viz-tabs");
      if (vizTabs && Array.isArray(liveSummary?.conditions) && liveSummary.conditions.length) {
        vizTabs.style.flexWrap = "wrap";
        vizTabs.replaceChildren();
        for (const cond of liveSummary.conditions) {
          const btn = node("button", cond.target, "seg-btn");
          btn.type = "button";
          btn.dataset.target = cond.target;
          btn.addEventListener("click", () => renderLiveSummaryViz(cond.target));
          vizTabs.append(btn);
        }
        if (!liveSummary.conditions.some(c => c.target === activeVizTarget)) {
          activeVizTarget = liveSummary.conditions[0].target;
        }
      }
      renderLiveSummaryViz(activeVizTarget);
      renderCanvas(false);
    } catch {}
  }

  function renderLiveSummaryViz(targetGene) {
    activeVizTarget = targetGene;
    document.querySelectorAll("#live-viz-tabs .seg-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.target === targetGene);
    });
    const container = byId("live-response-chart");
    const metaEl = byId("live-viz-meta");
    if (!liveSummary || !liveSummary.conditions?.length) {
      charts()?.renderLiveResponseChart(container, null);
      return;
    }
    const cond = liveSummary.conditions.find(c => c.target === targetGene) || liveSummary.conditions[0];
    if (cond) {
      const te = cond.target_effect;
      const teStr = te ? `目标基因 ${cond.target} 自身 Δ = ${te.delta > 0 ? "+" : ""}${te.delta.toFixed(3)}` : `目标基因 ${cond.target}`;
      metaEl.textContent = `${cond.record_id} · 扰动 ${formatNum(cond.n_perturbed)} vs 对照 ${formatNum(cond.n_control)} · 矩阵 ${formatDims(cond.shape)} · ${teStr}`;
      charts()?.renderLiveResponseChart(container, cond);
    }
  }

  document.querySelectorAll("#live-viz-tabs .seg-btn").forEach(btn => {
    btn.addEventListener("click", () => renderLiveSummaryViz(btn.dataset.target));
  });

  function renderOutput(event) {
    output = event;
    byId("live-result").hidden = false;
    const isCustom = Boolean(event.custom_topic);
    const recs = Array.isArray(event.records) ? event.records : [];
    const vizTabs = byId("live-viz-tabs");
    const chartBox = byId("live-response-chart");
    const metaEl = byId("live-viz-meta");

    if (isCustom) {
      const geoTag = event.primary_geo || runBoard.geo?.sample || "GEO";
      const dlCount = Array.isArray(event.downloaded_geo_files) ? event.downloaded_geo_files.length : 0;
      byId("live-result-text").textContent = recs.length
        ? `自定义主题（PMID ${event.primary_pmid || "—"} · ${geoTag}）已实时联网下载 ${dlCount} 份 GEO 原始数据，Skill 2 独立解析并验证通过 ${recs.length} 条实测记录，全部产物均已生成 SHA-256 指纹。`
        : `自定义主题（PMID ${event.primary_pmid || "—"} · ${geoTag}）已完成实时检索与结构化打包，Skill 2 诚实门控保留文献汇总表与核验回执。`;
      if (vizTabs) vizTabs.style.display = "none";
      if (metaEl) metaEl.textContent = `实时下载 GEO 文件 ${dlCount} 份 · Skill 2 实测核验记录 ${recs.length} 条（点击下方文件可直接在线预览）`;
      if (chartBox) {
        if (recs.length) {
          chartBox.innerHTML = `
            <div class="wb-table-wrap" style="margin-top:8px">
              <table class="wb-table">
                <thead><tr><th>实测记录 ID</th><th>靶基因 / 条件</th><th>扰动 vs 对照</th><th>Skill 2 核验摘要</th></tr></thead>
                <tbody>
                  ${recs.map(r => `<tr>
                    <td><code>${r.record_id}</code></td>
                    <td><b>${r.target_gene || r.record_id}</b></td>
                    <td>${formatNum(r.n_perturbed)} vs ${formatNum(r.n_control)}</td>
                    <td>${r.summary || "SHA-256 与非空/去重/互斥校验全部通过"}</td>
                  </tr>`).join("")}
                </tbody>
              </table>
            </div>`;
        } else {
          chartBox.innerHTML = `<p style="margin:8px 0;color:var(--muted);font-size:13px">本轮新主题已导出文献汇总表与核验回执（见下方产物按钮，点击即可预览）。</p>`;
        }
      }
    } else {
      if (vizTabs) vizTabs.style.display = "";
      byId("live-result-text").textContent =
        `Lalli 2020 (GSM4219576) 的 ${recs.length} 个比较条件全部通过核验。Input / Target 数组维度均为 ${formatDims(event.shape)}，SHA256 与逐基因复算全部匹配。`;
    }

    const recBox = byId("live-result-records");
    recBox.replaceChildren();
    for (const r of recs) {
      const gene = r.target_gene || r.record_id.split("_").at(-1);
      const b = node("button", `🔎 ${gene} 核验卡`, "wb-btn sm");
      b.type = "button";
      b.addEventListener("click", () => {
        if (isCustom && event.files?.["实测核验记录"]) {
          inspectFile(`${r.record_id} 实测核验记录`, event.files["实测核验记录"]);
        } else {
          openSpotCheckById(r.record_id);
        }
      });
      recBox.append(b);
    }

    const groups = byId("live-result-files");
    groups.replaceChildren();
    const files = { ...event.files, "事件日志": event.notebook };
    const sections = isCustom ? [
      ["01 · 要交的数据产物", [
        ["实测核验记录", "Skill 2 对在线下载 GEO 文件独立解析验证产出的结构化记录。"],
        ["主题文献汇总表 CSV", "本轮实时检索到的候选论文、GEO 编号与摘要汇总表。"],
        ["主题结构化摘要 JSON", "本轮新主题检索与门控判定的结构化摘要报告。"],
      ]],
      ["02 · 核验与验收依据", [
        ["核验回执", "记录 GEO 下载清单、SHA-256 指纹与 Skill 2 核验结论。"],
        ["产物 SHA256 指纹", "本轮导出 CSV 与 JSON 的防篡改加密哈希封条。"],
      ]],
      ["03 · 双 Skill 过程留档", [
        ["主题候选交接包", "Skill 1 移交给 Skill 2 的完整候选文献与 GEO 交接包。"],
        ["事件日志", "逐毫秒记录本轮所有联网检索、下载、核验与退出状态。"],
      ]],
    ] : [
      ["01 · 要交的数据产物", [["结构化记录", "完整论文证据、样本、两组细胞条码与表达矩阵定义。"], ["模型数组", "Input / Target NPZ 二进制数组（3 × 33,756）。"]]],
      ["02 · 核验与验收依据", [["核验回执", "逐条确认扰动/对照细胞数、互斥性与矩阵维度。"], ["导出校验", "核对 SHA256 文件指纹、基因轴对齐与逐基因复算。"]]],
      ["03 · 双 Skill 过程留档", [["候选交接", "Skill 1 移交给 Skill 2 的完整候选证据包。"], ["事件日志", "逐毫秒记录本轮所有调用、回执与退出状态。"]]],
    ];
    for (const [title, items] of sections) {
      const grp = node("div", null, "artifact-group");
      grp.append(node("h4", title));
      for (const [label, desc] of items) {
        if (!files[label]) continue;
        const item = node("div", null, "artifact-item");
        makeFileButtons(item, { [label]: files[label] });
        item.append(node("p", desc));
        grp.append(item);
      }
      groups.append(grp);
    }
    if (!isCustom) loadRunSummary(currentRun);
    if (atlasData) loadAtlas(); // refresh live Lalli records in Atlas
  }

  function receive(event) {
    if (event.type === "run/start") {
      runBoard.query = event.query || "";
      runBoard.isCustomTopic = Boolean(event.custom_topic);
      byId("live-run-provider").textContent =
        event.provider === "bohr" ? `Bohr API · ${event.model}`
          : (event.provider === "deepseek" ? `DeepSeek · ${event.model}` : "课堂固定流程");
      if (event.provider === "local") {
        dagStates.llm = "skipped";
        redrawDAG();
      }
      setStatus("运行中", "running");
      if (canvasMode === "run") renderCanvas(false);
    } else if (event.type === "run/result" || event.type === "run/error") {
      completed = true;
      source?.close();
      startBtn.disabled = !available;
      startBtn.textContent = "↻ 重新启动端到端实跑";
      setStatus(event.type === "run/result" ? "已完成" : "运行失败", event.type === "run/result" ? "done" : "failed");
      if (event.type === "run/result") renderOutput(event);
      else setNotice(event.error || event.message);
      if (canvasMode === "run") renderCanvas(true);
    } else {
      const [kind, op] = event.type.split("/");
      if (op === "call") addCall(event, kind);
      if (op === "result") finishCall(event);
    }
    const doneCount = [...rows.values()].filter(i => i.result).length;
    byId("live-tally").textContent = rows.size ? `${doneCount} / ${rows.size} 步已返回` : "等待启动";
  }

  function connect(runId) {
    if (runId === currentRun && !completed) return;
    source?.close();
    currentRun = runId;
    completed = false;
    progressiveMode = true;
    output = null;
    liveSummary = null;
    rows.clear();
    nodeToEventId.clear();
    for (const k of Object.keys(dagStates)) delete dagStates[k];
    runBoard = createEmptyRunBoard();
    redrawDAG();
    if (canvasMode === "run") renderCanvas(true);

    traceEl.replaceChildren(node("li", "正在连接并接收本轮真实轨迹流…", "live-empty"));
    byId("live-run-id").textContent = runId;
    byId("live-result").hidden = true;
    setNotice("");
    startBtn.disabled = true;
    setStatus("接收轨迹", "running");

    source = new EventSource("/api/runs/" + encodeURIComponent(runId) + "/events");
    source.addEventListener("open", () => { if (!completed) { setNotice(""); setStatus("运行中", "running"); } });
    source.addEventListener("message", msg => receive(JSON.parse(msg.data)));
    source.addEventListener("error", () => { if (!completed) setNotice("轨迹流暂时中断，浏览器正在自动重连…"); });
  }

  async function triggerStartRun() {
    switchTab("studio");
    if (!available) {
      setNotice("当前为离线归档视图，请运行 Start-ECE449.cmd 启动本机服务后实跑。");
      return;
    }
    const mode = providerSel.value;
    const topicInput = byId("live-topic-query");
    let customQuery = topicInput ? topicInput.value.trim() : "";
    const yFrom = byId("live-year-from")?.value || "";
    const yTo = byId("live-year-to")?.value || "";
    if (customQuery && (yFrom || yTo) && !/\[(?:dp|pdat)\]/i.test(customQuery)) {
      let sY = parseInt(yFrom || "2016", 10);
      let eY = parseInt(yTo || "2026", 10);
      if (sY > eY) [sY, eY] = [eY, sY];
      customQuery = `(${customQuery}) AND ${sY}:${eY}[dp]`;
    }
    let payload = { provider: "local", query: customQuery };
    if (mode === "deepseek") {
      const key = apiKeyInput.value.trim();
      if (key) {
        try { localStorage.setItem("ece449-deepseek-key", key); } catch {}
        payload = { provider: "deepseek", model: modelSel.value, api_key: key, query: customQuery };
      } else if (bohrConfigured) {
        payload = { provider: "bohr", model: modelSel.value || "deepseek-chat", api_key: "", query: customQuery };
      } else {
        setNotice("请先输入你的 DeepSeek API Key，或切换为 Bohr API / 课堂固定流程。");
        apiKeyInput.focus();
        return;
      }
    } else if (mode === "bohr") {
      const key = bohrKeyInput.value.trim();
      if (!key && !bohrConfigured) {
        setNotice("本机尚未配置 .env.local 中的 BOHR_API_KEY。请复制 bohr.env.example 为 .env.local 填入密钥（不会上传 Git），或在此临时粘贴。");
        bohrKeyInput.focus();
        return;
      }
      payload = {
        provider: "bohr",
        model: bohrModelInput.value.trim() || "deepseek-v4.1",
        api_key: key,
        query: customQuery,
      };
    }
    startBtn.disabled = true;
    setNotice("");
    setStatus("启动中", "running");
    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "启动失败");
      if (mode === "bohr") bohrKeyInput.value = "";
      connect(data.run_id);
    } catch (err) {
      setStatus("启动失败", "failed");
      setNotice(err.message);
      startBtn.disabled = false;
    }
  }

  startBtn?.addEventListener("click", triggerStartRun);
  heroStartBtn?.addEventListener("click", triggerStartRun);
  document.querySelectorAll(".topic-preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const q = btn.dataset.topic || "";
      const input = byId("live-topic-query");
      if (input && q) input.value = q;
      document.querySelectorAll(".topic-preset-btn").forEach(b => b.classList.toggle("active", b === btn));
    });
  });
  // Restore locally saved DeepSeek Official API key & model (stays in browser localStorage, never committed)
  try {
    const savedDsKey = localStorage.getItem("ece449-deepseek-key");
    if (savedDsKey && apiKeyInput) apiKeyInput.value = savedDsKey;
    const savedDsModel = localStorage.getItem("ece449-deepseek-model");
    if (savedDsModel && modelSel && [...modelSel.options].some(o => o.value === savedDsModel)) {
      modelSel.value = savedDsModel;
    }
    const savedProv = localStorage.getItem("ece449-provider");
    if (savedProv && providerSel && [...providerSel.options].some(o => o.value === savedProv)) {
      providerSel.value = savedProv;
    }
  } catch {}
  function updateDsBadge() {
    const badge = byId("ds-env-badge");
    if (!badge) return;
    const hasLocal = Boolean(apiKeyInput?.value?.trim());
    if (hasLocal) {
      badge.className = "wb-tag ok";
      badge.textContent = "✓ 已保存到浏览器本机（刷新不丢失）";
    } else if (bohrConfigured) {
      badge.className = "wb-tag ok";
      badge.textContent = "✓ 已自动读取本机 .env.local，留空即可直接跑";
    } else {
      badge.className = "wb-tag info";
      badge.textContent = "请输入 Key（填后自动保存本机）";
    }
  }
  apiKeyInput?.addEventListener("input", () => {
    try {
      const v = apiKeyInput.value.trim();
      if (v) localStorage.setItem("ece449-deepseek-key", v);
      else localStorage.removeItem("ece449-deepseek-key");
    } catch {}
    updateDsBadge();
  });
  updateDsBadge();
  modelSel?.addEventListener("change", () => {
    try { localStorage.setItem("ece449-deepseek-model", modelSel.value); } catch {}
  });

  function syncProviderUI() {
    const mode = providerSel.value;
    try { localStorage.setItem("ece449-provider", mode); } catch {}
    byId("live-provider-fields").hidden = mode !== "deepseek";
    byId("live-bohr-fields").hidden = mode !== "bohr";
    setNotice("");
  }
  providerSel?.addEventListener("change", syncProviderUI);
  syncProviderUI();

  /* ================= OPEN LITERATURE SEARCH ================= */
  byId("live-search-button")?.addEventListener("click", async () => {
    const query = byId("live-search-query").value.trim();
    const box = byId("live-search-results");
    const status = byId("live-search-status");
    if (!query) { status.textContent = "请输入论文主题或作者"; return; }
    box.replaceChildren();
    status.textContent = "正在联网检索…";
    try {
      const res = await fetch("/api/research-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "检索失败");
      status.textContent = `命中 ${data.results.length} 篇候选 (${data.provider})`;
      searchBoard = { query, provider: data.provider || "OpenAlex / PubMed", results: data.results || [] };
      setCanvasMode("search");
      canvasStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      for (const item of data.results) {
        const card = node("button", null, "search-card");
        card.type = "button";
        card.append(
          node("strong", item.title || "未提供标题"),
          node("span", (item.publication_year ? `${item.publication_year} · ` : "") + (item.doi ? `DOI: ${item.doi}` : "无 DOI"))
        );
        card.addEventListener("click", () => openSearchedPaperModal(item));
        box.append(card);
      }
    } catch (err) {
      status.textContent = "检索失败：" + err.message;
    }
  });

  /* ================= 16-RECORD ATLAS & SPOT-CHECK ================= */
  async function loadAtlas() {
    try {
      const res = await fetch("/api/atlas");
      if (!res.ok) throw new Error("HTTP " + res.status);
      atlasData = await res.json();
      const s = atlasData.summary;
      if (byId("nav-atlas-count")) byId("nav-atlas-count").textContent = s.total_records;
      buildCellLineChips(s.cell_lines || []);
      renderAtlasGrid();
    } catch (err) {
      byId("atlas-grid").innerHTML = `<div class="wb-card">无法加载 /api/atlas（${err.message}）。请通过本机运行台访问。</div>`;
    }
  }

  function buildCellLineChips(cellLines) {
    const bar = byId("atlas-cell-chips");
    bar.replaceChildren();
    const allChip = node("button", "全部细胞系", "chip active");
    allChip.type = "button";
    allChip.dataset.cell = "all";
    bar.append(allChip);
    for (const cl of cellLines) {
      const c = node("button", cl, "chip");
      c.type = "button";
      c.dataset.cell = cl;
      bar.append(c);
    }
    bar.querySelectorAll(".chip").forEach(btn => {
      btn.addEventListener("click", () => {
        atlasCellLine = btn.dataset.cell;
        bar.querySelectorAll(".chip").forEach(x => x.classList.toggle("active", x === btn));
        renderAtlasGrid();
      });
    });
  }

  function renderAtlasGrid() {
    const grid = byId("atlas-grid");
    if (!atlasData) return;
    const q = (byId("atlas-search")?.value || "").trim().toLowerCase();
    const filtered = atlasData.records.filter(r => {
      if (atlasTier !== "all" && r.tier !== atlasTier) return false;
      if (atlasCellLine !== "all" && r.cell_line !== atlasCellLine) return false;
      if (q) {
        const hay = `${r.record_id} ${r.study_id} ${r.target_gene} ${r.cell_line} ${r.sample} ${r.control_rule}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    grid.replaceChildren();
    if (!filtered.length) {
      grid.innerHTML = `<div class="wb-card">没有匹配当前筛选条件的记录。</div>`;
      return;
    }

    for (const r of filtered) {
      const card = node("article", null, "atlas-card");
      const tierBadge = r.tier === "admitted"
        ? `<span class="wb-tag live">实时准入</span>`
        : (r.tier === "linked_only" ? `<span class="wb-tag warn">退回待补证</span>` : `<span class="wb-tag ok">归档核验</span>`);
      card.innerHTML = `
        <div class="atlas-card-top">
          <div>
            <div class="atlas-gene">${r.target_gene}</div>
            <div class="atlas-study">${r.record_id} · ${r.cell_line}</div>
          </div>
          ${tierBadge}
        </div>
        <div class="atlas-metrics">
          <div><span>扰动细胞</span><b>${formatNum(r.n_perturbed)}</b></div>
          <div><span>对照细胞</span><b>${formatNum(r.n_control)}</b></div>
          <div><span>证据定位</span><b>${r.evidence.length} 项</b></div>
        </div>
        <p class="atlas-rule">${r.control_rule || "见原始研究来源"}</p>
        <div class="atlas-foot">
          <span>${r.matrix_format.toUpperCase()} · ${r.sample}</span>
          <span style="color:var(--teal-bright);font-weight:700">抽查三问 ›</span>
        </div>`;
      card.addEventListener("click", () => openSpotCheckModal(r));
      grid.append(card);
    }
  }

  byId("atlas-search")?.addEventListener("input", renderAtlasGrid);
  document.querySelectorAll("#atlas-tier-filter .seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      atlasTier = btn.dataset.tier;
      document.querySelectorAll("#atlas-tier-filter .seg-btn").forEach(b => b.classList.toggle("active", b === btn));
      renderAtlasGrid();
    });
  });

  function openSpotCheckModal(r) {
    const tierLabel = r.tier === "admitted" ? "实时实跑 · 准入描述性比较 (Admitted)"
      : (r.tier === "linked_only" ? "核验退回 · 仅用于展示（缺尺度证据 · Gated）" : "归档验证 · 已通过真实矩阵读取 (Verified)");
    openMainDialog(`${r.study_id} · ${r.target_gene} (${r.record_id})`, tierLabel);

    const allEv = [];
    const seenUrls = new Set();
    for (const ev of (r.evidence || [])) {
      const key = `${ev.url || ""}|${ev.locator || ""}`;
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        allEv.push({ kind: "record_evidence", id: ev.id || "record", url: ev.url, locator: ev.locator || ev.id || ev.url });
      }
    }
    for (const ev of (r.study_evidence || [])) {
      const key = `${ev.url || ""}|${ev.locator || ""}`;
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        allEv.push({ kind: ev.kind || "study_evidence", id: ev.evidence_id || ev.kind, url: ev.url, locator: ev.locator || `${ev.kind} (见原文链接)` });
      }
    }

    const pickEv = (pred) => allEv.find(pred) || allEv[0] || null;
    const evPaper = pickEv(e => /pmc\.ncbi|doi\.org/i.test(e.url || "") || e.kind === "author_finding");
    const evGeo = pickEv(e => /ncbi\.nlm\.nih\.gov\/geo|figshare|zenodo|huggingface/i.test(e.url || "") || e.kind === "data_file");
    const evFinding = pickEv(e => e.kind === "author_finding" || /Figure|Fig\.|Supplemental|Table/i.test(e.locator || ""));
    const evTime = pickEv(e => /timing|Treatment|Characteristics|Results|day/i.test(`${e.id} ${e.locator}`)) || evGeo || evPaper;

    const makeLink = (ev, fallbackText) => {
      if (!ev || !ev.url) return fallbackText || "见原始研究来源";
      const label = ev.locator || ev.id || ev.url;
      return `<a href="${ev.url}" target="_blank" rel="noopener" class="audit-inline-link">↗ ${label}</a>`;
    };

    const summaryBar = node("div", null, "audit-summary-bar");
    summaryBar.innerHTML = `
      <span class="audit-pill shared">层级 1：研究共享方法学 (${r.study_id})</span>
      <span class="audit-pill specific">层级 2：单扰动特有条件 (${r.target_gene})</span>
      <span class="audit-pill prov">全程可定位证据：${allEv.length} 条</span>
      <span class="audit-pill">${r.tier === "linked_only" ? "状态：闸门拦截 (linked_only)" : "状态：核验通过 (防泄漏锁定)"}</span>
    `;
    dialogBody.append(summaryBar);

    const isLalli = /^lalli2020/i.test(r.study_id || "");
    const paperUrl = evPaper?.url || "https://doi.org/10.1101/gr.262295.120";
    const geoUrl = evGeo?.url || "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSM4219576";
    const supplEv = allEv.find(e => /Supplemental|suppl/i.test(`${e.locator} ${e.url}`));
    const supplUrl = supplEv?.url || "https://genome.cshlp.org/content/suppl/2020/09/04/gr.262295.120.DC1/Supplemental_Material.pdf";

    const flowBanner = node("section", null, "audit-flow-grid");
    const srcCardsHtml = isLalli ? `
      <div class="audit-src-card">
        <span class="audit-src-idx">来源 1</span>
        <div class="audit-src-body">
          <b>论文正文 PDF（Lalli2020_en.pdf）</b>
          <div class="audit-src-snip">• p.2–3 (Results/Fig.1): dCas9-KRAB 抑制、LUHMES 细胞系、5 条 NTC<br>• p.4 (Results): "differentiated LUHMES for 7 d"，靶基因 <b>${r.target_gene}</b><br>• p.5 (Fig.2B/C): 混池单细胞统计 ｜ p.13: 数据集 GSE142078</div>
          <a href="${paperUrl}" target="_blank" rel="noopener">↗ 打开原论文 DOI (gr.262295.120)</a>
        </div>
      </div>
      <div class="audit-src-card">
        <span class="audit-src-idx">来源 2</span>
        <div class="audit-src-body">
          <b>论文补充材料（Supplemental_Material.pdf）</b>
          <div class="audit-src-snip">• Supplemental Fig. S9: 最终细胞-标签丰度分布，交叉核对作者归并口径（作者结论与自算统计严格分开存）</div>
          <a href="${supplUrl}" target="_blank" rel="noopener">↗ 打开补充材料 PDF (Fig. S9)</a>
        </div>
      </div>
      <div class="audit-src-card warn">
        <span class="audit-src-idx warn">来源 3</span>
        <div class="audit-src-body">
          <b>GEO 样本元数据页（GSM4219576）</b>
          <div class="audit-src-snip">• Characteristics: LUHMES Run 2, <b>day 8</b>（与正文 p.4 "7 d" 冲突，双口径原样留痕）<br>• Data processing: Cell Ranger filtered raw gene counts（非负整数）</div>
          <a href="${geoUrl}" target="_blank" rel="noopener">↗ 打开 GEO 样本页 GSM4219576</a>
        </div>
      </div>
      <div class="audit-src-card file">
        <span class="audit-src-idx file">来源 4</span>
        <div class="audit-src-body">
          <b>GEO 原始压缩包 4 件套（附 SHA-256 指纹）</b>
          <div class="audit-src-snip mono">Run2_Cell_Guide_Lookup.csv.gz: CellBarcode,sgRNA,Count<br>Run2_barcodes.tsv.gz (4,683) · Run2_genes.tsv.gz (33,756)<br>Run2_matrix_fresh.mtx.gz: integer general, 33756 × 4683</div>
        </div>
      </div>
    ` : (allEv.length ? allEv.slice(0, 4) : [{ kind: "record_evidence", locator: "见原始论文 Methods 与 GEO 样本页", url: "#" }]).map((ev, idx) => `
      <div class="audit-src-card">
        <span class="audit-src-idx">来源 ${idx + 1}</span>
        <div class="audit-src-body">
          <b>${ev.id || ev.kind || "原始出处"}</b>
          <a href="${ev.url || "#"}" target="_blank" rel="noopener">↗ ${ev.locator || ev.url || "查看原文"}</a>
        </div>
      </div>
    `).join("");

    flowBanner.innerHTML = `
      <div class="audit-flow-col left">
        <div class="audit-flow-title">左边：原始来源证明（精确页码 / 元数据冲突 / 原始文件前几行）</div>
        <div class="audit-src-stack">${srcCardsHtml}</div>
      </div>
      <div class="audit-flow-mid">
        <div class="audit-brace">}</div>
        <div class="audit-proc-pill">
          <b>简略处理</b>
          <span>1. 多源抽取与冲突留痕</span>
          <span>2. 条码去重与零交集对齐</span>
          <span>3. CP10K+log1p 汇总打包</span>
        </div>
        <div class="audit-arrow">→</div>
      </div>
      <div class="audit-flow-col right">
        <div class="audit-flow-title">右边：最终汇总表 (.xlsx) 单条记录全貌</div>
        <div class="audit-final-card">
          <div><label>总表行 ID (Sheet 1)</label><code>${r.record_id}</code></div>
          <div><label>层级 1 · 研究共享列</label><span>${r.organism || "Homo sapiens"} · ${r.cell_line} · ${r.modality || "CRISPRi"} · ${r.sample}</span></div>
          <div><label>时间口径（冲突留痕）</label><span>${r.time || "见原文 Methods / GEO"}</span></div>
          <div><label>层级 2 · 单扰动特有列</label><span>靶基因 <b>${r.target_gene}</b> · <b>${formatNum(r.n_perturbed)}</b> 扰动 vs <b>${formatNum(r.n_control)}</b> 对照（零交集）</span></div>
          <div><label>矩阵格式与尺度</label><span>${(r.matrix_format || "h5ad").toUpperCase()} · ${r.matrix_scale || "待核验"}</span></div>
          <div><label>自算统计 vs 作者结论</label><span>${r.observed_summary || "独立自算 33,756 基因 Δ(log1p CP10K)，与作者原文结论分列隔离"}</span></div>
          <div><label>下游防泄漏分组 (Sheet 4)</label><code>${r.split_group || `${r.study_id}_shared_NTC`}</code></div>
        </div>
      </div>
    `;
    dialogBody.append(flowBanner);

    const sec1 = node("section", null, "audit-section shared");
    sec1.innerHTML = `
      <div class="audit-sec-head">
        <span class="audit-tier-badge shared">层级 1 · 研究共享方法学 (Study-Level Shared)</span>
        <span class="audit-sec-sub">同一研究 (${r.study_id}) 下多条扰动记录共同继承的实验设计与数据口径</span>
      </div>
      <div class="audit-kv-grid">
        <div><label>研究标识 (study_id)</label><b>${r.study_id}</b></div>
        <div><label>物种与细胞背景 (organism / cell_line)</label><b>${r.organism || "Homo sapiens"} · ${r.cell_line}</b></div>
        <div><label>扰动模态 (modality)</label><b>${r.modality || "CRISPRi"} (dCas9-KRAB + scRNA-seq)</b></div>
        <div><label>上机样本 / 批次 (sample / gemgroup)</label><b>${r.sample}</b></div>
        <div class="span-2"><label>培养与处理时间口径 (time · 冲突显式留痕)</label><b>${r.time || "见原始论文 Methods 与 GEO 样本页"}</b></div>
        <div><label>共享表达矩阵格式与方向</label><b>${(r.matrix_format || "h5ad").toUpperCase()} · layer=${r.matrix_layer || "X"} · ${r.matrix_orientation || "cells_by_genes"}</b></div>
        <div><label>表达数值尺度 (scale · 闸门必查)</label><b>${r.matrix_scale || "未标注"}</b></div>
        <div class="span-2"><label>共享对照组规则 (control_rule · 共 ${formatNum(r.n_control)} 个 NTC 对照细胞)</label><b>${r.control_rule || "同批次非靶向对照 (NTC)"}</b></div>
        <div class="span-2"><label>下游防数据泄漏分组 (split_group)</label><b><code>${r.split_group || `${r.study_id}_shared_NTC`}</code>（共享同一对照池的记录严禁跨训练/测试集切分）</b></div>
      </div>
    `;
    dialogBody.append(sec1);

    const sec2 = node("section", null, "audit-section specific");
    const limHtml = (r.limitations && r.limitations.length)
      ? r.limitations.map(l => `<li>${l}</li>`).join("")
      : "<li>同批次描述性比较；已隔离作者原文结论与本项目独立计算统计量。</li>";
    sec2.innerHTML = `
      <div class="audit-sec-head">
        <span class="audit-tier-badge specific">层级 2 · 单扰动条件特有信息 (Perturbation-Level Specific)</span>
        <span class="audit-sec-sub">仅属于当前记录 (${r.record_id}) 的靶基因、细胞群、自算响应与边界限制</span>
      </div>
      <div class="audit-kv-grid">
        <div><label>唯一记录 ID (record_id)</label><b><code>${r.record_id}</code></b></div>
        <div><label>目标基因 (target_gene)</label><b>${r.target_gene}</b></div>
        <div><label>身份解析粒度 (identity_resolution)</label><b>${r.identity_resolution || "guide-level"}</b></div>
        <div><label>本扰动特有细胞数 (n_perturbed)</label><b>${formatNum(r.n_perturbed)} 个细胞（与 ${formatNum(r.n_control)} 个对照细胞严格互斥）</b></div>
        <div class="span-2"><label>细胞–向导映射来源 (assignment_source)</label><b>${r.assignment_source || "Author cell metadata / GEO supplementary mapping"}</b></div>
        <div class="span-2"><label>本项目独立自算响应 (observed_response · 与作者结论严格隔离)</label><b>${r.observed_summary || "mean(log1p(CP10K)) perturbed minus control"}</b></div>
        <div class="span-2"><label>代码级 7 道核验断言 (read_record.py)</label><b>${r.tier === "linked_only" ? "已读取矩阵，但因 scale_provenance 缺证被 Skill 2 闸门拦截，禁止进入计算与导出" : "非空 ✓ · 组内去重 ✓ · 组间零交集 ✓ · 人数匹配 ✓ · 矩阵索引 100% 命中 ✓ · target/is_control 反向核对 ✓ · 总计数 > 0 ✓"}</b></div>
        <div class="span-2"><label>适用边界与局限声明 (limitations)</label><ul class="audit-lim-list">${limHtml}</ul></div>
      </div>
    `;
    dialogBody.append(sec2);

    const sec3 = node("section", null, "audit-section prov");
    const provRows = isLalli ? [
      [
        "实验背景与细胞系",
        "研究共享",
        `${r.organism || "Homo sapiens"} · LUHMES · dCas9-KRAB · 批次 GSM4219576`,
        `<a href="${paperUrl}" target="_blank" rel="noopener" class="audit-inline-link">↗ Lalli2020_en.pdf 第 2–3 页 (Results / Fig. 1) & 第 5 页 (Fig. 2B/C)</a>`
      ],
      [
        "处理时间与冲突留痕",
        "研究共享",
        `GEO 标 day 8 vs 正文写 7 days（双口径并列留痕，拒绝擅自覆盖）`,
        `<a href="${paperUrl}" target="_blank" rel="noopener" class="audit-inline-link">↗ 正文第 4 页 ("7 d")</a> ｜ <a href="${geoUrl}" target="_blank" rel="noopener" class="audit-inline-link">↗ GEO GSM4219576 Characteristics ("day 8")</a>`
      ],
      [
        "目标基因与细胞映射",
        "单扰动特有",
        `${r.target_gene} (${r.identity_resolution || "target-level"}) · ${formatNum(r.n_perturbed)} 扰动 vs ${formatNum(r.n_control)} 对照（严格零交集）`,
        `<code>GSM4219576_Run2_Cell_Guide_Lookup.csv.gz</code>（列 <code>CellBarcode,sgRNA,Count</code>；SHA-256: <code>dc53f843...</code>）`
      ],
      [
        "原始矩阵与表达尺度",
        "研究共享",
        `H5AD (33,756 基因 × 4,683 细胞) · Cell Ranger raw gene counts（非负整数校验通过）`,
        `<code>Run2_matrix_fresh.mtx.gz</code> + <code>barcodes/genes.tsv.gz</code> ｜ <a href="${geoUrl}" target="_blank" rel="noopener" class="audit-inline-link">↗ GEO Data processing</a>`
      ],
      [
        "作者结论 vs 自算统计",
        "单扰动特有",
        `作者结论独立存证（不混写）；本项目独立自算 33,756 基因 Δ(log1p CP10K) 写入 <code>${r.record_id}_response.csv</code>`,
        `<a href="${supplUrl}" target="_blank" rel="noopener" class="audit-inline-link">↗ Supplemental Fig. S9（作者细胞标签丰度）</a> ｜ <code>${r.record_id}_response.csv</code>`
      ],
      [
        "下游建模与防泄漏接口",
        "研究共享",
        `4 键白名单 Input + 263 对照基线 X + Δ向量 Target + <code>split_group=${r.split_group || "lalli2020_GSM4219576_NTC"}</code>`,
        `<code>ECE449_CRISPRi_Perturbation_Dataset_Final.xlsx</code> (Sheet 4) / <code>classroom_validate.py</code>`
      ],
    ] : [
      ["实验背景与细胞系", "研究共享", `${r.organism || "Homo sapiens"} · ${r.cell_line} · 批次 ${r.sample}`, makeLink(evPaper, "论文 Methods / Results 原文")],
      ["处理时间与实验流程", "研究共享", r.time || "见原文 Methods / GEO Protocol", makeLink(evTime, "GEO Treatment protocol / Results")],
      ["目标基因与细胞映射", "单扰动特有", `${r.target_gene} (${r.identity_resolution || "guide-level"}) · ${formatNum(r.n_perturbed)} 扰动 vs ${formatNum(r.n_control)} 对照`, `${r.assignment_source || "作者细胞标签表"} ｜ ${makeLink(evGeo, "GEO 补充文件")}`],
      ["原始矩阵与表达尺度", "研究共享", `${(r.matrix_format || "h5ad").toUpperCase()} · ${r.matrix_scale || "待核验"}`, makeLink(evGeo, "GEO / 仓库 Data processing")],
      ["作者结论 vs 自算统计", "单扰动特有", r.observed_summary || "作者原文结论与本项目独立自算统计严格分列隔离存储", makeLink(evFinding, "原文对应 Figure / Supplemental Figure")],
      ["下游建模与防泄漏接口", "研究共享", r.tier === "linked_only" ? "已拦截（linked_only），禁止导出模型数组" : `4 键白名单 Input + log1p CP10K delta Target + split_group=${r.split_group || `${r.study_id}_shared_NTC`}`, `<code>ECE449_CRISPRi_Perturbation_Dataset_Final.xlsx</code> / <code>response_schema.json</code>`],
    ];
    sec3.innerHTML = `
      <div class="audit-sec-head">
        <span class="audit-tier-badge prov">全程字段级可定位溯源表 (Field-Level Provenance)</span>
        <span class="audit-sec-sub">逐项标注所属层级与精确可跳转出处（章节 / 图号 / 表号 / 补充文件 / GEO 段落）</span>
      </div>
      <div class="audit-table-wrap">
        <table class="audit-prov-table">
          <thead>
            <tr><th>关键事实 / 字段</th><th>所属层级</th><th>提取值与核验状态</th><th>可定位出处（点击直达）</th></tr>
          </thead>
          <tbody>
            ${provRows.map(([field, lv, val, src]) => `
              <tr>
                <td><b>${field}</b></td>
                <td><span class="audit-lv-tag ${lv === "研究共享" ? "shared" : "specific"}">${lv}</span></td>
                <td>${val}</td>
                <td>${src}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
    dialogBody.append(sec3);

    // Model Input / Target Export Preview (for all 10 PASS studies vs gated block)
    const secModel = node("section", null, "audit-section " + (r.tier === "linked_only" ? "warn" : "shared"));
    if (r.tier === "linked_only") {
      secModel.innerHTML = `
        <div class="audit-sec-head">
          <span class="audit-tier-badge">⛔ 模型 Input / Target 导出已拦截 (Skill 2 闸门)</span>
          <span class="audit-sec-sub">缺表达尺度证明 (scale_provenance)，严禁生成训练数组</span>
        </div>
        <p style="margin:6px 0 0;font-size:13px;color:var(--rose)">该记录矩阵文件名与数值类型存在尺度冲突，Skill 2 已将其降级为 <code>linked_only</code>，仅保留文献溯源展示，禁止导出下游模型 <code>Input / Target</code>。</p>`;
    } else {
      const splitGroup = r.split_group || `${r.study_id}_${r.sample || "shared"}_NTC`;
      const modelPayload = {
        record_id: r.record_id,
        split_group: splitGroup,
        Input: {
          target_gene: r.target_gene,
          cell_line: r.cell_line || "see_context",
          baseline_array: "X_control_mean_log1p_cp10k",
          n_control_cells: r.n_control,
        },
        Target: {
          response_array: "Y_delta_mean_log1p_cp10k",
          definition: "mean(log1p(CP10K)) perturbed - control",
          n_perturbed_cells: r.n_perturbed,
        },
        leakage_guard: "4-key Input whitelist enforced; perturbed_mean, delta & author_findings strictly excluded from Input",
      };
      secModel.innerHTML = `
        <div class="audit-sec-head">
          <span class="audit-tier-badge shared">📦 下游模型 Input / Target 转换预览（10 篇 PASS 统一标准接口）</span>
          <span class="audit-sec-sub">可直接通过 read_record.py + 统一归一化流程导出为 .npz 数值数组</span>
        </div>`;
      secModel.append(node("pre", JSON.stringify(modelPayload, null, 2)));
    }
    dialogBody.append(secModel);

    if (allEv.length) {
      const sec4 = node("section", null, "audit-section");
      const kindLabel = (k) => ({
        author_finding: "作者结论 / 图表",
        source_location: "原文 / 仓库定位",
        data_file: "原始数据文件",
        record_evidence: "记录直链证据",
      }[k] || "溯源证据");
      sec4.innerHTML = `
        <div class="audit-sec-head">
          <span class="audit-tier-badge">原始证据索引明细（共 ${allEv.length} 条 · 可下滑逐条反查）</span>
        </div>
        <div class="audit-ev-list">
          ${allEv.map(ev => `
            <a class="audit-ev-row" href="${ev.url}" target="_blank" rel="noopener">
              <span class="audit-ev-kind">${kindLabel(ev.kind)}</span>
              <span class="audit-ev-loc">↗ ${ev.locator}</span>
              <span class="audit-ev-id">${ev.id}</span>
            </a>`).join("")}
        </div>
      `;
      dialogBody.append(sec4);
    }

    const actions = node("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:12px";
    const receiptBtn = node("button", r.tier === "linked_only" ? "查看退回回执 JSON ›" : "查看完整核验回执 JSON ›", "wb-btn primary sm");
    receiptBtn.type = "button";
    receiptBtn.addEventListener("click", () => inspectReceipt("核验回执", r.receipt_url, r.target_gene, r.record_id));
    actions.append(receiptBtn);
    dialogBody.append(actions);
  }

  async function openSpotCheckById(recordId) {
    if (!atlasData) await loadAtlas();
    const rec = atlasData?.records?.find(r => r.record_id === recordId);
    if (rec) openSpotCheckModal(rec);
  }

  async function randomSpotCheck() {
    if (!atlasData) await loadAtlas();
    if (!atlasData?.records?.length) return;
    const pool = atlasData.records;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    openSpotCheckModal(pick);
  }

  byId("atlas-random-btn")?.addEventListener("click", randomSpotCheck);
  byId("hero-random-audit")?.addEventListener("click", randomSpotCheck);

  /* ================= EXPERIMENTS LAB ================= */
  async function loadExperiments() {
    try {
      const res = await fetch("/api/experiments");
      if (!res.ok) throw new Error("HTTP " + res.status);
      experimentsData = await res.json();
      renderAllExperiments();
    } catch (err) {
      byId("gate-ablation-board").textContent = "无法加载实验数据：" + err.message;
    }
  }

  function renderAllExperiments() {
    if (!experimentsData || !charts()) return;
    charts().renderGateAblationBoard(byId("gate-ablation-board"), experimentsData.gate_ablation, currentGateMode);
    charts().renderControlSensitivityChart(byId("control-sensitivity-chart"), experimentsData.control_sensitivity, currentSensMetric);
    charts().renderBlindRetestCharts(byId("blind-bar-chart"), byId("blind-heatmap-box"), experimentsData.blind_retest);
    charts().renderJostKnockdownChart(byId("jost-kd-chart"), experimentsData.jost_knockdown);
  }

  document.querySelectorAll("#gate-mode-toggle .seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentGateMode = btn.dataset.mode;
      document.querySelectorAll("#gate-mode-toggle .seg-btn").forEach(b => b.classList.toggle("active", b === btn));
      if (experimentsData) charts().renderGateAblationBoard(byId("gate-ablation-board"), experimentsData.gate_ablation, currentGateMode);
    });
  });

  document.querySelectorAll("#sens-metric-toggle .seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentSensMetric = btn.dataset.metric;
      document.querySelectorAll("#sens-metric-toggle .seg-btn").forEach(b => b.classList.toggle("active", b === btn));
      if (experimentsData) charts().renderControlSensitivityChart(byId("control-sensitivity-chart"), experimentsData.control_sensitivity, currentSensMetric);
    });
  });

  /* ================= STARTUP ================= */
  async function startup() {
    redrawDAG();
    renderCanvas(true);
    try {
      if (location.protocol === "file:") throw new Error("离线文件模式");
      const res = await fetch("/api/status");
      if (!res.ok) throw new Error("运行台未连接");
      const state = await res.json();
      if (state.service !== "ece449-classroom") throw new Error("运行台未连接");
      if (Array.isArray(state.deepseek_models)) {
        for (const opt of modelSel.options) opt.disabled = !state.deepseek_models.includes(opt.value);
      }
      if (state.bohr) {
        bohrConfigured = Boolean(state.bohr.configured);
        updateDsBadge();
        if (state.bohr.model && bohrModelInput) bohrModelInput.value = state.bohr.model;
        if (bohrBadge) {
          bohrBadge.className = "wb-tag " + (bohrConfigured ? "ok" : "warn");
          bohrBadge.textContent = bohrConfigured
            ? `✓ 本机 .env.local 已就绪 (${state.bohr.host})`
            : "未配置 .env.local（可复制 bohr.env.example）";
        }
      }
      available = true;
      startBtn.disabled = false;
      setStatus("本机就绪", "idle");
      if (railStateEl) railStateEl.textContent = "在线 · 127.0.0.1";
      loadAtlas();
      loadExperiments();
      if (state.run_id) connect(state.run_id);
    } catch (err) {
      startBtn.hidden = true;
      openBtn.hidden = false;
      byId("live-settings").hidden = true;
      setStatus("离线归档视图", "idle");
      if (railStateEl) railStateEl.textContent = "离线静态模式";
      setNotice("请双击项目根目录的 Start-ECE449.cmd 启动本机实时运行台（端口 8895），以启用一键实跑、16 条全景图谱与交互式消融图表。");
    }
  }

  startup();
})();
