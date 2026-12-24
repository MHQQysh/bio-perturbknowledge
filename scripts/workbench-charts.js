/* Pure Offline Interactive SVG Visualization Engine for Bio-PerturbKnowledge Workbench */
window.WorkbenchCharts = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  let tooltipEl = null;

  function ensureTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.createElement("div");
      tooltipEl.className = "chart-tooltip";
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  }

  function showTip(evt, html) {
    const tip = ensureTooltip();
    tip.innerHTML = html;
    tip.classList.add("visible");
    const pad = 14;
    const x = Math.min(window.innerWidth - tip.offsetWidth - pad, evt.clientX + pad);
    const y = Math.min(window.innerHeight - tip.offsetHeight - pad, evt.clientY + pad);
    tip.style.left = Math.max(pad, x) + "px";
    tip.style.top = Math.max(pad, y) + "px";
  }

  function hideTip() {
    if (tooltipEl) tooltipEl.classList.remove("visible");
  }

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = String(text);
    return node;
  }

  /* 1. Animated Dual-Skill Pipeline DAG */
  const DAG_NODES = [
    { id: "discover", label: "PubMed 检索", sub: "论文初筛 (33→11)", artifact: "paper-discovery 候选单", x: 16, y: 34, w: 142, group: "s1" },
    { id: "geo", label: "GEO & 正文", sub: "全文XML+补材防反爬", artifact: "article.xml / 证据句", x: 174, y: 34, w: 142, group: "s1" },
    { id: "llm", label: "DeepSeek 初审", sub: "可选资格门控", artifact: "准入理由与缺口检查", x: 332, y: 34, w: 142, group: "s1" },
    { id: "prepare", label: "Skill 1 联接", sub: "矩阵对齐+Schema分层", artifact: "lalli-handoff 交接包", x: 490, y: 34, w: 148, group: "s1" },
    { id: "verify", label: "Skill 2 核验", sub: "7道断言+尺度闸门", artifact: "lalli-receipt 核验回执", x: 660, y: 34, w: 148, group: "s2" },
    { id: "compute", label: "响应重算", sub: "CP10K+log1p 均值差", artifact: "*_response 逐基因表", x: 824, y: 34, w: 142, group: "s2" },
    { id: "export", label: "校验与导出", sub: "SHA256+4键防泄漏", artifact: "model-arrays.npz 数组", x: 982, y: 34, w: 146, group: "s2" },
  ];

  function isLight() {
    return document.documentElement.dataset.theme === "light";
  }

  function themeColors() {
    if (isLight()) {
      return {
        ink: "#0f2933",
        sub: "#47626b",
        axis: "#526a73",
        grid: "rgba(15, 41, 51, 0.14)",
        zeroLine: "rgba(15, 41, 51, 0.38)",
        s1BoxFill: "rgba(11, 132, 122, 0.06)",
        s1BoxStroke: "rgba(11, 132, 122, 0.42)",
        s1Title: "#0b6e66",
        s2BoxFill: "rgba(2, 132, 199, 0.06)",
        s2BoxStroke: "rgba(2, 132, 199, 0.42)",
        s2Title: "#0369a1",
        edgeIdle: "#94a3b8",
        edgeOk: "#0b847a",
        loopStroke: "#d97706",
        loopFill: "#fffbeb",
        loopText: "#92400e",
        trackBg: "rgba(15, 41, 51, 0.08)",
        kdText: "#0b6e66",
        targetGold: "#b45309",
        downCol: "#e11d48",
        upCol: "#0284c7",
        dag: {
          idle: { fill: "#ffffff", stroke: "#94a3b8", text: "#1e3a45", sub: "#526a73", badge: "○" },
          running: { fill: "#fef3c7", stroke: "#d97706", text: "#78350f", sub: "#92400e", badge: "◉" },
          ok: { fill: "#e6f7f2", stroke: "#0b847a", text: "#0a332f", sub: "#2f5f5b", badge: "✓" },
          failed: { fill: "#ffe4e6", stroke: "#e11d48", text: "#881337", sub: "#9f1239", badge: "!" },
          skipped: { fill: "#f1f5f9", stroke: "#cbd5e1", text: "#64748b", sub: "#94a3b8", badge: "–" },
        },
        sensColors: { GNB2L1: "#0b847a", MTOR: "#0284c7", DUT: "#6d28d9" },
        dotStroke: "#ffffff",
      };
    }
    return {
      ink: "#ecf7f5",
      sub: "#8eb1b8",
      axis: "#94a3b8",
      grid: "rgba(148, 163, 184, 0.18)",
      zeroLine: "rgba(148, 163, 184, 0.45)",
      s1BoxFill: "rgba(20,184,166,0.06)",
      s1BoxStroke: "rgba(45,212,191,0.32)",
      s1Title: "#5eead4",
      s2BoxFill: "rgba(56,189,248,0.06)",
      s2BoxStroke: "rgba(56,189,248,0.35)",
      s2Title: "#38bdf8",
      edgeIdle: "#4b747a",
      edgeOk: "#2dd4bf",
      loopStroke: "#f59e0b",
      loopFill: "#1a1812",
      loopText: "#fbbf24",
      trackBg: "rgba(148,163,184,0.12)",
      kdText: "#5eead4",
      targetGold: "#fbbf24",
      downCol: "#fb7185",
      upCol: "#38bdf8",
      dag: {
        idle: { fill: "#0d1f2b", stroke: "rgba(148,163,184,0.35)", text: "#cbd5e1", sub: "#8eb1b8", badge: "○" },
        running: { fill: "rgba(245,158,11,0.16)", stroke: "#fbbf24", text: "#fef3c7", sub: "#fde68a", badge: "◉" },
        ok: { fill: "rgba(16,185,129,0.18)", stroke: "#2dd4bf", text: "#ecfdf5", sub: "#99f6e4", badge: "✓" },
        failed: { fill: "rgba(244,63,94,0.20)", stroke: "#fb7185", text: "#ffe4e6", sub: "#fecdd3", badge: "!" },
        skipped: { fill: "rgba(100,116,139,0.12)", stroke: "rgba(148,163,184,0.28)", text: "#94a3b8", sub: "#64748b", badge: "–" },
      },
      sensColors: { GNB2L1: "#2dd4bf", MTOR: "#38bdf8", DUT: "#a78bfa" },
      dotStroke: "#060e14",
    };
  }

  function renderPipelineDAG(container, nodeStates = {}, onNodeClick = null) {
    container.replaceChildren();
    const T = themeColors();
    const svg = el("svg", { viewBox: "0 0 1144 196", class: "dag-svg", role: "img", "aria-label": "双 Skill 实时执行流程图" });

    // Defs for arrow markers
    const defs = el("defs");
    const addMarker = (id, color) => {
      const m = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" });
      m.append(el("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: color }));
      defs.append(m);
    };
    addMarker("arr-idle", T.edgeIdle);
    addMarker("arr-ok", T.edgeOk);
    addMarker("arr-loop", T.loopStroke);
    svg.append(defs);

    // Skill Group Containers
    svg.append(
      el("rect", { x: 8, y: 8, width: 638, height: 120, rx: 12, fill: T.s1BoxFill, stroke: T.s1BoxStroke, "stroke-dasharray": "5 4" }),
      el("text", { x: 20, y: 24, fill: T.s1Title, "font-size": 11, "font-family": "Consolas,monospace", "font-weight": 700 }, "SKILL 1 · retrieve-link v1.1 (检索初筛 · 全文/补材 · 矩阵联接与 Schema 分层)"),
      el("rect", { x: 652, y: 8, width: 484, height: 120, rx: 12, fill: T.s2BoxFill, stroke: T.s2BoxStroke, "stroke-dasharray": "5 4" }),
      el("text", { x: 664, y: 24, fill: T.s2Title, "font-size": 11, "font-family": "Consolas,monospace", "font-weight": 700 }, "SKILL 2 · validate-compare-export v1.1 (7 道硬核验 · CP10K 重算 · 零泄漏导出)")
    );

    // Forward Edges
    for (let i = 0; i < DAG_NODES.length - 1; i++) {
      const a = DAG_NODES[i];
      const b = DAG_NODES[i + 1];
      const done = nodeStates[a.id] === "ok";
      svg.append(el("line", {
        x1: a.x + a.w, y1: a.y + 42, x2: b.x - 2, y2: b.y + 42,
        stroke: done ? T.edgeOk : T.edgeIdle,
        "stroke-width": done ? 2.2 : 1.5,
        "marker-end": done ? "url(#arr-ok)" : "url(#arr-idle)"
      }));
    }

    // Feedback Loop (Skill 2 -> Skill 1)
    svg.append(
      el("path", {
        d: "M 734 118 L 734 162 Q 734 170 726 170 L 572 170 Q 564 170 564 162 L 564 122",
        fill: "none", stroke: T.loopStroke, "stroke-width": 1.8, "stroke-dasharray": "5 4", "marker-end": "url(#arr-loop)"
      }),
      el("rect", { x: 584, y: 158, width: 130, height: 24, rx: 6, fill: T.loopFill, stroke: T.loopStroke }),
      el("text", { x: 649, y: 174, fill: T.loopText, "font-size": 11, "text-anchor": "middle", "font-family": "Consolas,monospace", "font-weight": 700 }, "缺证退回补证 ↩")
    );

    // Nodes
    for (const n of DAG_NODES) {
      const st = nodeStates[n.id] || "idle";
      const pal = T.dag[st] || T.dag.idle;
      const g = el("g", { class: "dag-node", "data-node": n.id });
      g.append(
        el("rect", {
          x: n.x, y: n.y, width: n.w, height: 84, rx: 10,
          fill: pal.fill, stroke: pal.stroke, "stroke-width": st === "running" || st === "ok" ? 2 : 1.3,
          class: st === "running" ? "node-box dag-pulse" : "node-box"
        }),
        el("text", { x: n.x + 10, y: n.y + 24, fill: pal.stroke, "font-size": 12.5, "font-weight": 800, "font-family": "Consolas,monospace" }, pal.badge),
        el("text", { x: n.x + 25, y: n.y + 24, fill: pal.text, "font-size": 12.5, "font-weight": 700 }, n.label),
        el("text", { x: n.x + 10, y: n.y + 47, fill: pal.sub, "font-size": 10.5, "font-family": "Consolas,monospace" }, n.sub),
        el("text", { x: n.x + 10, y: n.y + 68, fill: pal.stroke, "font-size": 9.8, "font-family": "Consolas,monospace", "font-weight": 600 }, n.artifact || "")
      );
      if (onNodeClick) {
        g.addEventListener("click", () => onNodeClick(n.id));
      }
      svg.append(g);
    }

    container.append(svg);
  }

  /* 2. Control Sensitivity Dot & Range Plot (30 real Jost re-runs) */
  function renderControlSensitivityChart(container, rows, metric = "r") {
    container.replaceChildren();
    if (!rows || !rows.length) {
      container.textContent = "暂无对照敏感性数据。";
      return;
    }
    const T = themeColors();
    const genes = ["GNB2L1", "MTOR", "DUT"];
    const colors = T.sensColors;
    const W = 740, H = 260;
    const pad = { top: 26, right: 34, bottom: 42, left: 86 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    const vals = rows.map(d => metric === "r" ? d.r : d.delta);
    let minV = Math.min(...vals), maxV = Math.max(...vals);
    if (metric === "r") {
      minV = Math.min(0.75, Math.floor(minV * 20) / 20);
      maxV = 1.0;
    } else {
      minV = Math.min(-2.0, Math.floor(minV * 5) / 5);
      maxV = Math.max(0.05, maxV + 0.1);
    }
    const sx = v => pad.left + ((v - minV) / (maxV - minV || 1)) * innerW;
    const sy = idx => pad.top + ((idx + 0.5) / genes.length) * innerH;

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, style: "width:100%;height:auto;display:block" });

    // Grid lines
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = minV + (i / ticks) * (maxV - minV);
      const x = sx(v);
      svg.append(
        el("line", { x1: x, y1: pad.top, x2: x, y2: H - pad.bottom, stroke: T.grid, "stroke-dasharray": "3 3" }),
        el("text", { x, y: H - pad.bottom + 18, fill: T.sub, "font-size": 11, "text-anchor": "middle", "font-family": "Consolas,monospace" }, v.toFixed(2))
      );
    }
    if (metric === "delta" && minV < 0 && maxV > 0) {
      const zx = sx(0);
      svg.append(el("line", { x1: zx, y1: pad.top, x2: zx, y2: H - pad.bottom, stroke: T.loopStroke, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
    }

    // Axis title
    svg.append(el("text", {
      x: pad.left + innerW / 2, y: H - 6, fill: T.axis, "font-size": 11.5, "text-anchor": "middle", "font-family": "Consolas,monospace"
    }, metric === "r" ? "Pearson r vs Pooled 779-Cell NTC (10 Subsets × 3 Targets = 30 Re-runs)" : "Target Gene Δ mean(log1p CP10K) — All 30 Re-runs Strictly Negative (< 0)"));

    genes.forEach((gene, gi) => {
      const sub = rows.filter(r => r.gene === gene);
      const y = sy(gi);
      const col = colors[gene];
      const mvals = sub.map(d => metric === "r" ? d.r : d.delta);
      const lo = Math.min(...mvals), hi = Math.max(...mvals);
      const mean = mvals.reduce((a, b) => a + b, 0) / mvals.length;

      svg.append(
        el("text", { x: pad.left - 14, y: y + 4, fill: T.ink, "font-size": 13, "font-weight": 700, "text-anchor": "end", "font-family": "Consolas,monospace" }, gene),
        el("line", { x1: sx(lo), y1: y, x2: sx(hi), y2: y, stroke: col, "stroke-width": 4, "stroke-linecap": "round", "stroke-opacity": 0.35 })
      );

      sub.forEach((d, di) => {
        const val = metric === "r" ? d.r : d.delta;
        const jitter = ((di % 3) - 1) * 7;
        const c = el("circle", {
          cx: sx(val), cy: y + jitter, r: 5.5, fill: col, stroke: T.dotStroke, "stroke-width": 1.5, style: "cursor:pointer"
        });
        c.addEventListener("mousemove", evt => showTip(evt,
          `<b>${d.gene}</b> (${d.record_id})<br>Guide: ${d.control_guide}<br>n_control: ${d.n_control}<br>Pearson r: <b>${d.r.toFixed(4)}</b><br>Δ log1p CP10K: <b>${d.delta.toFixed(4)}</b>`
        ));
        c.addEventListener("mouseleave", hideTip);
        svg.append(c);
      });

      // Mean diamond
      const mx = sx(mean);
      svg.append(el("polygon", {
        points: `${mx},${y - 8} ${mx + 7},${y} ${mx},${y + 8} ${mx - 7},${y}`,
        fill: "#ffffff", stroke: col, "stroke-width": 2
      }));
      svg.append(el("text", {
        x: sx(hi) + 10, y: y + 4, fill: col, "font-size": 11, "font-family": "Consolas,monospace", "font-weight": 700
      }, `${lo.toFixed(2)}..${hi.toFixed(2)}`));
    });

    container.append(svg);
  }

  /* 3. Side-by-Side Gate Ablation Visual Matrix (Single-Page View) */
  function renderGateAblationBoard(container, rows) {
    container.replaceChildren();
    if (!rows || !rows.length) return;
    const reasonMap = {
      scale_provenance: "表达尺度不明：文件名含 normalized 但数值为整数，缺乏尺度证明（scale_provenance）",
      located_evidence: "缺失溯源证据：原始论文 / GEO 出处链接被删除，无法反查（located_evidence）",
      group_sizes_match: "细胞数被篡改：记录声明的对照细胞数与表达矩阵实际人数不一致（group_sizes_match）",
      fresh_reader_success: "核验回执冒用：回执身份与当前记录 ID 不匹配，疑似移花接木（fresh_reader_success）",
    };

    const tableWrap = document.createElement("div");
    tableWrap.className = "wb-table-wrap";
    const table = document.createElement("table");
    table.className = "wb-table";
    table.innerHTML = `<thead><tr>
      <th>测试案例</th><th>w/o Skill 2</th><th>w/ Skill 2</th><th>错误 / 拦截原因</th>
    </tr></thead>`;
    const tbody = document.createElement("tbody");

    let woCorrect = 0;
    let wCorrect = 0;
    for (const r of rows) {
      const woOk = r.reader_only_admit === r.expected_admit;
      const wOk = r.full_gate_admit === r.expected_admit;
      if (woOk) woCorrect++;
      if (wOk) wCorrect++;

      const woTag = !woOk
        ? `<span class="wb-tag err">✕ 错误放行</span>`
        : (r.reader_only_admit ? `<span class="wb-tag ok">✓ 正确准入</span>` : `<span class="wb-tag ok">🛡 正确拦截</span>`);
      const wTag = !wOk
        ? `<span class="wb-tag err">✕ 错误放行</span>`
        : (r.full_gate_admit ? `<span class="wb-tag ok">✓ 正确准入</span>` : `<span class="wb-tag ok">🛡 正确拦截</span>`);
      const zhReason = r.checks_failed
        ? (reasonMap[r.checks_failed] || `触发校验失败：<code>${r.checks_failed}</code>`)
        : `<span style="color:var(--muted)">数据合规，无错误</span>`;

      const tr = document.createElement("tr");
      tr.innerHTML = `<td><code>${r.case}</code></td><td>${woTag}</td><td>${wTag}</td><td>${zhReason}</td>`;
      tbody.append(tr);
    }
    table.append(tbody);
    tableWrap.append(table);

    const woPct = ((woCorrect / rows.length) * 100).toFixed(1);
    const wPct = ((wCorrect / rows.length) * 100).toFixed(1);
    const banner = document.createElement("div");
    banner.style.cssText = "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;padding:10px 14px;border-radius:10px;border:1px solid var(--line);background:var(--bg-soft)";
    banner.innerHTML = `
      <span style="font-size:13px"><b>同屏消融总览（共 ${rows.length} 个测试案例）</b></span>
      <span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <span class="wb-tag err" style="font-size:13px;padding:5px 12px">w/o Skill 2 正确率：${woCorrect} / ${rows.length}（${woPct}%）</span>
        <span style="font-weight:800;color:var(--teal-bright)">→</span>
        <span class="wb-tag ok" style="font-size:13px;padding:5px 12px">w/ Skill 2 正确率：${wCorrect} / ${rows.length}（${wPct}%）</span>
      </span>`;
    container.append(banner, tableWrap);
  }

  /* 4. Blind Agent Retest Bar + Field Heatmap */
  function renderBlindRetestCharts(barContainer, heatContainer, blindData) {
    barContainer.replaceChildren();
    heatContainer.replaceChildren();
    if (!blindData || !blindData.arms) return;

    // Bar Chart
    const T = themeColors();
    const arms = blindData.arms;
    const W = 480, H = 220;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, style: "width:100%;height:auto;display:block" });
    const colors = isLight() ? ["#64748b", "#0284c7", "#0b847a"] : ["#64748b", "#38bdf8", "#2dd4bf"];
    const barW = 76;
    const baseY = 176;
    const maxH = 128;

    [0, 10, 20, 30].forEach(tick => {
      const y = baseY - (tick / 30) * maxH;
      svg.append(
        el("line", { x1: 42, y1: y, x2: W - 16, y2: y, stroke: T.grid, "stroke-dasharray": "3 3" }),
        el("text", { x: 34, y: y + 4, fill: T.sub, "font-size": 10.5, "text-anchor": "end", "font-family": "Consolas,monospace" }, tick)
      );
    });

    arms.forEach((a, i) => {
      const x = 76 + i * 136;
      const h = (a.evidence_correct / (a.evidence_total || 30)) * maxH;
      const y = baseY - h;
      const rect = el("rect", { x, y, width: barW, height: h, rx: 8, fill: colors[i] || "#0b847a", style: "cursor:pointer" });
      rect.addEventListener("mousemove", evt => showTip(evt,
        `<b>${a.label} (${a.arm})</b><br>严格证据定位: <b>${a.evidence_correct}/${a.evidence_total}</b><br>事实字段: ${a.facts_correct}/${a.facts_total}<br>分析准入: ${a.admission_correct}/${a.admission_total}`
      ));
      rect.addEventListener("mouseleave", hideTip);
      svg.append(
        rect,
        el("text", { x: x + barW / 2, y: y - 8, fill: T.ink, "font-size": 14, "font-weight": 800, "text-anchor": "middle", "font-family": "Consolas,monospace" }, `${a.evidence_correct}/${a.evidence_total}`),
        el("text", { x: x + barW / 2, y: baseY + 18, fill: T.ink, "font-size": 11.5, "font-weight": 700, "text-anchor": "middle" }, a.short),
        el("text", { x: x + barW / 2, y: baseY + 34, fill: T.sub, "font-size": 10, "text-anchor": "middle", "font-family": "Consolas,monospace" }, `事实 ${a.facts_correct}/${a.facts_total} · 准入 ${a.admission_correct}/${a.admission_total}`)
      );
    });
    barContainer.append(svg);

    // Heatmap of 5 cases x 6 fields for K19 vs K57 vs K86
    const cases = ["P01", "P02", "P03", "P04", "P05"];
    const fields = ["sample_id", "n_perturbed", "n_control", "control_scope", "scale", "decision"];
    const cellMap = new Map();
    for (const c of blindData.cells) {
      cellMap.set(`${c.arm}|${c.case_id}|${c.field}`, c);
    }

    const wrap = document.createElement("div");
    wrap.className = "wb-table-wrap";
    const tbl = document.createElement("table");
    tbl.className = "wb-table";
    tbl.innerHTML = `<thead><tr><th>案例 / 字段</th><th>Baseline K19</th><th>Skill v1.0 K57</th><th>Skill v1.1 K86</th></tr></thead>`;
    const tbody = document.createElement("tbody");

    for (const cid of cases) {
      for (const fld of fields) {
        const c19 = cellMap.get(`K19|${cid}|${fld}`);
        const c57 = cellMap.get(`K57|${cid}|${fld}`);
        const c86 = cellMap.get(`K86|${cid}|${fld}`);
        // Show rows where any arm differed, plus summary indicator
        if (c19?.evidence_correct && c57?.evidence_correct && c86?.evidence_correct) continue;
        const tr = document.createElement("tr");
        const badge = c => c?.evidence_correct
          ? `<span class="wb-tag ok">✓ 精确引用</span>`
          : `<span class="wb-tag err">✗ 冗余/错引 ${c?.cited || ""}</span>`;
        tr.innerHTML = `<td><code>${cid} · ${fld}</code></td><td>${badge(c19)}</td><td>${badge(c57)}</td><td>${badge(c86)}</td>`;
        tbody.append(tr);
      }
    }
    tbl.append(tbody);
    wrap.append(tbl);
    const note = document.createElement("p");
    note.style.cssText = "margin:8px 0 0;font-size:12px;color:var(--muted)";
    note.textContent = "上表仅聚焦存在差异的 4 项严格证据定位（其余 26 项三组均满分）；Dual-Skill v1.1 (K86) 将这 4 项全部修正至 30/30。";
    heatContainer.append(wrap, note);
  }

  /* 5. Live Perturbation Response Divergent Lollipop Chart (Real Lalli CSV) */
  function renderLiveResponseChart(container, condition) {
    container.replaceChildren();
    if (!condition) {
      container.innerHTML = `<p style="color:var(--muted);font-size:13px">完成一次实时运行后，此处将自动渲染 33,756 基因中真实计算出的 Top 上调/下调差异基因图谱。</p>`;
      return;
    }
    const items = [...(condition.top_down || []), ...(condition.top_up || [])].sort((a, b) => a.delta - b.delta);
    if (!items.length) return;

    const T = themeColors();
    const rowH = 24;
    const W = 720;
    const H = items.length * rowH + 56;
    const pad = { top: 24, right: 54, bottom: 28, left: 130 };
    const innerW = W - pad.left - pad.right;
    const maxAbs = Math.max(0.2, ...items.map(d => Math.abs(d.delta)));
    const sx = v => pad.left + ((v + maxAbs) / (2 * maxAbs)) * innerW;
    const zeroX = sx(0);

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, style: "width:100%;height:auto;display:block" });
    svg.append(
      el("line", { x1: zeroX, y1: pad.top - 4, x2: zeroX, y2: H - pad.bottom, stroke: T.zeroLine, "stroke-width": 1.4 }),
      el("text", { x: zeroX, y: 14, fill: T.sub, "font-size": 10.5, "text-anchor": "middle", "font-family": "Consolas,monospace" }, "Δ mean(log1p CP10K) = 0")
    );

    items.forEach((d, i) => {
      const y = pad.top + i * rowH + rowH / 2;
      const x = sx(d.delta);
      const isDown = d.delta < 0;
      const col = isDown ? T.downCol : T.upCol;
      const label = d.symbol || d.gene_id;
      const isTarget = label.toUpperCase() === condition.target.toUpperCase();

      svg.append(
        el("text", {
          x: pad.left - 10, y: y + 4,
          fill: isTarget ? T.targetGold : T.ink,
          "font-size": 11.5, "font-weight": isTarget ? 800 : 600,
          "text-anchor": "end", "font-family": "Consolas,monospace"
        }, isTarget ? `★ ${label}` : label),
        el("line", { x1: zeroX, y1: y, x2: x, y2: y, stroke: col, "stroke-width": 3, "stroke-linecap": "round" })
      );
      const dot = el("circle", { cx: x, cy: y, r: isTarget ? 6 : 4.5, fill: isTarget ? T.targetGold : col, style: "cursor:pointer" });
      dot.addEventListener("mousemove", evt => showTip(evt,
        `<b>${label}</b> (${d.gene_id})<br>Δ log1p CP10K: <b>${d.delta > 0 ? "+" : ""}${d.delta.toFixed(4)}</b><br>Perturbed mean: ${d.perturbed_mean.toFixed(4)}<br>Control mean: ${d.control_mean.toFixed(4)}`
      ));
      dot.addEventListener("mouseleave", hideTip);
      svg.append(
        dot,
        el("text", {
          x: isDown ? x - 8 : x + 8, y: y + 3.5,
          fill: col, "font-size": 10.5, "font-weight": 700, "text-anchor": isDown ? "end" : "start", "font-family": "Consolas,monospace"
        }, (d.delta > 0 ? "+" : "") + d.delta.toFixed(2))
      );
    });
    container.append(svg);
  }

  /* 6. Jost Knockdown Bar Chart */
  function renderJostKnockdownChart(container, rows) {
    container.replaceChildren();
    if (!rows || !rows.length) return;
    const T = themeColors();
    const W = 480, H = 175;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, style: "width:100%;height:auto;display:block" });
    rows.forEach((r, i) => {
      const y = 24 + i * 48;
      const barMax = 270;
      const w = (r.cp10k_drop_pct / 100) * barMax;
      svg.append(
        el("text", { x: 76, y: y + 18, fill: T.ink, "font-size": 13, "font-weight": 800, "text-anchor": "end", "font-family": "Consolas,monospace" }, r.gene),
        el("rect", { x: 88, y, width: barMax, height: 26, rx: 7, fill: T.trackBg }),
        el("rect", { x: 88, y, width: w, height: 26, rx: 7, fill: "url(#grad-kd)" }),
        el("text", { x: 96 + w, y: y + 17, fill: T.kdText, "font-size": 12.5, "font-weight": 800, "font-family": "Consolas,monospace" }, `-${r.cp10k_drop_pct}%`),
        el("text", { x: 88, y: y + 39, fill: T.sub, "font-size": 10, "font-family": "Consolas,monospace" }, `${r.n_perturbed} perturbed vs ${r.n_control} shared NTC`)
      );
    });
    const defs = el("defs");
    const grad = el("linearGradient", { id: "grad-kd", x1: "0%", y1: "0%", x2: "100%", y2: "0%" });
    grad.append(
      el("stop", { offset: "0%", "stop-color": "#0d9488" }),
      el("stop", { offset: "100%", "stop-color": "#2dd4bf" })
    );
    defs.append(grad);
    svg.prepend(defs);
    container.append(svg);
  }

  return {
    renderPipelineDAG,
    renderControlSensitivityChart,
    renderGateAblationBoard,
    renderBlindRetestCharts,
    renderLiveResponseChart,
    renderJostKnockdownChart,
  };
})();
