"""
Build the official ZJUI-template 5-minute English presentation
(ECE449_ZJUI_Presentation_EN.pptx) directly on top of presentation-template.pptx:
- Includes Slide 6 (Live System Demo: Interactive Dual-Skill Workbench, 1.5 min)
  positioned immediately BEFORE Section 2 (Methods and Experimental Setup).
- Keeps all approved large-font figures intact while making all slide commentary
  cards & takeaway banners ultra-concise and larger-font (14.5-16.5pt).
"""
from pathlib import Path
from PIL import Image, ImageChops
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

TEMPLATE_PATH = Path(r"E:\工作交付\a1176\presentation-template.pptx")
ROOT = Path(r"e:\大四上\ECE449\Project\bio-perturbknowledge")
FIG_DIR = ROOT / "reports" / "figures_en"
FIG_ORIG = ROOT / "reports" / "figures"
CROP_DIR = ROOT / "reports" / "figures_en_cropped"
OUT_PPTX = ROOT / "reports" / "ECE449_ZJUI_Presentation_EN.pptx"

FONT_MAIN = "Times New Roman"
NAVY = RGBColor(0x13, 0x29, 0x4B)
BLUE = RGBColor(0x00, 0x3F, 0x88)
ORANGE = RGBColor(0xE8, 0x4A, 0x27)
TEAL = RGBColor(0x0D, 0x7A, 0x6F)
DARK_TEXT = RGBColor(0x11, 0x18, 0x27)
MUTED_TEXT = RGBColor(0x47, 0x55, 0x69)
SOFT_BLUE = RGBColor(0xEF, 0xF6, 0xFF)
SOFT_ORANGE = RGBColor(0xFF, 0xF7, 0xED)
SOFT_TEAL = RGBColor(0xF0, 0xFD, 0xFA)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def set_run(run, text, size, bold=False, color=DARK_TEXT, font=FONT_MAIN):
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color


def trim_image(img_path: Path, pad: int = 14) -> Path:
    CROP_DIR.mkdir(parents=True, exist_ok=True)
    im = Image.open(img_path).convert("RGB")
    bg = Image.new("RGB", im.size, im.getpixel((0, 0)))
    diff = ImageChops.difference(im, bg)
    bbox = diff.getbbox()
    if bbox:
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(im.width, bbox[2] + pad)
        y1 = min(im.height, bbox[3] + pad)
        im = im.crop((x0, y0, x1, y1))
    out_p = CROP_DIR / img_path.name
    im.save(out_p)
    return out_p


def add_header(slide, title):
    tb = slide.shapes.add_textbox(Inches(0.24), Inches(0.05), Inches(7.85), Inches(0.40))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    set_run(tf.paragraphs[0].add_run(), title, size=18.5, bold=True, color=WHITE)


def add_footer(slide, page_num, total_pages):
    tb = slide.shapes.add_textbox(Inches(0.20), Inches(5.37), Inches(6.5), Inches(0.22))
    tf = tb.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    set_run(tf.paragraphs[0].add_run(), "ZJUI ECE 449 · Machine Learning (Fall 2026) · bio-perturbknowledge", size=10.0, bold=True, color=MUTED_TEXT)

    tb_r = slide.shapes.add_textbox(Inches(8.75), Inches(5.37), Inches(1.05), Inches(0.22))
    tf_r = tb_r.text_frame
    tf_r.margin_left = tf_r.margin_right = tf_r.margin_top = tf_r.margin_bottom = 0
    p = tf_r.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT
    set_run(p.add_run(), f"{page_num} / {total_pages}", size=10.5, bold=True, color=NAVY)


def add_card(slide, left, top, width, height, title, bullets, accent=BLUE, bg=SOFT_BLUE, title_size=16.0, body_size=14.2):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    card.adjustments[0] = 0.04
    card.fill.solid()
    card.fill.fore_color.rgb = bg
    card.line.color.rgb = accent
    card.line.width = Pt(1.3)

    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top + 0.05), Inches(0.08), Inches(height - 0.10))
    bar.fill.solid()
    bar.fill.fore_color.rgb = accent
    bar.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(left + 0.16), Inches(top + 0.08), Inches(width - 0.24), Inches(height - 0.14))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0

    p0 = tf.paragraphs[0]
    p0.space_after = Pt(6)
    set_run(p0.add_run(), title, size=title_size, bold=True, color=accent)

    for b_lead, b_body in bullets:
        p = tf.add_paragraph()
        p.space_after = Pt(5)
        p.line_spacing = 1.15
        set_run(p.add_run(), "• " + b_lead, size=body_size, bold=True, color=NAVY)
        if b_body:
            set_run(p.add_run(), b_body, size=body_size, bold=False, color=DARK_TEXT)


