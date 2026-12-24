"""
Fast-paced (~30s) TRUE NATIVE 2K RETINA (2560x1440) Provenance & Outputs Click-Tour:
- Clear numbered step strip (1..8) + bright un-dimmed [ #N / 8 ] badge injected directly
  into each opened <dialog> header so the audience always sees exact item number & meaning.
- Snappy ~1.8-2.2s per popup across all 8 real clickable perturbation sources & output files.
"""
import shutil
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r"e:\大四上\ECE449\Project\bio-perturbknowledge")
TMP_FRAMES = ROOT / "media" / "_tmp_outputs_tour"
OUT_MP4 = ROOT / "media" / "ECE449_Outputs_Provenance_Tour_EN.mp4"
SUB_MP4 = ROOT / "submission" / "ECE449_Outputs_Provenance_Tour_EN.mp4"
URL = "http://127.0.0.1:8895/presentation/workbench-en.html"

SETUP_JS = r"""
() => {
  if (document.getElementById('out-tour-style')) return;
  const style = document.createElement('style');
  style.id = 'out-tour-style';
  style.textContent = `
    #live-notice { display: none !important; }
    body.mm-fullscreen .wb-rail,
    body.mm-fullscreen .wb-hero,
    body.mm-fullscreen .wb-section-head,
    body.mm-fullscreen .canvas-trace-rail,
    body.mm-fullscreen .canvas-hint,
    body.mm-fullscreen #canvas-mode-tabs {
      display: none !important;
    }
    body.mm-fullscreen .canvas-card-shell {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      margin: 0 !important;
      padding: 46px 10px 54px 10px !important;
      border-radius: 0 !important;
      border: none !important;
      z-index: 99990 !important;
      background: #F8FAFC !important;
      display: flex !important;
      flex-direction: column !important;
    }
    body.mm-fullscreen .canvas-head { display: none !important; }
    body.mm-fullscreen .canvas-split-layout {
      flex: 1 !important;
      display: flex !important;
      min-height: 0 !important;
      height: 100% !important;
    }
    body.mm-fullscreen .canvas-stage {
      flex: 1 !important;
      height: 100% !important;
      min-height: 0 !important;
      border-radius: 12px !important;
      border: 1.5px solid #CBD5E1 !important;
      background: #FFFFFF !important;
    }
    /* Top numbered 1..8 step progress strip */
    #tour-steps {
      position: fixed;
      top: 8px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 999995;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 10px;
      background: rgba(15, 23, 42, 0.94);
      box-shadow: 0 6px 20px rgba(2, 6, 23, 0.30);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      pointer-events: none;
    }
    .ts-pill {
      padding: 3px 9px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 700;
      color: #94A3B8;
      background: rgba(255, 255, 255, 0.06);
      white-space: nowrap;
      transition: all 0.2s ease;
    }
    .ts-pill.done {
      color: #6EE7B7;
      background: rgba(16, 185, 129, 0.16);
    }
    .ts-pill.active {
      color: #FFFFFF;
      background: #0284C7;
      box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.55);
    }
    /* Crisp bright banner injected INSIDE open <dialog> so it's never dimmed by backdrop */
    .dialog-step-banner {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 14px;
      margin: 0 0 12px 0;
      border-radius: 9px;
      background: #0F172A;
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    }
    .dialog-step-num {
      flex-shrink: 0;
      padding: 3px 10px;
      border-radius: 6px;
      background: #0284C7;
      color: #FFFFFF;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.03em;
    }
    .dialog-step-desc {
      font-size: 14px;
      font-weight: 600;
      color: #F1F5F9;
    }
    dialog.wb-dialog {
      max-width: 1040px !important;
      width: 86vw !important;
      max-height: 82vh !important;
      border-radius: 14px !important;
      box-shadow: 0 24px 60px rgba(2, 6, 23, 0.45) !important;
    }
    dialog.wb-dialog::backdrop {
      background: rgba(15, 23, 42, 0.42) !important;
      backdrop-filter: blur(2px) !important;
    }
    dialog.wb-dialog h3 { font-size: 17px !important; }
    dialog.wb-dialog pre, dialog.wb-dialog code, dialog.wb-dialog .wb-dialog-body {
      font-size: 13px !important;
      line-height: 1.42 !important;
    }
    #tour-banner {
      position: fixed;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 999995;
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 8px 18px;
      border-radius: 11px;
      background: rgba(15, 23, 42, 0.94);
      border: 2px solid #0284C7;
      box-shadow: 0 10px 28px rgba(2, 6, 23, 0.40);
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      max-width: 1220px;
      pointer-events: none;
    }
    #tour-badge {
      flex-shrink: 0;
      padding: 4px 10px;
      border-radius: 6px;
      background: #0284C7;
      color: #FFFFFF;
      font-size: 12.5px;
      font-weight: 800;
      white-space: nowrap;
    }
    #tour-caption {
      font-size: 14.5px;
      font-weight: 600;
      color: #F1F5F9;
      white-space: nowrap;
    }
    #tour-hl {
      position: fixed;
      z-index: 999992;
      border: 3px solid #E84A27;
      border-radius: 8px;
      box-shadow: 0 0 0 4px rgba(232, 74, 39, 0.28);
      pointer-events: none;
      opacity: 0;
    }
    #tour-hl-tag {
      position: absolute;
      top: -28px;
      left: 0;
      padding: 3px 9px;
      border-radius: 6px;
      background: #E84A27;
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
    }
    .tour-ripple {
      position: fixed;
      z-index: 999998;
      width: 24px;
      height: 24px;
      margin-left: -12px;
      margin-top: -12px;
      border-radius: 50%;
      border: 3px solid #E84A27;
      background: rgba(232, 74, 39, 0.30);
      pointer-events: none;
      animation: tRip 0.55s ease-out forwards;
    }
    @keyframes tRip {
      0% { transform: scale(0.4); opacity: 1; }
      100% { transform: scale(2.8); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  const stepsDef = [
    '1. ADNP Source',
    '2. CHD8 Source',
    '3. Receipt JSON',
    '4. Response CSV',
    '5. Records JSON',
    '6. SHA-256 Audit',
    '7. Model .npz',
    '8. Validator Code',
  ];
  const bar = document.createElement('div');
  bar.id = 'tour-steps';
  bar.innerHTML = stepsDef.map((s, i) => `<span class="ts-pill" data-step="${i+1}">${s}</span>`).join('');
  document.body.appendChild(bar);

  const banner = document.createElement('div');
  banner.id = 'tour-banner';
  banner.innerHTML = '<span id="tour-badge">8-ITEM AUDIT TOUR</span><span id="tour-caption"></span>';
  document.body.appendChild(banner);

  const hl = document.createElement('div');
  hl.id = 'tour-hl';
  hl.innerHTML = '<div id="tour-hl-tag"></div>';
  document.body.appendChild(hl);

  window.__tSetStep = (idx, badge, text, color) => {
    document.querySelectorAll('#tour-steps .ts-pill').forEach(el => {
      const n = parseInt(el.dataset.step, 10);
      el.classList.remove('active', 'done');
      if (n < idx) el.classList.add('done');
      else if (n === idx) {
        el.classList.add('active');
        if (color) el.style.background = color;
      } else {
        el.style.background = '';
      }
    });
    document.getElementById('tour-badge').textContent = badge;
    document.getElementById('tour-caption').textContent = text;
    if (color) {
      document.getElementById('tour-badge').style.background = color;
      document.getElementById('tour-banner').style.borderColor = color;
    }
  };
  window.__tInjectDialogBanner = (badge, text, color) => {
    const dlg = document.querySelector('dialog[open]');
    if (!dlg) return;
    const body = dlg.querySelector('.wb-dialog-body');
    if (!body) return;
    dlg.querySelectorAll('.dialog-step-banner').forEach(e => e.remove());
    const d = document.createElement('div');
    d.className = 'dialog-step-banner';
    d.innerHTML = `<span class="dialog-step-num" style="background:${color || '#0284C7'}">${badge}</span><span class="dialog-step-desc">${text}</span>`;
    body.prepend(d);
  };
  window.__tHighlightEl = (el, label, color) => {
    const hl = document.getElementById('tour-hl');
    const tag = document.getElementById('tour-hl-tag');
    if (!el) { hl.style.opacity = '0'; return; }
    const r = el.getBoundingClientRect();
    const pad = 4;
    hl.style.left = Math.max(4, r.left - pad) + 'px';
    hl.style.top = Math.max(4, r.top - pad) + 'px';
    hl.style.width = (r.width + pad * 2) + 'px';
    hl.style.height = (r.height + pad * 2) + 'px';
    const col = color || '#E84A27';
    hl.style.borderColor = col;
    tag.style.background = col;
    tag.textContent = label || '';
    tag.style.display = label ? 'block' : 'none';
    hl.style.opacity = '1';
  };
  window.__tRippleXY = (x, y) => {
    const ring = document.createElement('div');
    ring.className = 'tour-ripple';
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 600);
  };
  window.__tFocusCards = (keywords) => {
    const stage = document.getElementById('knowledge-canvas-stage');
    const vp = document.getElementById('knowledge-canvas-viewport');
    if (!stage || !vp) return;
    const allNodes = Array.from(vp.querySelectorAll('.canvas-node')).filter(n => n.offsetWidth > 0);
    const matched = allNodes.filter(n => {
      const txt = (n.textContent || '').toLowerCase();
      return keywords.some(k => txt.includes(k.toLowerCase()));
    });
    const nodes = matched.length ? matched : allNodes;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) {
      const x = parseFloat(n.style.left) || n.offsetLeft;
      const y = parseFloat(n.style.top) || n.offsetTop;
      const w = n.offsetWidth;
      const h = n.offsetHeight;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x + w > maxX) maxX = x + w;
      if (y + h > maxY) maxY = y + h;
    }
    const pad = 16;
    const cw = Math.max(1, maxX - minX);
    const ch = Math.max(1, maxY - minY);
    const sw = stage.clientWidth - pad * 2;
    const sh = stage.clientHeight - pad * 2;
    const scale = Math.min(sw / cw, sh / ch, 1.25);
    const tx = pad + (sw - cw * scale) / 2 - minX * scale;
    const ty = pad + (sh - ch * scale) / 2 - minY * scale;
    vp.style.transformOrigin = '0 0';
    vp.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${scale.toFixed(4)})`;
  };
}
"""


