# ECE 449 Fullscreen Mind-Map Live Demo Script (1 min 30 sec)

- **Video**: `ECE449_MindMap_LiveRun_EN.mp4` (`1920×1080`, 30 fps, `01:06`)
- **Total Delivery Time**: ~1 min 30 sec (~225 words at ~150 wpm)

## 0:00 – 0:10 | Opening Hook *(Before pressing Play)*
> "Before diving into our methodology, let's watch our Dual-Skill Agent execute a fresh end-to-end run live on our English workbench—going all the way from a single research query to verified, leak-free ML data."

## 0:10 – 0:20 | Video `0:00–0:08` — Research Topic & Live Launch *(Step 0)*
> "At the bottom, we enter our research topic—here, **human neuronal differentiation single-cell CRISPRi screens**—though users can switch to any preset like K562 or T-cell screens. Once we click **Launch End-to-End Run**, the canvas expands so we can track every step live."

## 0:20 – 0:34 | Video `0:08–0:22` — PubMed Discovery & Paper Selection *(Steps 1–2)*
> "**Step 1**, Skill 1 queries PubMed in real time and screens candidate papers against our strict single-cell CRISPRi boundary.
> Immediately in **Step 2**, it selects two qualified studies—**Lalli 2020** for this live run and **Tian 2019** for archived verification—while deferring off-scope candidates."

## 0:34 – 0:50 | Video `0:22–0:38` — PMC Full-Text Intake & GEO Barcode Linking *(Steps 3–4)*
> "Next, **Step 3** fetches the PMC XML full text and supplement links with an anti-bot guard, extracting page-level evidence locators.
> In **Step 4**, Skill 1 links the public GEO dataset **GSM4219576**, stripping barcode suffixes and filtering **4,683 raw cells** down to **2,436 unique single-guide LUHMES cells**, then passes the **Handoff Pack** down to Skill 2."

## 0:50 – 1:10 | Video `0:38–0:56` — 7-Check Gate & Local Recompute *(Step 5)*
> "Now watch **Step 5** light up: Skill 2 runs **seven hard assertions**—including scale and annotation checks. If any proof is missing, that red **Return Loop** sends the record right back to Skill 1. Once passed, it recomputes CP10K plus log1p responses across all **14 target genes** against same-batch non-targeting controls."

## 1:10 – 1:30 | Video `0:44–1:06` + Closing Transition — Live Click-Proof & Leak-Free Export *(Step 6)*
> "Best of all, nothing here is a static diagram—every blue pill is live and inspectable. We can click right into the extracted PMC **`evidence-candidates.json`**, the Skill 1-to-2 **`lalli-handoff.json`**, and the verified **`records.json`** showing all 14 target genes and exact single-cell barcodes—all SHA-256 checked and exported to a leak-free **14 by 33,756** `.npz` dataset in under a minute.
> Now let's look under the hood at the Dual-Skill architecture and five QC gates powering this workflow."