def add_picture_fit(slide, img_path, left, top, max_w, max_h, do_trim=True, border_col=None):
    src = trim_image(Path(img_path)) if do_trim else Path(img_path)
    with Image.open(src) as im:
        iw, ih = im.size
    aspect = iw / ih
    box_aspect = max_w / max_h
    if aspect > box_aspect:
        w = max_w
        h = max_w / aspect
    else:
        h = max_h
        w = max_h * aspect
    x = left + (max_w - w) / 2.0
    y = top + (max_h - h) / 2.0
    slide.shapes.add_picture(str(src), Inches(x), Inches(y), width=Inches(w), height=Inches(h))
    if border_col is not None:
        fr = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
        fr.fill.background()
        fr.line.color.rgb = border_col
        fr.line.width = Pt(1.1)


def add_bottom_banner(slide, text_lead, text_body, accent=NAVY, bg=SOFT_BLUE, y=4.68, h=0.64, size=14.5):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.18), Inches(y), Inches(9.64), Inches(h))
    box.adjustments[0] = 0.08
    box.fill.solid()
    box.fill.fore_color.rgb = bg
    box.line.color.rgb = accent
    box.line.width = Pt(1.3)

    tb = slide.shapes.add_textbox(Inches(0.32), Inches(y + 0.04), Inches(9.36), Inches(h - 0.08))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.line_spacing = 1.14
    set_run(p.add_run(), text_lead, size=size, bold=True, color=accent)
    set_run(p.add_run(), text_body, size=size, bold=False, color=DARK_TEXT)


