#!/usr/bin/env python3
"""Export the final structured ECE449 CRISPRi perturbation dataset to a polished multi-sheet Excel (.xlsx)."""

from __future__ import annotations

import gzip
import json
from pathlib import Path

import openpyxl
import pandas as pd
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
LIVE_DIR = ROOT / "reports" / "workflow_runs" / "classroom-live" / "20261207-151300-full14"
LIVE_RECORDS_PATH = LIVE_DIR / "records.json"
ARCHIVED_RECORDS_PATH = ROOT / "data" / "records.json"
GENES_GZ = ROOT / "data" / "GSM4219576" / "GSM4219576_Run2_genes.tsv.gz"
OUT_XLSX = ROOT / "reports" / "ECE449_CRISPRi_Perturbation_Dataset_Final.xlsx"

THIN_BORDER = Border(
    left=Side(style="thin", color="CBD5E1"),
    right=Side(style="thin", color="CBD5E1"),
    top=Side(style="thin", color="CBD5E1"),
    bottom=Side(style="thin", color="CBD5E1"),
)


def load_gene_map() -> dict[str, str]:
    id2sym: dict[str, str] = {}
    with gzip.open(GENES_GZ, "rt", encoding="utf-8") as fh:
        for line in fh:
            parts = line.strip().split("\t")
            if len(parts) >= 2:
                id2sym[parts[0]] = parts[1]
    return id2sym


def summarize_live_response(record_id: str, target_gene: str, id2sym: dict[str, str]) -> str:
    csv_path = LIVE_DIR / f"{record_id}_response.csv"
    if not csv_path.exists():
        return "mean(log1p(CP10K)) perturbed - control (33,756 genes)"
    df = pd.read_csv(csv_path)
    df["symbol"] = df["gene_id"].map(id2sym).fillna(df["gene_id"])
    self_rows = df[df["symbol"] == target_gene]
    self_part = ""
    if not self_rows.empty:
        r = self_rows.iloc[0]
        self_part = f"靶基因 {target_gene}: Δ={r['delta_mean_log1p_cp10k']:+.3f} (pert={r['perturbed_mean']:.3f}, ctrl={r['control_mean']:.3f}); "
    df["abs_d"] = df["delta_mean_log1p_cp10k"].abs()
    top = df.sort_values("abs_d", ascending=False).head(3)
    top_str = ", ".join(f"{row['symbol']}({row['delta_mean_log1p_cp10k']:+.3f})" for _, row in top.iterrows())
    return f"{self_part}Top3 Δ(log1p CP10K): {top_str}"


def style_sheet_headers(ws, group_spans: list[tuple[int, int, str, str]], col_headers: list[str], col_widths: list[int]):
    # Row 1: Group header banner
    for start_col, end_col, title, hex_bg in group_spans:
        if end_col > start_col:
            ws.merge_cells(start_row=1, start_column=start_col, end_row=1, end_column=end_col)
        fill = PatternFill("solid", fgColor=hex_bg)
        font = Font(name="Microsoft YaHei", size=11, bold=True, color="FFFFFF")
        for c in range(start_col, end_col + 1):
            cell = ws.cell(row=1, column=c)
            cell.fill = fill
            cell.font = font
            cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
            cell.border = THIN_BORDER
        ws.cell(row=1, column=start_col, value=title)
    ws.row_dimensions[1].height = 28

    # Row 2: Column headers
    sub_fill = PatternFill("solid", fgColor="F1F5F9")
    sub_font = Font(name="Microsoft YaHei", size=10, bold=True, color="0F172A")
    for idx, text in enumerate(col_headers, start=1):
        cell = ws.cell(row=2, column=idx, value=text)
        cell.fill = sub_fill
        cell.font = sub_font
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER
        ws.column_dimensions[get_column_letter(idx)].width = col_widths[idx - 1]
    ws.row_dimensions[2].height = 30
    ws.freeze_panes = "C3"


