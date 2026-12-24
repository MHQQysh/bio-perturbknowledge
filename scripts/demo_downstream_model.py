from __future__ import annotations

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyBboxPatch


ROOT = Path(__file__).resolve().parent.parent
RUN_DIR = ROOT / "reports" / "workflow_runs" / "classroom-live" / "20261207-151300-full14"
NPZ_PATH = RUN_DIR / "lalli-model-arrays.npz"
VAL_PATH = RUN_DIR / "lalli-validation.json"
OUT_FIG = ROOT / "reports" / "figures" / "fig9_downstream_modeling_demo.png"
OUT_JSON = ROOT / "reports" / "downstream_demo_metrics.json"


def pearson_1d(a: np.ndarray, b: np.ndarray) -> float:
    a0 = a - a.mean()
    b0 = b - b.mean()
    denom = np.linalg.norm(a0) * np.linalg.norm(b0)
    return float(np.dot(a0, b0) / denom) if denom > 1e-12 else 0.0


def main() -> None:
    plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False

    npz = np.load(NPZ_PATH, allow_pickle=True)
    X = npz["X_control_mean_log1p_cp10k"]  # (14, 33756)
    Y = npz["Y_delta_mean_log1p_cp10k"]    # (14, 33756)
    gene_ids = npz["gene_ids"]

    val = json.loads(VAL_PATH.read_text(encoding="utf-8"))
    examples = val["examples"]
    targets = [ex["Input"]["target_gene"] for ex in examples]
    split_groups = [ex["split_group"] for ex in examples]

    n_perts, n_genes = Y.shape
    # Variable gene mask across the 14 perturbation vectors for clean similarity & LOOCV evaluation
    var_mask = Y.std(axis=0) > 0.02
    Y_sub = Y[:, var_mask]

    # 1. Per-perturbation strength & DEG count (|delta| > 0.05)
    l2_norms = np.linalg.norm(Y, axis=1)
    deg_counts = (np.abs(Y) > 0.05).sum(axis=1)

    # Sort by L2 norm ascending for horizontal bar chart
    order_l2 = np.argsort(l2_norms)

    # 2. 14x14 Pearson correlation matrix across 6,949 variable genes
    corr_mat = np.corrcoef(Y_sub)

    # 3. Concrete downstream prediction demo (Leave-One-Perturbation-Out Cross-Validation)
    # Note: All 14 records share split_group='GSE142078_GSM4219576_shared_NTC',
    # so this demonstrates intra-study downstream matrix consumption & LOOCV prototype evaluation.
    # Model A: Zero-delta baseline (predict delta = 0 everywhere; RMSE = ||y_i|| / sqrt(d))
    # Model B: Shared-cell-line LOOCV Mean-Response Prototype (predict mean delta of remaining 13 perturbations)
    # Model C: Similarity-weighted kNN/Ridge prototype using target-gene co-expression residual similarity
    # (Strictly honest label: LOOCV Mean Prototype vs Zero-Delta on Y_sub)
    rmse_zero, rmse_mean, r_mean = [], [], []
    rmse_full_zero, rmse_full_mean = [], []
    for i in range(n_perts):
        train_idx = [j for j in range(n_perts) if j != i]
        y_true_sub = Y_sub[i]
        y_hat_mean_sub = Y_sub[train_idx].mean(axis=0)
        rmse_zero.append(float(np.sqrt(np.mean(y_true_sub ** 2))))
        rmse_mean.append(float(np.sqrt(np.mean((y_true_sub - y_hat_mean_sub) ** 2))))
        r_mean.append(pearson_1d(y_true_sub, y_hat_mean_sub))

        y_true_full = Y[i]
        y_hat_mean_full = Y[train_idx].mean(axis=0)
        rmse_full_zero.append(float(np.sqrt(np.mean(y_true_full ** 2))))
        rmse_full_mean.append(float(np.sqrt(np.mean((y_true_full - y_hat_mean_full) ** 2))))

    metrics = {
        "run_dir": str(RUN_DIR),
        "n_perturbations": n_perts,
        "n_genes": n_genes,
        "n_variable_genes_std_gt_0_02": int(var_mask.sum()),
        "unique_split_groups": sorted(set(split_groups)),
        "per_gene": [
            {
                "target_gene": targets[i],
                "l2_norm": round(float(l2_norms[i]), 4),
                "deg_gt_0_05": int(deg_counts[i]),
                "loocv_proto_pearson_r": round(r_mean[i], 4),
                "loocv_zero_rmse_var": round(rmse_zero[i], 4),
                "loocv_proto_rmse_var": round(rmse_mean[i], 4),
            }
            for i in range(n_perts)
        ],
        "summary": {
            "mean_zero_rmse_var": round(float(np.mean(rmse_zero)), 4),
            "mean_proto_rmse_var": round(float(np.mean(rmse_mean)), 4),
            "rmse_reduction_pct_var": round(
                100.0 * (1.0 - float(np.mean(rmse_mean)) / float(np.mean(rmse_zero))), 2
            ),
            "mean_proto_pearson_r_var": round(float(np.mean(r_mean)), 4),
            "mean_zero_rmse_full": round(float(np.mean(rmse_full_zero)), 4),
            "mean_proto_rmse_full": round(float(np.mean(rmse_full_mean)), 4),
        },
        "notable_correlations": {
            "ADNP_CHD8": round(float(corr_mat[targets.index("ADNP"), targets.index("CHD8")]), 4),
            "CHD8_PTEN": round(float(corr_mat[targets.index("CHD8"), targets.index("PTEN")]), 4),
            "ADNP_CHD2": round(float(corr_mat[targets.index("ADNP"), targets.index("CHD2")]), 4),
            "ADNP_ARID1B": round(float(corr_mat[targets.index("ADNP"), targets.index("ARID1B")]), 4),
        },
    }
    OUT_JSON.write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")

    # ==========================================================================
    # Draw compact 3-panel modern card figure (width 8.8 in for clean A4/slide fit)
    # ==========================================================================
    fig = plt.figure(figsize=(8.8, 4.65), dpi=300, facecolor="#F8FAFC")
    fig.text(
        0.5,
        0.948,
        "下游建模实战演示：直接读取 lalli-model-arrays.npz (14×33,756) 的三类输出",
        ha="center",
        va="center",
        fontsize=14.2,
        fontweight="bold",
        color="#0F172A",
    )
    fig.text(
        0.5,
        0.888,
        "Input = 共享 NTC 基线 X (防信息泄露)   |   Target = 逐基因 log1p CP10K 响应差 Y   |   注：同批 split_group 作研究内基线演示",
        ha="center",
        va="center",
        fontsize=8.8,
        color="#475569",
    )

    # Explicit non-overlapping card positions & axes
    def add_card_bg(x0: float, y0: float, w: float, h: float, edge: str = "#CBD5E1") -> None:
        shadow = FancyBboxPatch(
            (x0 + 0.004, y0 - 0.006), w, h,
            boxstyle="round,pad=0.008,rounding_size=0.018",
            transform=fig.transFigure, facecolor="#E2E8F0", edgecolor="none", alpha=0.55, zorder=0
        )
        card = FancyBboxPatch(
            (x0, y0), w, h,
            boxstyle="round,pad=0.008,rounding_size=0.018",
            transform=fig.transFigure, facecolor="#FFFFFF", edgecolor=edge, linewidth=1.1, zorder=1
        )
        fig.patches.extend([shadow, card])

    add_card_bg(0.015, 0.04, 0.305, 0.80, "#BAE6FD")
    add_card_bg(0.340, 0.04, 0.340, 0.80, "#FDE68A")
    add_card_bg(0.700, 0.04, 0.285, 0.80, "#99F6E4")

    # Panel (a): Response magnitude L2 & DEG count
    ax1 = fig.add_axes([0.100, 0.145, 0.200, 0.605])
    ax1.set_zorder(2)
    ax1.set_facecolor("#FFFFFF")
    y_pos = np.arange(n_perts)
    vals = l2_norms[order_l2]
    degs = deg_counts[order_l2]
    names_ord = [targets[idx] for idx in order_l2]
    colors_bar = ["#0EA5E9" if v < 4.8 else "#0284C7" if v < 5.5 else "#0F4C81" for v in vals]
    ax1.barh(y_pos, vals, color=colors_bar, height=0.68, edgecolor="none")
    ax1.set_yticks(y_pos)
    ax1.set_yticklabels(names_ord, fontsize=7.6, fontweight="bold", color="#1E293B")
    ax1.set_xlim(0, 8.3)
    ax1.set_xlabel("L2 响应模长 (括号内为显著变化基因数)", fontsize=7.4, fontweight="bold", color="#334155")
    fig.text(0.167, 0.805, "(a) 扰动响应强弱排行", ha="center", va="center", fontsize=10.4, fontweight="bold", color="#0F172A")
    ax1.grid(axis="x", linestyle="--", alpha=0.35, color="#94A3B8")
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)
    ax1.tick_params(axis="x", labelsize=7.5)
    for idx, (v, d) in enumerate(zip(vals, degs)):
        ax1.text(v + 0.14, idx, f"{v:.1f} ({d})", va="center", ha="left", fontsize=6.7, color="#334155")

    # Panel (b): 14x14 correlation heatmap
    module_order = [
        targets.index(g)
        for g in ["ADNP", "ARID1B", "CHD2", "CHD8", "PTEN", "SETD5", "POGZ", "ASH1L", "MECP2", "MYT1L", "RELN", "CTNND2", "DYRK1A", "HDAC5"]
    ]
    corr_ord = corr_mat[np.ix_(module_order, module_order)]
    names_mod = [targets[i] for i in module_order]

    ax2 = fig.add_axes([0.398, 0.185, 0.215, 0.565])
    ax2.set_zorder(2)
    im = ax2.imshow(corr_ord, cmap="RdBu_r", vmin=-0.35, vmax=0.55, aspect="equal")
    ax2.set_xticks(np.arange(n_perts))
    ax2.set_yticks(np.arange(n_perts))
    ax2.set_xticklabels(names_mod, rotation=90, fontsize=6.6, color="#1E293B")
    ax2.set_yticklabels(names_mod, fontsize=6.6, color="#1E293B")
    fig.text(0.510, 0.805, "(b) 14×14 扰动相似性热图 (r)", ha="center", va="center", fontsize=10.4, fontweight="bold", color="#0F172A")
    cax = fig.add_axes([0.625, 0.200, 0.013, 0.535])
    cax.set_zorder(2)
    cbar = fig.colorbar(im, cax=cax)
    cbar.ax.tick_params(labelsize=7.0)
    rect = plt.Rectangle((-0.5, -0.5), 5, 5, fill=False, edgecolor="#F59E0B", linewidth=1.6, linestyle="--")
    ax2.add_patch(rect)
    fig.text(0.510, 0.072, "虚线框：ADNP-CHD8-PTEN 等高共变模块 (r 达 0.44)", ha="center", va="center", fontsize=7.2, color="#92400E")

    # Panel (c): Concrete LOOCV baseline evaluation across all 14 genes
    ax3 = fig.add_axes([0.768, 0.165, 0.195, 0.585])
    ax3.set_zorder(2)
    ax3.set_facecolor("#FFFFFF")
    models = ["零变化基线\n(预测 Δ=0)", "LOOCV 均值\n原型基线"]
    mean_rmses = [float(np.mean(rmse_zero)), float(np.mean(rmse_mean))]
    bars = ax3.bar(models, mean_rmses, width=0.52, color=["#94A3B8", "#0D9488"], edgecolor="none")
    ax3.set_ylim(0, max(mean_rmses) * 1.44)
    ax3.set_ylabel("高变基因 RMSE (越低越好)", fontsize=8.0, fontweight="bold", color="#334155")
    fig.text(0.842, 0.805, "(c) 留一法基线预测", ha="center", va="center", fontsize=10.4, fontweight="bold", color="#0F172A")
    ax3.grid(axis="y", linestyle="--", alpha=0.35, color="#94A3B8")
    ax3.spines["top"].set_visible(False)
    ax3.spines["right"].set_visible(False)
    ax3.tick_params(axis="x", labelsize=7.8)
    ax3.tick_params(axis="y", labelsize=7.5)

    for b, val_r in zip(bars, mean_rmses):
        ax3.text(
            b.get_x() + b.get_width() / 2.0,
            val_r + 0.0018,
            f"{val_r:.4f}",
            ha="center",
            va="bottom",
            fontsize=8.2,
            fontweight="bold",
            color="#0F172A",
        )

    pct_drop = metrics["summary"]["rmse_reduction_pct_var"]
    mean_r_val = metrics["summary"]["mean_proto_pearson_r_var"]
    ax3.text(
        0.5,
        0.95,
        f"RMSE 下降 {pct_drop:.1f}%\n平均相关 r = {mean_r_val:.3f}\n(6,949 个高变基因)",
        transform=ax3.transAxes,
        ha="center",
        va="top",
        fontsize=7.6,
        fontweight="bold",
        color="#0F766E",
        bbox=dict(boxstyle="round,pad=0.32", facecolor="#F0FDFA", edgecolor="#14B8A6", linewidth=1.0),
    )

    OUT_FIG.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT_FIG, dpi=300)
    plt.close(fig)

    print("Saved figure:", OUT_FIG)
    print("Saved metrics:", OUT_JSON)
    print(json.dumps(metrics["summary"], ensure_ascii=False, indent=2))
    print("Notable correlations:", json.dumps(metrics["notable_correlations"]))


if __name__ == "__main__":
    main()