def main():
    if TMP_FRAMES.exists():
        shutil.rmtree(TMP_FRAMES)
    TMP_FRAMES.mkdir(parents=True, exist_ok=True)
    OUT_MP4.parent.mkdir(parents=True, exist_ok=True)

    frames = []
    rec_t0 = [None]

    def snap(page):
        now = time.perf_counter()
        if rec_t0[0] is None:
            rec_t0[0] = now
        ts = now - rec_t0[0]
        fp = TMP_FRAMES / f"f_{len(frames):05d}.png"
        page.screenshot(path=str(fp), type="png")
        frames.append((ts, fp))

    def hold(page, duration, interval=0.30):
        end = time.perf_counter() + duration
        while time.perf_counter() < end:
            snap(page)
            rem = end - time.perf_counter()
            if rem > 0:
                time.sleep(min(interval, rem))

    def inspect_click(page, step_num, css_sel, substr, badge, caption, color="#0284C7", hold_sec=2.0):
        rect = page.evaluate("""([sel, sub, num, col]) => {
            const btns = Array.from(document.querySelectorAll(sel));
            const b = btns.find(el => (el.textContent || '').toLowerCase().includes(sub.toLowerCase()));
            if (!b) return null;
            window.__tHighlightEl(b, `Click #${num} / 8`, col);
            const r = b.getBoundingClientRect();
            return {x: r.left + r.width/2, y: r.top + r.height/2, text: b.textContent.trim().replace(/\\s+/g, ' ')};
        }""", [css_sel, substr, step_num, color])
        if not rect:
            print(f"  [skip] Not found: {css_sel} ~ '{substr}'")
            return False
        page.evaluate("([i, b, t, c]) => window.__tSetStep(i, b, t, c)", [step_num, badge, caption, color])
        print(f"  [#{step_num}/8] {rect['text']}")
        snap(page)
        time.sleep(0.28)
        page.evaluate("([x, y]) => window.__tRippleXY(x, y)", [rect["x"], rect["y"]])
        snap(page)
        page.locator(css_sel, has_text=substr).first.click(force=True)
        page.evaluate("window.__tHighlightEl(null)")
        for _ in range(18):
            if page.evaluate("() => Boolean(document.querySelector('dialog[open]'))"):
                break
            time.sleep(0.12)
        time.sleep(0.28)
        page.evaluate("([b, t, c]) => window.__tInjectDialogBanner(b, t, c)", [badge, caption, color])
        hold(page, hold_sec, interval=0.35)
        page.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
        time.sleep(0.20)
        snap(page)
        return True

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1280, "height": 720},
            device_scale_factor=2.0,
        )
        page = context.new_page()
        page.goto(URL, wait_until="networkidle")
        time.sleep(1.2)
        page.evaluate(SETUP_JS)
        page.evaluate("document.body.classList.add('mm-fullscreen')")
        time.sleep(0.3)
        page.evaluate("window.__tFocusCards(['7-CHECK GATE', 'MODEL-READY EXPORT'])")
        time.sleep(0.35)

        print("Starting FAST-PACED 8-Item Numbered Provenance & Outputs Click-Tour!")
        page.evaluate(
            "([i, b, t, c]) => window.__tSetStep(i, b, t, c)",
            [0, "8-ITEM CLICK TOUR", "Inspecting 2 Perturbation Gene Sources + 6 Final Output Deliverables", "#0284C7"],
        )
        hold(page, 1.2, interval=0.35)

        inspect_click(page, 1, "button.canvas-gene-chip", "ADNP",
                      "#1 / 8 · ADNP SOURCE", "Paper PDF (Fig.1/2B/C) + Suppl. Fig.S9 + GEO GSM4219576 provenance", "#0D9488", hold_sec=1.6)
        inspect_click(page, 2, "button.canvas-gene-chip", "CHD8",
                      "#2 / 8 · CHD8 SOURCE", "Independent gene-level provenance (279 perturbed vs 263 NTC cells)", "#0D9488", hold_sec=1.35)
        inspect_click(page, 3, "button.canvas-file-btn", "lalli-receipt.json",
                      "#3 / 8 · ADMISSION RECEIPT", "lalli-receipt.json — 14/14 admitted + day-7 vs day-8 timing conflict logged", "#D97706", hold_sec=1.35)
        inspect_click(page, 4, "button.canvas-file-btn", "CTNND2_response.csv",
                      "#4 / 8 · RESPONSE CSV", "CTNND2_response.csv — 33,756-gene CP10K + log1p differential expression", "#D97706", hold_sec=1.35)
        inspect_click(page, 5, "button.canvas-file-btn", "records.json",
                      "#5 / 8 · RECORDS JSON", "records.json — interactive 14-gene schema & verified single-cell barcodes", "#0284C7", hold_sec=1.55)
        inspect_click(page, 6, "button.canvas-file-btn", "lalli-validation.json",
                      "#6 / 8 · SHA-256 AUDIT", "lalli-validation.json — 14/14 SHA-256 matched & 4-key whitelist verified", "#10B981", hold_sec=1.35)
        inspect_click(page, 7, "button.canvas-file-btn", "lalli-model-arrays.npz",
                      "#7 / 8 · MODEL .NPZ", "lalli-model-arrays.npz — 14×33,756 leak-free Input X / Target Y arrays", "#7C3AED", hold_sec=1.25)
        inspect_click(page, 8, "button.canvas-file-btn", "classroom_validate.py",
                      "#8 / 8 · VALIDATOR CODE", "classroom_validate.py — Python source enforcing 4-key anti-leakage guard", "#0284C7", hold_sec=1.40)

        page.evaluate(
            "([i, b, t, c]) => window.__tSetStep(i, b, t, c)",
            [9, "8 / 8 VERIFIED", "All 8 perturbation sources & final output files opened live — 100% auditable!", "#10B981"],
        )
        hold(page, 1.4, interval=0.35)

        final_ts = time.perf_counter() - rec_t0[0]
        context.close()
        browser.close()

    concat_file = TMP_FRAMES / "frames.txt"
    lines = []
    for i, (ts, fp) in enumerate(frames):
        next_ts = frames[i + 1][0] if i + 1 < len(frames) else final_ts
        dur = max(0.033, next_ts - ts)
        lines.append(f"file '{fp.as_posix()}'")
        lines.append(f"duration {dur:.4f}")
    lines.append(f"file '{frames[-1][1].as_posix()}'")
    concat_file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    ffmpeg = shutil.which("ffmpeg") or r"C:\msys64\mingw64\bin\ffmpeg.exe"
    cmd = [
        ffmpeg, "-y",
        "-f", "concat", "-safe", "0",
        "-i", str(concat_file),
        "-c:v", "libx264",
        "-crf", "12",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
        "-r", "30",
        "-movflags", "+faststart",
        str(OUT_MP4),
    ]
    print(f"Encoding {len(frames)} TRUE 2K PNG frames ({final_ts:.1f}s) -> 2K CRF 12 MP4...")
    subprocess.run(cmd, check=True)
    SUB_MP4.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT_MP4, SUB_MP4)
    shutil.rmtree(TMP_FRAMES, ignore_errors=True)
    print(f"Done! Saved snappy 2K 8-Item Tour MP4 ({OUT_MP4.stat().st_size / 1e6:.2f} MB, {final_ts:.1f}s):\n  - {OUT_MP4}\n  - {SUB_MP4}")


if __name__ == "__main__":
    main()