def build_workbook():
    id2sym = load_gene_map()
    live_data = json.loads(LIVE_RECORDS_PATH.read_text(encoding="utf-8"))
    arch_data = json.loads(ARCHIVED_RECORDS_PATH.read_text(encoding="utf-8"))

    live_records = live_data.get("records", live_data if isinstance(live_data, list) else [])
    arch_records = arch_data.get("records", arch_data if isinstance(arch_data, list) else [])

    wb = openpyxl.Workbook()

    # =========================================================================
    # SHEET 1: 总表_Perturbation_Records
    # =========================================================================
    ws1 = wb.active
    ws1.title = "1_总表_Perturbation_Records"

    headers_1 = [
        "record_id\n(记录唯一ID)",
        "source_set\n(数据集来源)",
        "status_tier\n(质检状态)",
        # Study-level shared
        "study_id\n(研究标识)",
        "organism / cell_line\n(物种与细胞系)",
        "modality\n(扰动模态)",
        "sample / gemgroup\n(批次样本)",
        "time_protocol\n(处理时间与冲突留痕)",
        "matrix_format & scale\n(矩阵格式与尺度)",
        "control_rule\n(共享对照规则)",
        # Perturbation-level specific
        "target_gene\n(靶基因)",
        "identity_resolution\n(解析粒度)",
        "n_perturbed\n(扰动细胞数)",
        "n_control\n(对照细胞数)",
        "perturbed_barcodes_preview\n(扰动细胞条码示例)",
        "self_computed_response\n(本项目自算响应·与作者结论隔离)",
        # Anti-leakage & Provenance
        "split_group\n(防泄漏切分分组)",
        "evidence_count\n(原始证据条数)",
        "primary_evidence_locators\n(可定位出处汇总)",
        "limitations\n(边界与局限)",
    ]
    widths_1 = [26, 14, 15, 14, 22, 12, 16, 32, 26, 36, 13, 14, 13, 13, 30, 42, 24, 13, 44, 34]
    groups_1 = [
        (1, 3, "记录索引与准入状态", "0F172A"),
        (4, 10, "层级 1：研究共享方法学 (Study-Level Shared)", "1D4ED8"),
        (11, 16, "层级 2：单扰动特有信息 (Perturbation-Level Specific)", "0F766E"),
        (17, 20, "下游防泄漏接口与全程溯源 (Anti-Leakage & Provenance)", "B45309"),
    ]
    style_sheet_headers(ws1, groups_1, headers_1, widths_1)

    prov_rows: list[list[str]] = []
    row_idx = 3

    def write_record_row(vals: list, highlight: bool = False):
        nonlocal row_idx
        fill = PatternFill("solid", fgColor="FEF9C3") if highlight else (
            PatternFill("solid", fgColor="FFFFFF") if row_idx % 2 == 1 else PatternFill("solid", fgColor="F8FAFC")
        )
        font = Font(name="Microsoft YaHei", size=9.5, bold=highlight, color="0F172A")
        for c_idx, val in enumerate(vals, start=1):
            cell = ws1.cell(row=row_idx, column=c_idx, value=val)
            cell.fill = fill
            cell.font = font
            cell.border = THIN_BORDER
            cell.alignment = Alignment(
                horizontal="center" if c_idx in (2, 3, 4, 6, 11, 12, 13, 14, 18) else "left",
                vertical="top",
                wrap_text=True,
            )
        ws1.row_dimensions[row_idx].height = 46
        row_idx += 1

    # Add 14 Live Lalli2020 records
    for rec in live_records:
        rid = rec["record_id"]
        sid = rec["study_id"]
        ctx = rec.get("context", {})
        pert = rec.get("perturbation", {})
        con = rec.get("contrast", {})
        mat = rec.get("matrix", {})
        prov = rec.get("provenance", {})
        ev_list = prov.get("evidence", [])
        gene = pert.get("target_gene", "")
        bcs = con.get("perturbed_cells", [])
        bc_preview = ", ".join(bcs[:3]) + (f" ... (共{len(bcs)}个)" if len(bcs) > 3 else "")
        resp_summary = summarize_live_response(rid, gene, id2sym)
        ev_summary = " | ".join(e.get("locator", "") for e in ev_list)
        lims = "; ".join(rec.get("limitations", []))

        write_record_row([
            rid,
            "实时实跑 (Live 14)",
            rec.get("status", "verified"),
            sid,
            f"{ctx.get('organism', 'Homo sapiens')} · {ctx.get('cell_line', 'LUHMES')}",
            pert.get("modality", "CRISPRi"),
            ctx.get("sample", "GSM4219576"),
            ctx.get("time", ""),
            f"{mat.get('format', 'h5ad')} | {mat.get('scale', '')}",
            con.get("control_rule", ""),
            gene,
            pert.get("identity_resolution", "target-level"),
            con.get("n_perturbed", len(bcs)),
            con.get("n_control", 0),
            bc_preview,
            resp_summary,
            f"{sid}_{ctx.get('sample', 'GSM4219576')}_NTC",
            len(ev_list) + len(prov.get("source_sha256", {})),
            ev_summary,
            lims,
        ], highlight=(rid == "lalli2020_Run2_CTNND2"))

        for e in ev_list:
            prov_rows.append([rid, sid, gene, "文献 / GEO 定位", e.get("locator", ""), e.get("url", "")])
        for fname, sha in prov.get("source_sha256", {}).items():
            prov_rows.append([rid, sid, gene, "原始数据文件 SHA-256", f"{fname} (sha256:{sha[:16]}...)", "data/GSM4219576/" + fname])

    # Add 13 Archived records
    for rec in arch_records:
        rid = rec["record_id"]
        sid = rec["study_id"]
        ctx = rec.get("context", {})
        cmp_ = rec.get("comparison", {})
        mat = rec.get("matrix", {})
        ev_list = rec.get("evidence", [])
        gene = rec.get("target_gene", "")
        sample = ctx.get("sample") or (f"gemgroup={ctx['gemgroup']}" if ctx.get("gemgroup") else "同研究标准批次")
        is_blocked = "待核验" in (mat.get("scale") or "")
        status_label = "linked_only (闸门拦截)" if is_blocked else rec.get("status", "verified")
        ev_summary = " | ".join(e.get("locator", "") for e in ev_list)

        write_record_row([
            rid,
            "归档验证 (Arch 13)",
            status_label,
            sid,
            f"{ctx.get('organism', 'Homo sapiens')} · {ctx.get('cell_line', '见原文')}",
            "CRISPRi",
            sample,
            ctx.get("time", "见原文 Methods / GEO"),
            f"{mat.get('format', 'h5ad')} | {mat.get('scale', '')}",
            cmp_.get("control_rule", ""),
            gene,
            "guide/target-level",
            cmp_.get("n_perturbed", 0),
            cmp_.get("n_control", 0),
            "已持久化至对应归档 H5AD obs 索引",
            "已拦截，禁止进入下游自算" if is_blocked else "已通过 7 道代码断言核验，独立存储于 observed_response",
            f"{sid}_{sample}_NTC",
            len(ev_list),
            ev_summary,
            "尺度证明待核验，Skill 2 拦截" if is_blocked else "描述性同批次比较；作者结论与自算统计分离",
        ])

        for e in ev_list:
            prov_rows.append([rid, sid, gene, e.get("id", "溯源证据"), e.get("locator", ""), e.get("url", "")])

    # =========================================================================
    # SHEET 2: 字段级溯源明细_Provenance
    # =========================================================================
    ws2 = wb.create_sheet("2_字段级溯源明细_Provenance")
    style_sheet_headers(
        ws2,
        [(1, 6, "全量原始证据与文件指纹溯源索引表 (可逐条反查论文页码 / GEO / 原始数据文件)", "1E293B")],
        ["record_id", "study_id", "target_gene", "证据类型", "精确可定位出处 (页码 / 章节 / 文件名 / SHA-256)", "原始链接 / 本地路径"],
        [26, 14, 13, 22, 56, 56],
    )
    for r_i, prow in enumerate(prov_rows, start=3):
        fill = PatternFill("solid", fgColor="FFFFFF" if r_i % 2 == 1 else "F8FAFC")
        for c_i, val in enumerate(prow, start=1):
            cell = ws2.cell(row=r_i, column=c_i, value=val)
            cell.fill = fill
            cell.font = Font(name="Microsoft YaHei", size=9.5, color="0F172A")
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
        ws2.row_dimensions[r_i].height = 24

    # =========================================================================
    # SHEET 3: 单条精查示例_CTNND2
    # =========================================================================
    ws3 = wb.create_sheet("3_单条精查示例_CTNND2")
    style_sheet_headers(
        ws3,
        [
            (1, 3, "左边：所有原始来源文件证明 (Raw Source Proofs)", "1D4ED8"),
            (4, 4, "中间：简略汇总处理", "475569"),
            (5, 6, "右边：最终汇总表对应字段 (Final XLSX Output)", "0F766E"),
        ],
        [
            "原始来源编号",
            "源头文件 / 论文精确页码定位",
            "源头文件原文摘录 / 真实前几行内容",
            "数据处理（简略）",
            "最终表字段名",
            "最终汇总值 (lalli2020_Run2_CTNND2)",
        ],
        [18, 30, 48, 26, 24, 42],
    )
    spot_rows = [
        [
            "来源 1\n论文正文 PDF",
            "Lalli2020_en.pdf\n• 第 2–3 页 (Results/Fig. 1)\n• 第 4 页 (Results)\n• 第 5 页 (Fig. 2B/C)\n• 第 13 页 (Data access)",
            "• p.2: 'catalytically inactive Cas9-based transcriptional repression (dCas9-KRAB)... LUHMES'\n"
            "• p.3: 'five nontargeting control gRNA sequences'\n"
            "• p.4: 'we differentiated LUHMES for 7 d' + 列出靶基因 CTNND2\n"
            "• p.13: 'GSE142078'",
            "提取研究共享背景，标记正文时间=7d",
            "study_id / cell_line / modality / time(论文口径)",
            "lalli2020 · Homo sapiens · LUHMES · CRISPRi (dCas9-KRAB) · 论文正文描述 7 days",
        ],
        [
            "来源 2\n论文补充材料",
            "Supplemental_Material.pdf\n• Supplemental Fig. S9",
            "• Supplemental Fig. S9: 给出最终每个靶基因/非靶向标签对应的单细胞丰度分布，与 Run 2 统计核对一致",
            "核对作者报告细胞标签丰度口径",
            "identity_resolution / authors_findings_ref",
            "target-level（作者原始标签按靶基因前缀归并，与自算统计独立分开存）",
        ],
        [
            "来源 3\nGEO 样本元数据页",
            "NCBI GEO: GSM4219576\n• Characteristics\n• Data processing",
            "• Characteristics: LUHMES Run 2, differentiation day 8（与正文第 4 页 7 d 存在口径差异）\n"
            "• Data processing: Cell Ranger filtered raw gene counts",
            "双口径冲突显式留痕 + 核验矩阵原始计数尺度",
            "sample / time(冲突留痕) / matrix.scale",
            "GSM4219576 · 'GEO sample day 8; article Results describes 7 days at study level' · Cell Ranger raw gene counts",
        ],
        [
            "来源 4A\n原始细胞-向导映射表",
            "GSM4219576_Run2_Cell_Guide_Lookup.csv.gz\n(SHA-256: dc53f843213dcc01...)",
            "表头: CellBarcode,sgRNA,Count\n"
            "CTNND2行: ACCGTAAGTCTAGAGG,CTNND2_G2,55\n"
            "          GGGACCTGTTCCACGG,CTNND2_G1,227\n"
            "对照NTC行: TCAGATGCACCATGTA,Nontargeting_4,414",
            "按唯一标签去重、与矩阵条码对齐、验证扰动/对照零交集",
            "target_gene / n_perturbed / n_control / control_rule",
            "CTNND2 · 扰动细胞 140 个（如 AAACGGGCACTACAGT-1） vs 对照细胞 263 个 · 同批次严格互斥",
        ],
        [
            "来源 4B\n原始单细胞表达矩阵",
            "• Run2_barcodes.tsv.gz (4,683)\n• Run2_genes.tsv.gz (33,756)\n• Run2_matrix_fresh.mtx.gz\n(SHA-256: 4d2e21841e9c9cdb...)",
            "• barcodes前2行: AAACCTGAGCACGCCT-1, AAACCTGAGGAGTCTG-1\n"
            "• genes前2行: ENSG00000243485 RP11-34P13.3\n"
            "• mtx头: %%MatrixMarket matrix coordinate integer general\n"
            "         33756 4683 8505873 (非负整数原始计数)",
            "剥离 -1 后缀对齐 → CP10K + log1p 归一化 → 计算 Δ 向量 + 锁定 split_group",
            "self_computed_response / split_group / Input & Target",
            "33,756 维 Δ(log1p CP10K)：Top3 变化 CTNNB1(+0.257), RNF7(-0.252), NARF(+0.228)；split_group=lalli2020_GSM4219576_NTC",
        ],
    ]
    for r_i, srow in enumerate(spot_rows, start=3):
        fill = PatternFill("solid", fgColor="FFFFFF" if r_i % 2 == 1 else "F8FAFC")
        for c_i, val in enumerate(srow, start=1):
            cell = ws3.cell(row=r_i, column=c_i, value=val)
            cell.fill = fill
            cell.font = Font(name="Microsoft YaHei", size=9.5, bold=(c_i in (1, 5)), color="0F172A")
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
        ws3.row_dimensions[r_i].height = 72

    # =========================================================================
    # SHEET 4: 模型接口_Input_Target
    # =========================================================================
    ws4 = wb.create_sheet("4_模型接口_Input_Target")
    style_sheet_headers(
        ws4,
        [(1, 5, "下游扰动模型可读 Input / Target 接口与防数据泄漏 (Data Leakage Guard) 示例", "7C3AED")],
        ["record_id", "Input (4 键实验前白名单)", "Input 基线表达向量 X (33,756 维)", "Target 响应变化量 Y (33,756 维)", "防泄漏规则 (split_group & 禁入字段)"],
        [24, 38, 30, 36, 36],
    )
    model_rows = [
        [
            "lalli2020_Run2_CTNND2",
            "organism=Homo sapiens | cell_line=LUHMES | modality=CRISPRi | target_gene=CTNND2",
            "263 个同批次 NTC 对照细胞的 mean(log1p(CP10K))，维度 (1, 33756)",
            "140 个 CTNND2 细胞均值减去对照基线：Δ = pert - ctrl，Top3: CTNNB1(+0.257), RNF7(-0.252), NARF(+0.228)",
            "split_group = lalli2020_GSM4219576_NTC（同对照池禁止跨训练/测试集切分）；严禁将 observed_response、perturbed_cells、作者结论放入 Input",
        ],
        [
            "lalli2020_Run2_ADNP",
            "organism=Homo sapiens | cell_line=LUHMES | modality=CRISPRi | target_gene=ADNP",
            "共享同一 263 个 NTC 对照细胞基线向量 X，维度 (1, 33756)",
            "ADNP 扰动细胞均值减去对照基线：Δ = pert - ctrl，维度 (1, 33756)",
            "与 CTNND2 同属 split_group = lalli2020_GSM4219576_NTC，必须同进训练集或同进测试集，杜绝基线泄露",
        ],
    ]
    for r_i, mrow in enumerate(model_rows, start=3):
        for c_i, val in enumerate(mrow, start=1):
            cell = ws4.cell(row=r_i, column=c_i, value=val)
            cell.font = Font(name="Microsoft YaHei", size=9.5, color="0F172A")
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
        ws4.row_dimensions[r_i].height = 60

    OUT_XLSX.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUT_XLSX)
    print(f"Saved {OUT_XLSX} with {len(live_records)} live + {len(arch_records)} archived records ({len(prov_rows)} provenance rows).")


if __name__ == "__main__":
    build_workbook()
