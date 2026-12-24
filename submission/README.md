# ECE 449 Course Project — Final Submission Package (`bio-perturbknowledge`)

**Team Members:** Shihong Yuan · Chuanmiao Dong · Zhixiong Hu · Beining Chen  
**Institution:** ZJU–UIUC Institute (ZJUI)

## Included Files
- `ECE449_Project_Report_EN.pdf` — Final 17-page English Project Report
- `ECE449_Project_Report_ZH.pdf` — Final Chinese Project Report
- `ECE449_ZJUI_Presentation_EN.pptx` / `ECE449_ZJUI_Presentation_EN.pdf` — Final 16-slide English Presentation
- `ECE449_ZJUI_Presentation_ZH.pptx` / `ECE449_ZJUI_Presentation_ZH.pdf` — Final 16-slide Chinese Presentation
- `ECE449_CRISPRi_Perturbation_Dataset_Final.xlsx` — Master perturbation dataset workbook
- `records.json` — Verified structured perturbation-response records
- `response_schema.json` — Reusable two-tier JSON Schema
- `evidence_index.json` — 91+ field-level provenance entries
- `lalli-model-arrays-full14.npz` & `lalli-validation-full14.json` — Leak-free ML arrays (`14 x 33,756`) & SHA256 audit receipt
- `control_sensitivity.csv` — 30-rerun single-NTC control sensitivity results (Jost 2020)
- `downstream_demo_metrics.json` — Downstream modeling metrics (L2 ranking, co-variation, LOOCV RMSE)

## Live Workbench Command (from repo root)
```powershell
uv run --no-project --python 3.12 --with-requirements requirements.txt python -X utf8 scripts/classroom_harness.py
```