def main():
    prs = Presentation(str(TEMPLATE_PATH))
    content_layout = prs.slide_masters[5].slide_layouts[23]

    # 1. Cover (Slide 1)
    s1 = prs.slides[0]
    s1.shapes[3].left = Inches(0.95)
    s1.shapes[3].top = Inches(2.04)
    s1.shapes[3].width = Inches(8.10)
    s1.shapes[3].height = Inches(1.10)
    tf_title = s1.shapes[3].text_frame
    tf_title.clear()
    tf_title.word_wrap = True
    tf_title.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_title.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    p.line_spacing = 1.15
    set_run(p.add_run(), "Agent-Driven Single-Cell CRISPRi Perturbation\nKnowledge & Verifiable Data Construction", size=22.5, bold=True, color=WHITE)

    tb_sub = s1.shapes.add_textbox(Inches(1.20), Inches(3.23), Inches(7.60), Inches(0.32))
    tf_sub = tb_sub.text_frame
    tf_sub.margin_top = tf_sub.margin_bottom = 0
    p_sub = tf_sub.paragraphs[0]
    p_sub.alignment = PP_ALIGN.CENTER
    set_run(p_sub.add_run(), "ECE 449: Machine Learning · Final Project Presentation", size=15.0, bold=True, color=ORANGE)

    s1.shapes[5].left = Inches(1.52)
    s1.shapes[5].top = Inches(3.68)
    s1.shapes[5].width = Inches(7.20)
    s1.shapes[5].height = Inches(0.84)
    tf_meta = s1.shapes[5].text_frame
    tf_meta.clear()
    tf_meta.word_wrap = True
    tf_meta.margin_top = tf_meta.margin_bottom = tf_meta.margin_left = tf_meta.margin_right = 0
    pm1 = tf_meta.paragraphs[0]
    pm1.alignment = PP_ALIGN.RIGHT
    pm1.space_after = Pt(6)
    set_run(pm1.add_run(), "Team Members: ", size=14.0, bold=True, color=NAVY)
    set_run(pm1.add_run(), "Shihong Yuan, Chuanmiao Dong, Zhixiong Hu, Beining Chen", size=14.0, bold=True, color=DARK_TEXT)
    pm2 = tf_meta.add_paragraph()
    pm2.alignment = PP_ALIGN.RIGHT
    set_run(pm2.add_run(), "Date: ", size=14.0, bold=True, color=NAVY)
    set_run(pm2.add_run(), "December 25, 2026", size=14.0, bold=True, color=DARK_TEXT)

    # 2. TOC (Slide 2) & Section Dividers
    s2 = prs.slides[1]
    for idx_sh, sh in enumerate(s2.shapes):
        if sh.has_text_frame:
            if idx_sh > 0:
                sh.left = Inches(1.90)
                sh.width = Inches(6.80)
                sh.height = Inches(0.56)
            for para in sh.text_frame.paragraphs:
                for r in para.runs:
                    r.font.name = FONT_MAIN
                    r.font.bold = True
                    r.font.size = Pt(28 if idx_sh == 0 else 20)

    for sec_idx in [2, 4, 6]:
        s_sec = prs.slides[sec_idx]
        s_sec.shapes[1].width = Inches(7.20)
        s_sec.shapes[1].height = Inches(0.85)
        for idx_sh, sh in enumerate(s_sec.shapes):
            if sh.has_text_frame:
                for para in sh.text_frame.paragraphs:
                    for r in para.runs:
                        r.font.name = FONT_MAIN
                        r.font.bold = True
                        r.font.size = Pt(32 if idx_sh == 0 else 25)

    s_exp1 = prs.slides[7]
    for sh in list(s_exp1.shapes):
        sp = sh._element
        sp.getparent().remove(sp)

    # ------------------------------------------------------------------
    # 3. Content Slides (Ultra-concise commentary text, maximum readability)
    # ------------------------------------------------------------------

    # --- Slide 4: Target Pipeline & Prior Gaps ---
    s_intro1 = prs.slides[3]
    add_header(s_intro1, "Target Pipeline & Gap vs. Existing Curations")
    add_picture_fit(s_intro1, FIG_DIR / "fig_slide2_target_pipeline_en.png", left=0.16, top=0.52, max_w=9.68, max_h=4.08)
    add_bottom_banner(
        s_intro1,
        "Why New System? ",
        "scPerturb lags & lacks page locators; raw GEO hides scale traps; pure LLMs drift citations & leak labels.",
        accent=BLUE, bg=SOFT_BLUE, y=4.68, h=0.62, size=14.2
    )

    # --- Slide 5: Four Core Engineering Challenges ---
    s_intro2 = prs.slides.add_slide(content_layout)
    add_header(s_intro2, "Four Core Challenges (33 Screened -> 11 Studies)")
    add_picture_fit(s_intro2, FIG_DIR / "fig_slide3_four_challenges_en.png", left=0.16, top=0.52, max_w=9.68, max_h=4.80)

    # --- Slide 6 (RIGHT BEFORE SECTION 2 METHODS!): Live System Demo (1.5 Min) ---
    s_demo = prs.slides.add_slide(content_layout)
    add_header(s_demo, "Live System Demo: Interactive Dual-Skill Workbench")
    demo_mp4 = ROOT / "media" / "ECE449_MindMap_LiveRun_EN.mp4"
    demo_poster = ROOT / "media" / "ECE449_MindMap_LiveRun_EN_poster.png"
    vid_w, vid_h = 7.20, 4.05  # exact 16:9 ratio
    vid_x, vid_y = (10.0 - vid_w) / 2.0, 0.54
    fr = s_demo.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(vid_x - 0.02), Inches(vid_y - 0.02), Inches(vid_w + 0.04), Inches(vid_h + 0.04))
    fr.fill.solid()
    fr.fill.fore_color.rgb = WHITE
    fr.line.color.rgb = BLUE
    fr.line.width = Pt(1.4)
    s_demo.shapes.add_movie(
        str(demo_mp4),
        Inches(vid_x), Inches(vid_y), Inches(vid_w), Inches(vid_h),
        poster_frame_image=str(demo_poster),
        mime_type="video/mp4",
    )
    add_bottom_banner(
        s_demo,
        "Live Showcase (Click to Play 1:05 2K Demo): ",
        "Topic query -> real-time Mind-Map & Execution Trace -> clickable JSON receipts -> leak-free .npz export.",
        accent=ORANGE, bg=SOFT_ORANGE, y=4.66, h=0.64, size=14.0
    )

    # --- Slide 7 (RIGHT AFTER SLIDE 6 DEMO): Provenance & Output Files 8-Item Click Audit (28s) ---
    s_demo2 = prs.slides.add_slide(content_layout)
    add_header(s_demo2, "Live Provenance & Outputs Audit (8 Clickable Items · 28s)")
    tour_mp4 = ROOT / "media" / "ECE449_Outputs_Provenance_Tour_EN.mp4"
    tour_poster = ROOT / "media" / "ECE449_Outputs_Provenance_Tour_EN_poster.png"
    fr2 = s_demo2.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(vid_x - 0.02), Inches(vid_y - 0.02), Inches(vid_w + 0.04), Inches(vid_h + 0.04))
    fr2.fill.solid()
    fr2.fill.fore_color.rgb = WHITE
    fr2.line.color.rgb = TEAL
    fr2.line.width = Pt(1.4)
    s_demo2.shapes.add_movie(
        str(tour_mp4),
        Inches(vid_x), Inches(vid_y), Inches(vid_w), Inches(vid_h),
        poster_frame_image=str(tour_poster),
        mime_type="video/mp4",
    )
    add_bottom_banner(
        s_demo2,
        "8 Clickable Proofs (<30s): ",
        "1-2. ADNP/CHD8 Sources -> 3. Receipt -> 4. CSV -> 5. Records -> 6. SHA-256 -> 7. .npz -> 8. Validator Code.",
        accent=TEAL, bg=SOFT_TEAL, y=4.66, h=0.64, size=13.8
    )

    # --- Slide 8: Dual-Skill Closed-Loop Agent ---
    s_meth1 = prs.slides[5]
    add_header(s_meth1, "Dual-Skill Closed-Loop Agent & 6 Custom Tools")
    add_picture_fit(s_meth1, FIG_DIR / "fig1_dual_skill_clean_en.png", left=0.16, top=0.52, max_w=6.00, max_h=4.78)
    add_card(
        s_meth1, left=6.26, top=0.54, width=3.56, height=2.32,
        title="Skill 1: Retriever",
        bullets=[
            ("Screen: ", "33 -> 11 CRISPRi studies."),
            ("Trace: ", "91+ page/figure locators."),
            ("Link: ", "4,683 -> 2,436 clean cells."),
        ],
        accent=BLUE, bg=SOFT_BLUE, title_size=16.5, body_size=14.5
    )
    add_card(
        s_meth1, left=6.26, top=2.98, width=3.56, height=2.32,
        title="Skill 2: Validator",
        bullets=[
            ("Audit: ", "7 hard matrix assertions."),
            ("Loop: ", "Return missing proof to S1."),
            ("Export: ", "SHA256 + leak-free .npz."),
        ],
        accent=TEAL, bg=SOFT_TEAL, title_size=16.5, body_size=14.5
    )

    # --- Slide 9: Reusable Two-Tier Schema & Anti-Leakage ---
    s_meth2 = prs.slides.add_slide(content_layout)
    add_header(s_meth2, "Two-Tier Schema & Anti-Leakage ML Contract")
    add_picture_fit(s_meth2, FIG_DIR / "fig8_raw_to_clean_wide_en.png", left=0.16, top=0.52, max_w=9.68, max_h=4.08)
    add_bottom_banner(
        s_meth2,
        "Zero-Leakage Lock: ",
        "4-key pre-experiment Input whitelist (post-exp keys raise ValueError) + split_group shared-NTC lock.",
        accent=TEAL, bg=SOFT_TEAL, y=4.68, h=0.62, size=14.2
    )

    # --- Slide 10: Five Automated QC Gates ---
    s_meth3 = prs.slides.add_slide(content_layout)
    add_header(s_meth3, "Five Automated Quality-Control (QC) Gates")
    add_picture_fit(s_meth3, FIG_DIR / "fig6_five_gates_modern_en.png", left=0.16, top=0.52, max_w=9.68, max_h=4.80)

    # --- Slide 12: Exp. 1 Downstream LOOCV Modeling ---
    add_header(s_exp1, "Exp. 1: Downstream LOOCV on Full Lalli .npz (14x33,756)")
    add_picture_fit(s_exp1, FIG_DIR / "fig9_downstream_modeling_demo_en.png", left=0.16, top=0.52, max_w=9.68, max_h=4.08)
    add_bottom_banner(
        s_exp1,
        "Result: ",
        "SETD5 top driver (3,104 DEGs); 6,949-HVG LOOCV RMSE reduced by -14.0% (0.0511 -> 0.0439, mean r = 0.527).",
        accent=ORANGE, bg=SOFT_ORANGE, y=4.68, h=0.62, size=14.5
    )

    # --- Slide 13: Exp. 2 Biological Verification & 30x Single-NTC Test ---
    s_exp2 = prs.slides.add_slide(content_layout)
    add_header(s_exp2, "Exp. 2: Biological Check & 30x Single-NTC Stress Test")
    add_picture_fit(s_exp2, FIG_DIR / "fig3_biological_reproducibility_en.png", left=0.16, top=0.52, max_w=9.68, max_h=4.08)
    add_bottom_banner(
        s_exp2,
        "Result: ",
        "Jost knockdowns hit -77.6% to -87.9%; 30/30 single-NTC reruns stay negative (r = 0.796–0.937).",
        accent=BLUE, bg=SOFT_BLUE, y=4.68, h=0.62, size=14.5
    )

    # --- Slide 14: Exp. 3 Controlled Ablations & Conclusion ---
    s_exp3 = prs.slides.add_slide(content_layout)
    add_header(s_exp3, "Exp. 3: Controlled Ablations & Conclusion")
    add_picture_fit(s_exp3, FIG_DIR / "fig2_ablation_benchmarks_en.png", left=0.16, top=0.52, max_w=5.96, max_h=4.78)
    add_card(
        s_exp3, left=6.22, top=0.54, width=3.60, height=2.32,
        title="Ablation Results",
        bullets=[
            ("Gate Safety: ", "42.9% -> 100% (0 false-pass)."),
            ("Blind Cites: ", "86.7% -> 100% (+13.3%)."),
            ("Insight: ", "Gates stop silent dirty traps."),
        ],
        accent=ORANGE, bg=SOFT_ORANGE, title_size=16.2, body_size=14.2
    )
    add_card(
        s_exp3, left=6.22, top=2.98, width=3.60, height=2.32,
        title="Summary & Next Step",
        bullets=[
            ("Built: ", "11 studies, 91+ cites, 0 leakage."),
            ("Limit: ", "New GEO tables need adapters."),
            ("Next: ", "Auto-infer barcode schemas."),
        ],
        accent=NAVY, bg=SOFT_BLUE, title_size=16.2, body_size=14.2
    )

    # ------------------------------------------------------------------
    # 4. Reorder into exact 15-slide sequence:
    #   0: Cover (S1)
    #   1: TOC (S2)
    #   2: Sec 1 (S3)
    #   3: s_intro1 (S4: Target Pipeline)
    #   9: s_intro2 (S5: Four Challenges)
    #  10: s_demo   (S6: Live Demo — RIGHT BEFORE Sec 2 Methods!)
    #   4: Sec 2 (S7: Methods and Experimental Setup)
    #   5: s_meth1  (S8: Dual-Skill Agent)
    #  11: s_meth2  (S9: Schema & Anti-Leakage)
    #  12: s_meth3  (S10: Five QC Gates)
    #   6: Sec 3 (S11: Results and Discussion)
    #   7: s_exp1   (S12: Exp 1 LOOCV)
    #  13: s_exp2   (S13: Exp 2 Bio/NTC)
    #  14: s_exp3   (S14: Exp 3 Ablations & Conclusion)
    #   8: Thank You (S15)
    # ------------------------------------------------------------------
    # Reorder into exact 16-slide sequence:
    #   0: Cover (S1), 1: TOC (S2), 2: Sec 1 (S3), 3: s_intro1 (S4), 9: s_intro2 (S5),
    #  10: s_demo (S6: Live Run Video), 11: s_demo2 (S7: 8-Item Provenance & Outputs Video),
    #   4: Sec 2 (S8), 5: s_meth1 (S9), 12: s_meth2 (S10), 13: s_meth3 (S11),
    #   6: Sec 3 (S12), 7: s_exp1 (S13), 14: s_exp2 (S14), 15: s_exp3 (S15), 8: Thank You (S16)
    desired_order = [0, 1, 2, 3, 9, 10, 11, 4, 5, 12, 13, 6, 7, 14, 15, 8]
    sldIdLst = prs.slides._sldIdLst
    sldIds = list(sldIdLst)
    for el in sldIds:
        sldIdLst.remove(el)
    for idx in desired_order:
        sldIdLst.append(sldIds[idx])

    total = len(prs.slides)
    content_slide_nums = {4, 5, 6, 7, 9, 10, 11, 13, 14, 15}
    for i, sl in enumerate(prs.slides, start=1):
        if i in content_slide_nums:
            add_footer(sl, i, total)

    prs.save(str(OUT_PPTX))
    print(f"Saved 15-slide official-template presentation (with Live Demo before Sec 2): {OUT_PPTX}")


if __name__ == "__main__":
    main()
