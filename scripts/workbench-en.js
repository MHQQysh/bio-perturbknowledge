/* Real-Time English Localization Layer for ECE449 Bio-PerturbKnowledge Workbench */
(() => {
  const CJK_RE = /[\u4e00-\u9fff]/;

  // Ordered regex rules (most specific first!)
  const REGEX_RULES = [
    [/本轮目录未生成该文件（网络超时或复用缓存），已自动回退展示已归档同源原件：/g, "File not generated in this run (timeout or cached); showing verified archive: "],
    [/✓ 本机 \.env\.local 已就绪 \(([^)]+)\)/g, "✓ Local .env.local ready ($1)"],
    [/未配置 \.env\.local（可复制 bohr\.env\.example）/g, ".env.local not configured (copy bohr.env.example)"],
    [/(\d+)\s*\/\s*(\d+)\s*步已返回/g, "$1 / $2 steps completed"],
    [/命中\s*(\d+)\s*篇候选\s*\(([^)]+)\)/g, "Matched $1 candidates ($2)"],
    [/命中\s*(\d+)\s*篇候选/g, "$1 candidates"],
    [/命中\s*(\d+)\s*篇/g, "$1 hits"],
    [/命中\s*(\d+)\s*·/g, "$1 hits ·"],
    [/取回\s*(\d+)\s*篇/g, "Fetched $1"],
    [/耗时\s*([0-9.]+)s/g, "Time $1s"],
    [/(\d+)\s*候选\s*·/g, "$1 candidates ·"],
    [/(\d+)\s*通过\s*·/g, "$1 admitted ·"],
    [/共\s*(\d+)\s*条结构化记录\s*·\s*Schema 分条视图/g, "$1 Structured Records · Schema Field View"],
    [/… 共\s*(\d+)\s*个唯一条码/g, "… $1 unique barcodes total"],
    [/源矩阵\s*([\d,\s×]+)/g, "Source matrix $1"],
    [/导出维度\s*([\d,\s×]+)/g, "Export shape $1"],
    [/矩阵\s*([\d,\s×]+)/g, "Matrix $1"],
    [/初检\s*(\d+)\s*篇/g, "Screened $1"],
    [/✕\s*筛除\s*(\d+)\s*篇/g, "✕ Excluded $1"],
    [/✓\s*入选\s*(\d+)\s*篇/g, "✓ Included $1"],
    [/本轮聚焦：(\d+)\s*篇入选展示（([^）]+)），(\d+)\s*篇分流。/g, "Focus: $1 selected ($2), $3 deferred."],
    [/本轮聚焦：(\d+)\s*篇入选展示/g, "Focus: $1 selected"],
    [/(\d+)\s*篇分流/g, "$1 deferred"],
    [/✕\s*筛除\s*([\d,]+)\s*个/g, "✕ Removed $1"],
    [/✓\s*保留\s*([\d,]+)\s*个唯一单标细胞/g, "✓ Kept $1 unique single-guide cells"],
    [/原始\s*([\d,]+)\s*细胞/g, "Raw $1 cells"],
    [/扰动\s*([\d,]+)\s*vs\s*对照\s*([\d,]+)/g, "Perturbed $1 vs Control $2"],
    [/扰动\s*([\d,]+)\s*个\s*·\s*对照\s*([\d,]+)\s*个/g, "Perturbed $1 · Control $2"],
    [/([\d,]+)\s*扰动\s*vs\s*([\d,]+)\s*对照/g, "$1 perturbed vs $2 control"],
    [/([\d,]+)\s*个细胞（与\s*([\d,]+)\s*个对照细胞严格互斥）/g, "$1 cells (strictly disjoint from $2 control cells)"],
    [/共享对照组规则 \(control_rule · 共\s*([\d,]+)\s*个 NTC 对照细胞\)/g, "Shared Control Rule (control_rule · $1 NTC control cells)"],
    [/目标基因\s*([A-Za-z0-9_-]+)\s*自身\s*Δ\s*=\s*([+\-0-9.]+)/g, "Target gene $1 self Δ = $2"],
    [/目标基因\s*([A-Za-z0-9_-]+)/g, "Target gene $1"],
    [/(\d+)\s*份响应 CSV 指纹一致/g, "$1 response CSV SHA-256 matched"],
    [/w\/o Skill 2 正确率：(\d+)\s*\/\s*(\d+)（([0-9.]+)%）/g, "w/o Skill 2 Accuracy: $1 / $2 ($3%)"],
    [/w\/ Skill 2 正确率：(\d+)\s*\/\s*(\d+)（([0-9.]+)%）/g, "w/ Skill 2 Accuracy: $1 / $2 ($3%)"],
    [/同屏消融总览（共\s*(\d+)\s*个测试案例）/g, "Side-by-Side Ablation Overview ($1 test cases)"],
    [/事实\s*(\d+\/\d+)\s*·\s*准入\s*(\d+\/\d+)/g, "Facts $1 · Gate $2"],
    [/事实字段:\s*(\d+\/\d+)/g, "Fact fields: $1"],
    [/分析准入:\s*(\d+\/\d+)/g, "Gate admission: $1"],
    [/同一研究 \(([^)]+)\) 下多条扰动记录共同继承的实验设计与数据口径/g, "Experimental design & data conventions inherited across records in study ($1)"],
    [/仅属于当前记录 \(([^)]+)\) 的靶基因、细胞群、自算响应与边界限制/g, "Target gene, cell groups, recomputed response & scope specific to record ($1)"],
    [/PMC 原文 XML 已获取（(\d+)\s*篇）；(\d+)\/(\d+)\s*份补充表遇 HTML 验证页已拦截并记入 limitations。/g, "PMC full-text XML fetched ($1); $2/$3 supplement links hit HTML anti-bot pages and were logged under limitations."],
    [/Lalli 2020 \(GSM4219576\) 的\s*(\d+)\s*个比较条件全部通过核验。Input \/ Target 数组维度均为\s*([^，。]+)，SHA256 与逐基因复算全部匹配。/g, "All $1 comparison conditions in Lalli 2020 (GSM4219576) passed verification. Input / Target array shape: $2; SHA-256 and per-gene recomputation matched."],
    [/入选篇\s*#(\d+)/g, "Selected #$1"],
    [/候选\s*#(\d+)/g, "Candidate #$1"],
    [/来源\s*(\d+)/g, "Source $1"],
    [/层级\s*1[：·]\s*研究共享方法学/g, "Tier 1 · Study-Level Shared Methodology"],
    [/层级\s*1[：·]\s*研究共享列/g, "Tier 1 · Study-Level Shared Columns"],
    [/层级\s*2[：·]\s*单扰动特有条件/g, "Tier 2 · Perturbation-Level Specifics"],
    [/层级\s*2[：·]\s*单扰动条件特有信息/g, "Tier 2 · Perturbation-Level Specifics"],
    [/层级\s*2[：·]\s*单扰动特有列/g, "Tier 2 · Perturbation-Level Specific Columns"],
    [/全程可定位证据[：:]\s*(\d+)\s*条/g, "Traceable Evidence: $1"],
    [/(\d+)\s*条证据/g, "$1 evidence items"],
    [/(\d+)\s*项可定位证据/g, "$1 traceable evidence items"],
    [/(\d+)\s*条 NTC/g, "$1 NTC guides"],
    [/(\d+)\s*项/g, "$1 items"],
    [/(\d+)\s*个细胞/g, "$1 cells"],
    [/(\d+)\s*篇/g, "$1 papers"],
    [/(\d+)\s*份/g, "$1 files"],
    [/共\s*(\d+)\s*个/g, "$1 total"],
  ];

  // Exact/substring phrase dictionary (longest keys applied first)
  const PHRASE_MAP = {
    // Theme & Status
    "🌙 深色科研": "🌙 Dark Mode",
    "☀ 浅色纸面": "☀ Light Mode",
    "在线 · 127.0.0.1": "Online · 127.0.0.1",
    "离线静态模式": "Offline Archive Mode",
    "本机就绪": "Local Ready",
    "等待启动": "Idle",
    "运行中": "Running",
    "已完成": "Completed",
    "运行失败": "Failed",
    "启动中": "Starting",
    "启动失败": "Start Failed",
    "接收轨迹": "Streaming",
    "离线归档视图": "Offline View",
    "课堂固定流程": "Fixed Local Pipeline",
    "↻ 重新运行 Lalli 端到端实跑": "↻ Re-run End-to-End Pipeline",
    "↻ 重新启动端到端实跑": "↻ Re-run End-to-End Pipeline",
    "↻ 重新运行端到端实跑": "↻ Re-run End-to-End Pipeline",
    "▶ 启动 Lalli 端到端实跑": "▶ Launch End-to-End Run",
    "▶ 启动端到端实跑": "▶ Launch End-to-End Run",
    "连接运行台…": "Connecting…",
    "未运行": "Idle",
    "等待模式": "Awaiting Mode",

    // Pipeline DAG (workbench-charts.js)
    "SKILL 1 · retrieve-link v1.1 (检索初筛 · 全文/补材 · 矩阵联接与 Schema 分层)": "SKILL 1 · retrieve-link v1.1 (Discovery · Full-Text/Supplements · Matrix Linking & Schema)",
    "SKILL 2 · validate-compare-export v1.1 (7 道硬核验 · CP10K 重算 · 零泄漏导出)": "SKILL 2 · validate-compare-export v1.1 (7-Check Gate · CP10K Recompute · Leakage-Free Export)",
    "双 Skill 实时执行流程图": "Live Dual-Skill Pipeline DAG",
    "PubMed 检索": "PubMed Search",
    "论文初筛 (33→11)": "Screen (33→11)",
    "paper-discovery 候选单": "paper-discovery.json",
    "GEO & 正文": "GEO & Full-Text",
    "全文XML+补材防反爬": "PMC XML + Anti-Bot",
    "article.xml / 证据句": "article.xml / Evidence",
    "DeepSeek 初审": "LLM Gate",
    "可选资格门控": "Optional Gate",
    "准入理由与缺口检查": "Eligibility & Gap Check",
    "Skill 1 联接": "Skill 1 Link",
    "矩阵对齐+Schema分层": "Align + Schema",
    "lalli-handoff 交接包": "lalli-handoff.json",
    "Skill 2 核验": "Skill 2 Verify",
    "7道断言+尺度闸门": "7 Checks + Scale Gate",
    "lalli-receipt 核验回执": "lalli-receipt.json",
    "响应重算": "Recompute Δ",
    "CP10K+log1p 均值差": "CP10K + log1p Δ",
    "*_response 逐基因表": "*_response.csv",
    "校验与导出": "Validate & Export",
    "SHA256+4键防泄漏": "SHA256 + 4-Key Guard",
    "model-arrays.npz 数组": "model-arrays.npz",
    "缺证退回补证 ↩": "Return for Evidence ↩",
    "缺证退回补证回路 ↩": "Return-to-Retrieve Loop ↩",
    "支持缺证退回补证回路 ↩": "Return-to-Retrieve Loop ↩",

    // Experiments Charts (workbench-charts.js)
    "✓ 正确准入": "✓ Correct Admit",
    "🛡 正确拦截": "🛡 Correct Block",
    "✕ 错误放行": "✕ False Admit",
    "✓ 精确引用": "✓ Exact Citation",
    "✗ 冗余/错引 ": "✗ Redundant/Wrong ",
    "数据合规，无错误": "Valid data, no errors",
    "表达尺度不明：文件名含 normalized 但数值为整数，缺乏尺度证明（scale_provenance）": "Unclear scale: filename says normalized but matrix values are integers; missing scale_provenance",
    "缺失溯源证据：原始论文 / GEO 出处链接被删除，无法反查（located_evidence）": "Missing provenance: original paper / GEO source links removed (located_evidence)",
    "细胞数被篡改：记录声明的对照细胞数与表达矩阵实际人数不一致（group_sizes_match）": "Control count altered: declared control count mismatches expression matrix (group_sizes_match)",
    "核验回执冒用：回执身份与当前记录 ID 不匹配，疑似移花接木（fresh_reader_success）": "Swapped receipt: receipt identity mismatches record ID (fresh_reader_success)",
    "触发校验失败：": "Failed check: ",
    "上表仅聚焦存在差异的 4 项严格证据定位（其余 26 项三组均满分）；Dual-Skill v1.1 (K86) 将这 4 项全部修正至 30/30。": "Table focuses on the 4 differing strict citation items (all other 26/30 scored 100% across all arms); Dual-Skill v1.1 (K86) fixes all 4 to reach 30/30.",
    "完成一次实时运行后，此处将自动渲染 33,756 基因中真实计算出的 Top 上调/下调差异基因图谱。": "After completing a live run, this chart renders the top up/down-regulated genes recomputed across all 33,756 genes.",
    "暂无对照敏感性数据。": "No control sensitivity data available.",
    "严格证据定位:": "Strict citation:",
    "案例 / 字段": "Case / Field",
    "测试案例": "Test Case",
    "错误 / 拦截原因": "Error / Block Reason",

    // Canvas Nodes
    "01 · PubMed 主题检索 (Skill 1 · 发现)": "01 · PubMed Topic Discovery (Skill 1)",
    "01 · PubMed 主题检索": "01 · PubMed Topic Discovery",
    "神经分化单细胞 CRISPRi 主题检索": "Neuronal Differentiation Single-Cell CRISPRi",
    "自动筛选：2 篇入选（1 篇端到端实跑 + 1 篇同主题归档核验），2 篇分流。": "Auto-screened: 2 selected (1 live run + 1 archived verified), 2 routed.",
    "本轮端到端实跑": "Primary Live Run",
    "本轮实跑深挖": "Primary Live Run",
    "本轮实跑目标": "Live Run Target",
    "同主题归档核验": "Secondary Verified",
    "归档核验": "Verified",
    "已入图谱 · 跳过重算": "In Atlas · Skipped",
    "已入图谱": "In Atlas",
    "分流待扩": "Deferred",
    "分流候选 · 待扩展": "Deferred Candidate",
    "研究对象：": "Model System: ",
    "分化中人源神经元（LUHMES），单细胞 CRISPRi 敲低 13 个 ASD 风险基因。": "Differentiating human neurons (LUHMES), single-cell CRISPRi knockdown of 13 ASD risk genes.",
    "核心发现：": "Key Finding: ",
    "揭示延缓/加速神经分化两大收敛模块；ADNP、ARID1B 等 5 基因汇聚调控细胞周期与祖细胞增殖。": "Revealed two convergent modules delaying/accelerating differentiation; 5 genes (ADNP, ARID1B, etc.) converge on cell-cycle & progenitor proliferation.",
    "在人源 iPSC 衍生神经元中建立多模态单细胞 CRISPRi 筛选平台（Neuron, 2019），系统解析神经元存活与转录组扰动响应，已收录核验记录 Tian2019_MAT2A。": "Multimodal single-cell CRISPRi screening platform in human iPSC-derived neurons (Neuron, 2019); verified record Tian2019_MAT2A.",
    "全基因组人源神经元 CRISPRi/a 筛选揭示溶酶体功能障碍与铁死亡机制（Nat Neurosci, 2021），已收录至 16 条总图谱（Tian2021_CREBBP）。": "Genome-wide CRISPRi/a screens in human neurons linking lysosomal failure to ferroptosis (Nat Neurosci, 2021); archived as Tian2021_CREBBP.",
    "2024 年神经发育高通量 CRISPRi 平台新研究；本机尚未归档其单细胞原始矩阵，本轮自动分流留待后续批次扩展。": "2024 neural development CRISPRi platform; raw matrix not cached locally, deferred to future batch.",
    "Genome Res 2020 · 点击看完整摘要": "Genome Res 2020 · Click for Abstract",
    "PubMed 原文 ↗": "PubMed ↗",
    "Neuron 2019 · iPSC 神经元": "Neuron 2019 · iPSC Neurons",
    "🔎 抽查 Tian2019_MAT2A ›": "🔎 Audit Tian2019_MAT2A ›",
    "2024 新文献": "2024 Study",
    "看摘要 ›": "Abstract ›",
    "查回执 ›": "Receipt ›",
    "点击实跑 ›": "Run ›",
    "查详情 ›": "Details ›",
    "查联接 ›": "Linking ›",
    "查校验 ›": "Validation ›",
    "点击基因芯片抽查双层溯源": "Click gene chip for full audit",
    "点击基因芯片抽查三问": "Click gene chip to spot-check",

    // Node 03 / 04 / 05 / 06
    "03 · 正文抓取 · 证据提取 & 初审 (Skill 1 · 解析)": "03 · Full-Text Intake & LLM Gate (Skill 1)",
    "03 · 正文抓取、证据提取 & 初审 (Skill 1 · 解析)": "03 · Full-Text Intake & LLM Gate (Skill 1)",
    "03 · 正文抓取 & LLM 初审": "03 · Full-Text Intake & LLM Gate",
    "PMC 全文已落盘": "PMC XML Saved",
    "全文 XML · 补充材料防反爬 · 准入初审": "PMC XML · Anti-Bot Guard · Eligibility Gate",
    "全文 XML · 补充材料 · 准入初审": "PMC XML · Supplements · Eligibility Gate",
    "📄 article.xml / intake 摘要": "📄 article.xml / Intake",
    "📑 intake.json 抓取回执": "📑 intake.json Receipt",
    "初审通过": "Eligibility Passed",
    "标记证据不足": "Insufficient Evidence",
    "本机固定流程跳过 LLM 门控": "LLM gate skipped (local mode)",
    "可选 Bohr / DeepSeek 初审": "Optional Bohr / DeepSeek Gate",
    "04 · 公共数据关联 & 6跳全链路 (Skill 1 · 联接)": "04 · Public GEO Linking & 6-Hop Chain (Skill 1)",
    "04 · 公共表达矩阵关联 (Skill 1)": "04 · Public Expression Matrix Linking (Skill 1)",
    "已对齐细胞": "Cells Linked",
    "匹配中…": "Matching…",
    "已打通 6 跳全链路并打包交接。": "6-hop provenance chain linked and packaged.",
    "Skill 1 实验/细胞筛除：": "Skill 1 Cell Filtering: ",
    "（无 sgRNA 标签 / 多向导 doublet 冲突）": " (unlabeled / multi-guide doublets)",
    "（点击下方文件可直接预览）": " (click files below to preview)",
    "sgRNA/基因": "sgRNA / Gene",
    "Skill 1 全链路打通 · 3 候选条件": "Skill 1 Linked · Ready for Skill 2",
    "handoff 交接包 ↓": "Handoff Pack ↓",
    "↺ 不通过 · 退回 Skill 1 补证": "↺ Failed · Return to Skill 1",
    "05 · 七道硬核验 & 响应重算 (Skill 2 · 核验闸门)": "05 · 7-Check Gate & Recomputation (Skill 2)",
    "05 · Skill 2 核验 & 扰动条件": "05 · Skill 2 Verification & Conditions",
    "准入重算通过": "Admitted & Computed",
    "映射/批次/索引 7 道核验 · 同批次 NTC 响应": "7 Hard Assertions · Same-Batch NTC Response",
    "⚡ Skill 2 独立核验闸门：": "⚡ Skill 2 Independent Gate: ",
    "非空 ✓ · 去重 ✓ · 零交集 ✓ · 尺度证明 ✓；任一项缺证立即拦截为": "Non-empty ✓ · Dedup ✓ · Disjoint ✓ · Scale proof ✓; missing evidence blocks as",
    "并沿上方红线退回 Skill 1 补证。": "and routes back to Skill 1 via the red return loop.",
    "06 · 模型就绪导出 & 零泄漏防火墙 (Skill 2 · 导出)": "06 · Model-Ready Export & Leakage Guard (Skill 2)",
    "06 · 模型就绪导出": "06 · Model-Ready Export",
    "SHA256 匹配": "SHA-256 Verified",
    "Input / Target 数值数组 · 防泄漏校验": "Input / Target Arrays · Anti-Leakage Verified",
    "101,268 次逐基因复算零误差；4 键白名单 + split_group 锁死零泄漏。": "Per-gene recomputation zero-error; 4-key whitelist + split_group lock zero leakage.",
    "📋 records.json 结构化记录 ↗": "📋 records.json (Records) ↗",
    "📦 lalli-model-arrays.npz 模型数组 ↗": "📦 lalli-model-arrays.npz (Arrays) ↗",
    "✅ lalli-validation.json 导出校验 ↗": "✅ lalli-validation.json (Check) ↗",
    "📗 最终汇总表.xlsx ↗": "📗 Final_Dataset.xlsx ↗",
    "📜 events.jsonl 执行日志 ↗": "📜 events.jsonl (Trace Log) ↗",
    "论文": "Paper",
    "实验": "Sample",
    "扰动细胞": "Perturbed",
    "对照细胞": "Control",
    "表达矩阵": "Matrix",

    // Spot-Check Audit Modal (openSpotCheckModal)
    "左边：原始来源文件证明（精确页码 / 元数据冲突 / 原始文件前几行）": "Left: Raw Source Provenance (Exact Pages / Metadata Conflicts / Raw File Snippets)",
    "左边: 原始来源文件证明（精确页码 / 元数据冲突 / 原始文件前几行）": "Left: Raw Source Provenance (Exact Pages / Metadata Conflicts / Raw File Snippets)",
    "论文正文 PDF（Lalli2020_en.pdf）": "Main Paper PDF (Lalli2020_en.pdf)",
    "论文补充材料（Supplemental_Material.pdf）": "Supplemental Material (Supplemental_Material.pdf)",
    "GEO 样本元数据页（GSM4219576）": "GEO Sample Metadata Page (GSM4219576)",
    "GEO 原始压缩包 4 件套（附 SHA-256 指纹）": "GEO Raw 4-File Archive (with SHA-256 Hashes)",
    "dCas9-KRAB 抑制、LUHMES 细胞系、": "dCas9-KRAB repression, LUHMES cell line, ",
    "靶基因 ": "target gene ",
    "混池单细胞统计": "pooled single-cell statistics",
    "数据集 ": "Dataset ",
    "↗ 打开原论文 DOI (gr.262295.120)": "↗ Open Original Paper DOI (gr.262295.120)",
    "最终细胞-标签丰度分布，交叉核对作者归并口径（作者结论与自算统计严格分开存）": "Final cell-label abundance distribution, cross-checking author mapping (author findings strictly separated from recomputed stats)",
    "↗ 打开补充材料 PDF (Fig. S9)": "↗ Open Supplemental Material PDF (Fig. S9)",
    "（与正文 p.4 \"7 d\" 冲突，双口径原样留痕）": " (conflicts with main text p.4 \"7 d\"; both preserved verbatim)",
    "（非负整数）": " (non-negative integers)",
    "↗ 打开 GEO 样本页 GSM4219576": "↗ Open GEO Sample Page GSM4219576",
    "汇聚处理": "Aggregation & QC",
    "1. 多源抽取与冲突留痕": "1. Multi-source extraction & conflict log",
    "2. 条码去重与零交集对齐": "2. Barcode dedup & disjoint alignment",
    "3. CP10K+log1p 汇总打包": "3. CP10K+log1p recomputation & export",
    "右边：最终汇总表": "Right: Final Summary Record",
    "时间口径（冲突留痕）": "Timing (Conflict Preserved)",
    "矩阵格式与尺度": "Matrix Format & Scale",
    "自算统计 vs 作者结论": "Recomputed Stats vs Author Findings",
    "下游防泄漏分组 (Sheet 4)": "Downstream Split Group (Sheet 4)",
    "独立自算 33,756 基因 Δ(log1p CP10K)，与作者原文结论分列隔离": "Independently recomputed 33,756-gene Δ(log1p CP10K), strictly isolated from author conclusions",
    "（零交集）": " (disjoint)",
    "研究标识 (study_id)": "Study ID (study_id)",
    "物种与细胞背景 (organism / cell_line)": "Organism & Cell Context",
    "扰动模态 (modality)": "Perturbation Modality",
    "上机样本 / 批次 (sample / gemgroup)": "Sequencing Sample / Batch",
    "培养与处理时间口径 (time · 冲突显式留痕)": "Treatment Timing (Conflict Logged)",
    "共享表达矩阵格式与方向": "Shared Matrix Format & Orientation",
    "表达数值尺度 (scale · 闸门必查)": "Expression Scale (Gate Required)",
    "下游防数据泄漏分组 (split_group)": "Anti-Leakage Split Group (split_group)",
    "（共享同一对照池的记录严禁跨训练/测试集切分）": " (records sharing a control pool must never be split across train/test)",
    "唯一记录 ID (record_id)": "Record ID (record_id)",
    "目标基因 (target_gene)": "Target Gene (target_gene)",
    "身份解析粒度 (identity_resolution)": "Identity Resolution",
    "本扰动特有细胞数 (n_perturbed)": "Perturbed Cell Count (n_perturbed)",
    "细胞–向导映射来源 (assignment_source)": "Cell–Guide Mapping Source",
    "本项目独立自算响应 (observed_response · 与作者结论严格隔离)": "Recomputed Response (Isolated from Author Text)",
    "代码级 7 道核验断言 (read_record.py)": "7 Code-Level Hard Assertions (read_record.py)",
    "非空 ✓ · 组内去重 ✓ · 组间零交集 ✓ · 人数匹配 ✓ · 矩阵索引 100% 命中 ✓ · target/is_control 反向核对 ✓ · 总计数 > 0 ✓": "Non-empty ✓ · Dedup ✓ · Disjoint ✓ · Count match ✓ · 100% index hit ✓ · Label cross-check ✓ · Depth > 0 ✓",
    "已读取矩阵，但因 scale_provenance 缺证被 Skill 2 闸门拦截，禁止进入计算与导出": "Matrix read succeeded, but blocked by Skill 2 gate due to missing scale_provenance; computation & export forbidden",
    "适用边界与局限声明 (limitations)": "Scope & Limitations",
    "同批次描述性比较；已隔离作者原文结论与本项目独立计算统计量。": "Same-batch descriptive comparison; author conclusions strictly separated from independently computed statistics.",
    "全程字段级可定位溯源表 (Field-Level Provenance)": "Field-Level Provenance Table",
    "实验背景与细胞系": "Experimental Context & Cell Line",
    "处理时间与冲突留痕": "Timing & Conflict Log",
    "处理时间与实验流程": "Timing & Protocol",
    "目标基因与细胞映射": "Target Gene & Cell Mapping",
    "原始矩阵与表达尺度": "Raw Matrix & Scale",
    "作者结论 vs 自算统计": "Author Findings vs Recomputed Stats",
    "下游建模与防泄漏接口": "Model Interface & Leakage Guard",
    "研究共享": "Study Shared",
    "单扰动特有": "Perturbation Specific",
    "GEO 标 day 8 vs 正文写 7 days（双口径并列留痕，拒绝擅自覆盖）": "GEO states day 8 vs main text 7 days (both preserved verbatim)",
    "作者结论独立存证（不混写）；本项目独立自算 33,756 基因 Δ(log1p CP10K) 写入 ": "Author conclusions stored separately; independently computed 33,756-gene Δ(log1p CP10K) saved in ",
    "4 键白名单 Input + 263 对照基线 X + Δ向量 Target + ": "4-key whitelist Input + 263-cell baseline X + Δ Target + ",
    "批次 ": "Batch ",
    "第 2–3 页": "pp. 2–3",
    "第 5 页": "p. 5",
    "正文第 4 页": "Main text p. 4",
    "（作者细胞标签丰度）": " (Author cell-label abundance)",
    "（非负整数校验通过）": " (non-negative integer check passed)",
    "（严格零交集）": " (strictly disjoint)",
    "论文 Methods / Results 原文": "Paper Methods / Results",
    "GEO 补充文件": "GEO Supplement",
    "作者细胞标签表": "Author cell metadata",
    "已拦截（linked_only），禁止导出模型数组": "Blocked (linked_only); model array export forbidden",

    // Live Trace & Tool Calls
    "检索论文 · discover_papers.py": "Discover Papers · discover_papers.py",
    "ESearch · 查找 PMID": "ESearch · Find PMIDs",
    "EFetch · 获取论文元数据": "EFetch · Fetch Metadata",
    "定位 GEO 样本与源文件": "Locate GEO Sample & Source Files",
    "读取论文正文与补充材料 · paper_intake.py": "Fetch Full-Text & Supplements · paper_intake.py",
    "论文与公开样本初审": "Paper & GEO Eligibility Review",
    "准备 GEO 数据 · 首次下载并核验": "Prepare GEO Inputs · Verify Checksums",
    "关联细胞并生成候选 · classroom_lalli.py prepare": "Link Cells & Build Handoff · classroom_lalli.py",
    "读取并核验扰动和对照 · read_record()": "Verify Groups & Scale · read_record()",
    "计算表达响应 · classroom_lalli.py compute": "Compute Expression Response · classroom_lalli.py",
    "保存本轮产物 · 本地": "Save Run Artifacts · Local",
    "校验并导出 · validate_lalli_outputs.py": "Validate & Export NPZ · classroom_validate.py",
    "执行中…": "Running…",
    "失败": "Failed",
    "GEO 已定位 · ": "GEO located · ",
    "缓存回退 · ": "Cached · ",
    "初审通过 · ": "Eligible · ",
    "证据不足 · ": "Insufficient · ",
    " · 已完成": " · Done",
    " · 失败": " · Failed",
    " · 执行中": " · Running",
    "调用输入": "Call Input",
    "工具回执": "Tool Output Receipt",

    // Result Artifact Groups
    "01 · 要交的数据产物": "01 · Core Data Deliverables",
    "02 · 核验与验收依据": "02 · Verification & Audit Receipts",
    "03 · 双 Skill 过程留档": "03 · Dual-Skill Execution Logs",
    "结构化记录 · 核验通过的标准化扰动记录 (records.json)": "Structured Records · Verified Perturbation JSON (records.json)",
    "模型数组 · 模型可读 Input/Target 数值数组 (3×33,756) (lalli-model-arrays.npz)": "Model Arrays · Input/Target NPZ (lalli-model-arrays.npz)",
    "核验回执 · Skill 2 七道硬校验准入回执 (lalli-receipt.json)": "Verification Receipt · Skill 2 7-Check Gate (lalli-receipt.json)",
    "导出校验 · SHA256 与 101,268 逐基因防泄漏校验报告 (lalli-validation.json)": "Export Validation · SHA-256 & Anti-Leakage Check (lalli-validation.json)",
    "候选交接 · Skill 1 候选交接包（研究共享+单扰动层） (lalli-handoff.json)": "Skill 1→2 Handoff Bundle (lalli-handoff.json)",
    "事件日志 · 全流程可复现执行日志 (events.jsonl)": "Event Log · Full Reproducible Trace (events.jsonl)",
    "结构化记录": "Structured Records",
    "模型数组": "Model Arrays (NPZ)",
    "核验回执": "Verification Receipt",
    "导出校验": "Export Validation",
    "候选交接": "Skill 1→2 Handoff",
    "事件日志": "Execution Event Log",
    "完整论文证据、样本、两组细胞条码与表达矩阵定义。": "Full paper provenance, sample context, cell barcodes & matrix definition.",
    "Input / Target NPZ 二进制数组（3 × 33,756）。": "Model-ready Input / Target NPZ arrays.",
    "逐条确认扰动/对照细胞数、互斥性与矩阵维度。": "Per-record counts, mutual exclusivity & matrix shape verification.",
    "核对 SHA256 文件指纹、基因轴对齐与逐基因复算。": "SHA-256 hashes, gene axis alignment & per-gene recomputation.",
    "Skill 1 移交给 Skill 2 的完整候选证据包。": "Complete candidate handoff bundle from Skill 1 to Skill 2.",
    "逐毫秒记录本轮所有调用、回执与退出状态。": "Millisecond-level log of all tool calls, receipts & exit codes.",
    "核验卡": "Audit Card",

    // Atlas & Modals
    "全部细胞系": "All Cell Lines",
    "实时准入": "Live Admitted",
    "退回待补证": "Gated / Returned",
    "证据定位": "Evidence",
    "抽查三问 ›": "Spot-Check ›",
    "实时实跑 · 准入描述性比较 (Admitted)": "Live Run · Admitted for Descriptive Analysis",
    "核验退回 · 仅用于展示（缺尺度证据 · Gated）": "Gated · Display Only (Missing Scale Provenance)",
    "归档验证 · 已通过真实矩阵读取 (Verified)": "Archived · Verified Real Matrix Read",
    "状态：闸门拦截 (linked_only)": "Status: Gated (linked_only)",
    "状态：核验通过 (防泄漏锁定)": "Status: Verified (Leakage-Locked)",
    "📦 下游模型 Input / Target 转换预览（10 篇 PASS 统一标准接口）": "📦 Downstream Model Input / Target Preview (Standard Interface)",
    "可直接通过 read_record.py + 统一归一化流程导出为 .npz 数值数组": "Directly exportable to .npz via read_record.py + unified normalization",
    "⛔ 模型 Input / Target 导出已拦截 (Skill 2 闸门)": "⛔ Model Input / Target Export Blocked (Skill 2 Gate)",
    "缺表达尺度证明 (scale_provenance)，严禁生成训练数组": "Missing scale_provenance; training array export strictly forbidden",
    "该记录矩阵文件名与数值类型存在尺度冲突，Skill 2 已将其降级为": "Matrix filename and numeric values conflict in scale; Skill 2 downgraded this record to",
    "，仅保留文献溯源展示，禁止导出下游模型": ", keeping literature provenance display-only and blocking export of",
    "查看核验回执 JSON ›": "Inspect Receipt JSON ›",
    "查看退回回执 ›": "Inspect Return Receipt ›",
    "下载原文件": "Download Raw File",
    "展开原始 JSON 原文（含全部细胞条码列表）": "Expand Raw JSON (includes all cell barcodes)",
    "展开原始 JSON 回执": "Expand Raw JSON Receipt",
    "① 实验背景 (context)": "① Experimental Context (context)",
    "② 扰动设计 (perturbation)": "② Perturbation Design (perturbation)",
    "③ 分组与对照规则 (contrast)": "③ Groups & Control Rule (contrast)",
    "④ 关联表达矩阵 (matrix)": "④ Expression Matrix (matrix)",
    "⑤ 溯源与适用边界 (provenance)": "⑤ Provenance & Scope (provenance)",
    "记录 ID": "Record ID",
    "研究编号": "Study ID",
    "物种": "Organism",
    "细胞系": "Cell Line",
    "GEO 样本": "GEO Sample",
    "时间口径": "Timing",
    "目标基因": "Target Gene",
    "扰动技术": "Modality",
    "解析粒度": "Resolution",
    "标签来源": "Label Source",
    "对照规则": "Control Rule",
    "矩阵格式": "Format",
    "矩阵层": "Layer",
    "表达尺度": "Scale",
    "矩阵方向": "Orientation",
    "本地路径": "Local Path",
    "匹配规则": "Join Rule",
    "尺度证明": "Scale Proof",
    "局限说明": "Limitations",
    "原文/库链接": "Source Links",
    "没有匹配当前筛选条件的记录。": "No records match the current filter.",
    "正在读取文件…": "Loading file…",
    "这是二进制数据/Excel/演示文稿文件，可点击下方按钮下载到本地直接打开查看。": "Binary / Excel / Presentation file — click below to download and open locally.",
    "已在线实时解压预览原始数据文件前 60 行（零篡改原件）：": "Live decompressed preview of first 60 lines (unmodified raw source):",
    "正在连接并接收本轮真实轨迹流…": "Connecting to live execution event stream…",
    "◉ 抓取中…": "◉ Fetching…",
    "◉ 检索中…": "◉ Searching…",
    "◉ 正在解析…": "◉ Parsing…",
    "◉ 匹配中…": "◉ Matching…",
    "◉ 核验中…": "◉ Verifying…",
    "◉ 校验中…": "◉ Validating…",
    "◉ 启动中…": "◉ Initializing…",
    "◉ 自动接管运行中": "◉ Auto-Takeover Running",
    "✕ 初审未通过 · 已切下篇": "✕ Rejected · Switched Next",
    "全文+补材": "Full-Text + Suppl.",
    "正在实时调用 NCBI PubMed ESearch / EFetch 检索候选文献，结果返回后将展开筛除漏斗…": "Calling NCBI PubMed ESearch / EFetch live; screening funnel will expand once results arrive…",
    "正在抓取实时论文摘要…": "Fetching live paper abstract…",
    "正在实时抓取 PMC 开放全文 XML、切分章节并检测补充材料可访问性…": "Fetching open PMC full-text XML, splitting sections, and checking supplement availability…",
    "抓取 PMC 开放全文 XML、切分章节与候选证据句，拦截反爬 HTML 假补材并留痕。": "Fetches PMC full-text XML, parses sections & evidence quotes, and blocks anti-bot HTML pages.",
    "正在读取 GEO GSM4219576 原始矩阵、条码与作者 sgRNA 注释，执行单细胞过滤与条码对齐…": "Reading GEO GSM4219576 raw matrix, barcodes & author sgRNA annotations; filtering single-guide cells…",
    "正在执行单标过滤与矩阵对齐…": "Running single-guide filtering & matrix alignment…",
    "正在抓取 GEO 与打包候选…": "Fetching GEO metadata & building handoff…",
    "正在执行 Skill 2 独立核验，解析在线下载的 GEO 原始文件、核对 SHA-256 与分组互斥…": "Running Skill 2 independent verification: parsing GEO files, checking SHA-256 & group exclusivity…",
    "正在执行 read_record() 7 道硬核验断言与同批次 CP10K + log1p 逐基因响应重算…": "Running read_record() 7 hard assertions & same-batch CP10K + log1p per-gene recomputation…",
    "等待核验与重算返回…": "Awaiting verification & recomputation…",
    "正在汇总实时检索文献、GEO 编号并生成 SHA256 校验指纹…": "Aggregating discovered papers, GEO accessions & SHA-256 checksums…",
    "正在执行 SHA256 指纹核验、101,268 次逐基因复算与 4 键白名单防泄漏校验…": "Verifying SHA-256 hashes, per-gene deltas & 4-key anti-leakage whitelist…",
    "校验与导出执行中…": "Validating & exporting…",
    "已清空画板，正在从零启动端到端实跑…": "Canvas cleared; starting fresh end-to-end live run…",
    "节点将按 Skill 1（检索 → 全文解析 → 6跳数据关联）→ Skill 2（7道硬核验 ⇄ 退回补证 → 零泄漏导出）的真实执行顺序逐个出现。": "Nodes will unlock in real time following Skill 1 (Discover → Full-Text → 6-Hop Link) → Skill 2 (7-Check Gate ⇄ Return Loop → Leakage-Free Export).",
    "正在等待此步骤返回真实执行结果…": "Waiting for real execution output from this step…",
    "正在加载核验回执…": "Loading verification receipt…",
    "正在联网检索…": "Searching live literature…",
    "轨迹流暂时中断，浏览器正在自动重连…": "Event stream briefly interrupted; reconnecting automatically…",
    "✓ 已保存到浏览器本机（刷新不丢失）": "✓ Saved locally in browser (persists across reloads)",
    "✓ 已自动读取本机 .env.local，留空即可直接跑": "✓ Linked to local .env.local (leave blank to run)",
    "请输入 Key（填后自动保存本机）": "Enter Key (auto-saved locally)",
    "Skill 1 文献筛除漏斗：": "Skill 1 Screening Funnel: ",
    "（非单细胞 / 非 CRISPRi / 缺公开矩阵）": " (non-scRNA / non-CRISPRi / no public matrix)",
    "Lalli 2020 端到端实跑 + Tian 2019 归档": "Lalli 2020 live run + Tian 2019 archived",
    "端到端实跑": "live run",
    "归档": "archived",
    "分流": "deferred",
    "全部 (16)": "All (16)",
    "实时准入 (3)": "Live Admitted (3)",
    "归档核验 (12)": "Archived Verified (12)",
    "退回待补证 (1)": "Gated / Returned (1)",
    "已通过": "Passed",
    "已拦截": "Blocked",
    "共 ": "Total ",
    "见原始研究来源": "See original study source",
    "见原文 Methods / GEO": "See paper Methods / GEO",
    "待核验": "Pending verification",
  };

  const SORTED_PHRASES = Object.entries(PHRASE_MAP).sort((a, b) => b[0].length - a[0].length);

  function translateText(str) {
    if (!str || !CJK_RE.test(str)) return str;
    let out = str;
    for (const [re, rep] of REGEX_RULES) {
      if (CJK_RE.test(out)) out = out.replace(re, rep);
    }
    if (CJK_RE.test(out)) {
      for (const [zh, en] of SORTED_PHRASES) {
        if (out.includes(zh)) {
          out = out.split(zh).join(en);
          if (!CJK_RE.test(out)) break;
        }
      }
    }
    return out;
  }

  let scheduled = false;

  function translateSubtree(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const parent = n.parentElement;
      if (!parent) continue;
      if (parent.closest("pre, script, style, [data-no-translate]")) continue;
      const val = n.nodeValue;
      if (val && CJK_RE.test(val)) {
        const next = translateText(val);
        if (next !== val) n.nodeValue = next;
      }
    }
    if (root.querySelectorAll) {
      root.querySelectorAll("[title], [placeholder], [aria-label]").forEach(el => {
        if (el.closest("[data-no-translate]")) return;
        for (const attr of ["title", "placeholder", "aria-label"]) {
          const v = el.getAttribute(attr);
          if (v && CJK_RE.test(v)) {
            const next = translateText(v);
            if (next !== v) el.setAttribute(attr, next);
          }
        }
      });
    }
  }

  function runPass() {
    scheduled = false;
    observer.disconnect();
    try {
      translateSubtree(document.body);
    } finally {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(runPass);
  });

  function boot() {
    runPass();
    setTimeout(runPass, 400);
    setTimeout(runPass, 1200);
    setTimeout(runPass, 2500);
    document.addEventListener("click", evt => {
      if (evt.target.closest(".wb-nav-btn, [data-jump], .seg-btn, .atlas-card, .canvas-node, .wb-btn, .trace-row")) {
        requestAnimationFrame(runPass);
        setTimeout(runPass, 120);
        setTimeout(runPass, 450);
      }
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
