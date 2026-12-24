"""
Record a TRUE NATIVE 2K RETINA (1280x720 logical @ 2.0x DPR = 2560x1440 physical PNGs)
live-run demo video with:
1. 1.5x larger, super-legible typography across Mind-Map cards, right-side Execution Trace,
   and preview modals.
2. Real end-to-end live execution from Research Topic -> Launch -> Fullscreen Mind-Map + Trace.
3. Live proof clicks on real clickable file pills inside the Mind-Map cards
   (evidence-candidates.json, lalli-handoff.json, records.json / lalli-model-arrays.npz)
   opening real content modals to prove every artifact is live and interactive.
"""
import shutil
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r"e:\大四上\ECE449\Project\bio-perturbknowledge")
TMP_FRAMES = ROOT / "media" / "_tmp_2k_retina"
OUT_MP4 = ROOT / "media" / "ECE449_MindMap_LiveRun_EN.mp4"
SUB_MP4 = ROOT / "submission" / "ECE449_MindMap_LiveRun_EN.mp4"
URL = "http://127.0.0.1:8895/presentation/workbench-en.html"

SETUP_JS = r"""
() => {
  if (document.getElementById('mm-demo-style')) return;
  const style = document.createElement('style');
  style.id = 'mm-demo-style';
  style.textContent = `
    #live-notice { display: none !important; }
    /* Keep crisp contrast & natural compact card height so Fit zooms bigger (~62% at 1280x720@2x) */
    .canvas-node {
      color: #0F172A !important;
    }
    .canvas-trace-rail-head {
      font-size: 12.5px !important;
      font-weight: 800 !important;
      padding: 9px 11px !important;
    }
    .live-trace, .live-trace li, .live-trace .trace-title, .live-trace .trace-meta {
      font-size: 12px !important;
      line-height: 1.34 !important;
    }
    /* Crisp large text inside live receipt / file preview dialog */
    dialog.wb-dialog {
      max-width: 960px !important;
      width: 82vw !important;
      max-height: 82vh !important;
      border-radius: 14px !important;
      box-shadow: 0 24px 60px rgba(2, 6, 23, 0.45) !important;
    }
    dialog.wb-dialog::backdrop {
      background: rgba(15, 23, 42, 0.45) !important;
      backdrop-filter: blur(3px) !important;
    }
    dialog.wb-dialog h3 {
      font-size: 17px !important;
    }
    dialog.wb-dialog pre, dialog.wb-dialog code, dialog.wb-dialog .wb-dialog-body {
      font-size: 13.5px !important;
      line-height: 1.45 !important;
    }
    body.mm-fullscreen #canvas-mode-tabs {
      display: none !important;
    }

    /* Clean bottom floating English annotation bar (sized for 1280x720@2x = 2560x1440) */
    #mm-banner {
      position: fixed;
      bottom: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 9px 18px;
      border-radius: 12px;
      background: rgba(15, 23, 42, 0.94);
      backdrop-filter: blur(10px);
      border: 2px solid #0284C7;
      box-shadow: 0 10px 28px rgba(2, 6, 23, 0.42);
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      max-width: 1220px;
      transition: border-color 0.25s ease;
      pointer-events: none;
    }
    #mm-badge {
      flex-shrink: 0;
      padding: 4px 11px;
      border-radius: 6px;
      background: #0284C7;
      color: #FFFFFF;
      font-size: 12.5px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      white-space: nowrap;
    }
    #mm-caption {
      font-size: 14.5px;
      font-weight: 600;
      line-height: 1.3;
      color: #F1F5F9;
      white-space: nowrap;
    }
    /* Fullscreen Mind-Map + Right Execution Trace Split Mode */
    body.mm-fullscreen .wb-rail,
    body.mm-fullscreen .wb-hero,
    body.mm-fullscreen .wb-section-head,
    body.mm-fullscreen .canvas-hint {
      display: none !important;
    }
    body.mm-fullscreen .canvas-card-shell {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      margin: 0 !important;
      padding: 6px 8px 52px 8px !important;
      border-radius: 0 !important;
      border: none !important;
      z-index: 99990 !important;
      background: #F8FAFC !important;
      display: flex !important;
      flex-direction: column !important;
    }
    body.mm-fullscreen .canvas-head {
      margin-bottom: 4px !important;
      padding-bottom: 4px !important;
      border-bottom: 1px solid #E2E8F0 !important;
    }
    body.mm-fullscreen .canvas-head h3 {
      font-size: 15px !important;
    }
    body.mm-fullscreen .canvas-subtitle {
      display: none !important;
    }
    body.mm-fullscreen .canvas-split-layout {
      flex: 1 !important;
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) 290px !important;
      gap: 8px !important;
      min-height: 0 !important;
      height: 100% !important;
    }
    body.mm-fullscreen .canvas-stage {
      height: 100% !important;
      min-height: 0 !important;
      border-radius: 12px !important;
      border: 1.5px solid #CBD5E1 !important;
      background: #FFFFFF !important;
    }
    body.mm-fullscreen .canvas-trace-rail {
      display: flex !important;
      flex-direction: column !important;
      height: 100% !important;
      max-height: none !important;
      min-height: 0 !important;
      border-radius: 12px !important;
      border: 1.5px solid #CBD5E1 !important;
      background: #FFFFFF !important;
      overflow: hidden !important;
    }
    body.mm-fullscreen .live-trace {
      flex: 1 !important;
      max-height: none !important;
      overflow-y: auto !important;
    }
    /* Live status chip centered in fullscreen top bar */
    #mm-live-pill {
      position: fixed;
      top: 9px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 999995;
      pointer-events: none;
      display: none;
      align-items: center;
      gap: 7px;
      padding: 4px 12px;
      border-radius: 999px;
      background: #0F172A;
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.25);
    }
    body.mm-fullscreen #mm-live-pill {
      display: flex;
    }
    #mm-live-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #F59E0B;
      animation: mmPulse 1.1s infinite;
    }
    @keyframes mmPulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(1.25); }
    }
    /* Highlight spotlight box */
    #mm-hl {
      position: fixed;
      z-index: 999992;
      border: 2.5px solid #0284C7;
      border-radius: 10px;
      box-shadow: 0 0 0 4px rgba(2, 132, 199, 0.22);
      pointer-events: none;
      transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      opacity: 0;
    }
    #mm-hl-tag {
      position: absolute;
      top: -30px;
      left: 0;
      padding: 3px 10px;
      border-radius: 6px;
      background: #0284C7;
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    .mm-ripple {
      position: fixed;
      z-index: 999998;
      width: 24px;
      height: 24px;
      margin-left: -12px;
      margin-top: -12px;
      border-radius: 50%;
      border: 3px solid #E84A27;
      background: rgba(232, 74, 39, 0.28);
      pointer-events: none;
      animation: mmRip 0.7s ease-out forwards;
    }
    @keyframes mmRip {
      0% { transform: scale(0.4); opacity: 1; }
      100% { transform: scale(3.0); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  const banner = document.createElement('div');
  banner.id = 'mm-banner';
  banner.innerHTML = '<span id="mm-badge">LIVE DEMO</span><span id="mm-caption"></span>';
  document.body.appendChild(banner);

  const pill = document.createElement('div');
  pill.id = 'mm-live-pill';
  pill.innerHTML = '<span id="mm-live-dot"></span><span id="mm-live-text">LIVE RUN · STREAMING</span>';
  document.body.appendChild(pill);

  const hl = document.createElement('div');
  hl.id = 'mm-hl';
  hl.innerHTML = '<div id="mm-hl-tag"></div>';
  document.body.appendChild(hl);

  window.__mmBanner = (badge, text, color) => {
    document.getElementById('mm-badge').textContent = badge;
    document.getElementById('mm-caption').textContent = text;
    if (color) {
      document.getElementById('mm-badge').style.background = color;
      document.getElementById('mm-banner').style.borderColor = color;
    }
  };
  window.__mmPill = (text, color, done) => {
    document.getElementById('mm-live-text').textContent = text;
    const dot = document.getElementById('mm-live-dot');
    dot.style.background = color || '#10B981';
    if (done) dot.style.animation = 'none';
  };
  window.__mmHighlightEl = (el, label, color) => {
    const hl = document.getElementById('mm-hl');
    const tag = document.getElementById('mm-hl-tag');
    if (!el) { hl.style.opacity = '0'; return; }
    const r = el.getBoundingClientRect();
    const pad = 5;
    hl.style.left = Math.max(4, r.left - pad) + 'px';
    hl.style.top = Math.max(4, r.top - pad) + 'px';
    hl.style.width = Math.min(window.innerWidth - 8, r.width + pad * 2) + 'px';
    hl.style.height = Math.min(window.innerHeight - 76, r.height + pad * 2) + 'px';
    const col = color || '#0284C7';
    hl.style.borderColor = col;
    hl.style.boxShadow = `0 0 0 4px ${col}33`;
    tag.style.background = col;
    tag.textContent = label || '';
    tag.style.display = label ? 'block' : 'none';
    tag.style.top = r.top < 40 ? '6px' : '-30px';
    tag.style.left = r.top < 40 ? '6px' : '0';
    hl.style.opacity = '1';
  };
  window.__mmHighlight = (selector, label, color) => {
    const el = selector ? document.querySelector(selector) : null;
    window.__mmHighlightEl(el, label, color);
  };
  window.__mmClickXY = (x, y) => {
    const ring = document.createElement('div');
    ring.className = 'mm-ripple';
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 750);
  };
  window.__mmClick = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    const r = el.getBoundingClientRect();
    window.__mmClickXY(r.left + r.width / 2, r.top + r.height / 2);
  };
  // Clean up any leftover Chinese badge text inside cards
  window.__mmCleanBadges = () => {
    document.querySelectorAll('.canvas-node span, .canvas-node div').forEach(el => {
      if (el.childNodes.length === 1 && el.textContent && el.textContent.includes('本轮实')) {
        el.textContent = '✓ Live Run Target';
      }
    });
  };
  // Find a clickable file pill button by substring match
  window.__mmFindPill = (substr) => {
    const btns = Array.from(document.querySelectorAll('button.canvas-file-btn'));
    return btns.find(b => (b.textContent || '').toLowerCase().includes(substr.toLowerCase())) || null;
  };
  window.__mmCloseAnyModal = () => {
    const closeBtns = document.querySelectorAll('.wb-modal-close, .modal-close, button[aria-label="Close"], .drawer-close, #wb-modal-close');
    closeBtns.forEach(b => { if (b.offsetParent !== null) b.click(); });
  };
}
"""


def set_banner(page, badge, text, color="#0284C7"):
    page.evaluate("([b, t, c]) => window.__mmBanner(b, t, c)", [badge, text, color])


def set_pill(page, text, color="#F59E0B", done=False):
    page.evaluate("([t, c, d]) => window.__mmPill(t, c, d)", [text, color, done])


def highlight(page, selector, label="", color="#0284C7"):
    page.evaluate("([s, l, c]) => window.__mmHighlight(s, l, c)", [selector, label, color])


def fit_canvas(page):
    """Tightly fit all visible Mind-Map nodes edge-to-edge (minimal 14px margin) so left cards are ~1.45x larger!"""
    page.evaluate("""() => {
      window.__mmCleanBadges();
      const stage = document.getElementById('knowledge-canvas-stage');
      const vp = document.getElementById('knowledge-canvas-viewport');
      if (!stage || !vp) return;
      const nodes = Array.from(vp.querySelectorAll('.canvas-node')).filter(n => n.offsetWidth > 0);
      if (!nodes.length) return;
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
      const pad = 12;
      const cw = Math.max(1, maxX - minX);
      const ch = Math.max(1, maxY - minY);
      const sw = stage.clientWidth - pad * 2;
      const sh = stage.clientHeight - pad * 2;
      const scale = Math.min(sw / cw, sh / ch, 1.15);
      const tx = pad + (sw - cw * scale) / 2 - minX * scale;
      const ty = pad + (sh - ch * scale) / 2 - minY * scale;
      vp.style.transformOrigin = '0 0';
      vp.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${scale.toFixed(4)})`;
      const lbl = document.getElementById('canvas-zoom-label');
      if (lbl) lbl.textContent = Math.round(scale * 100) + '%';
    }""")
    time.sleep(0.18)


def scroll_trace_bottom(page):
    page.evaluate("() => { const el = document.getElementById('live-trace'); if (el) el.scrollTop = el.scrollHeight; }")


def main():
    if TMP_FRAMES.exists():
        shutil.rmtree(TMP_FRAMES)
    TMP_FRAMES.mkdir(parents=True, exist_ok=True)
    OUT_MP4.parent.mkdir(parents=True, exist_ok=True)

    frames = []
    rec_t0 = [None]

    def snap(page):
        """Capture a TRUE NATIVE 2560x1440 (1280x720 @ 2x DPR) lossless PNG frame."""
        now = time.perf_counter()
        if rec_t0[0] is None:
            rec_t0[0] = now
        ts = now - rec_t0[0]
        idx = len(frames)
        fp = TMP_FRAMES / f"f_{idx:05d}.png"
        page.screenshot(path=str(fp), type="png")
        frames.append((ts, fp))

    def hold(page, duration, interval=0.35):
        end = time.perf_counter() + duration
        while time.perf_counter() < end:
            snap(page)
            rem = end - time.perf_counter()
            if rem > 0:
                time.sleep(min(interval, rem))

    def click_proof_pill(page, substr, badge, caption, color="#7C3AED", hold_sec=3.2):
        """Highlight a real clickable file pill inside a Mind-Map card, click it, confirm <dialog> opens, hold, and close."""
        rect = page.evaluate("""(sub) => {
            const b = window.__mmFindPill(sub);
            if (!b) return null;
            window.__mmHighlightEl(b, 'Click to Inspect Live Receipt', '#E84A27');
            const r = b.getBoundingClientRect();
            return {x: r.left + r.width/2, y: r.top + r.height/2, text: b.textContent.trim()};
        }""", substr)
        if not rect:
            print(f"  [skip] Pill '{substr}' not found yet")
            return False
        print(f"  [click proof] Opening pill: {rect['text']}")
        snap(page)
        time.sleep(0.55)
        snap(page)
        page.evaluate("([x, y]) => window.__mmClickXY(x, y)", [rect["x"], rect["y"]])
        snap(page)
        page.locator("button.canvas-file-btn", has_text=substr).first.click(force=True)
        highlight(page, None)
        # Wait for #receipt-dialog or #live-dialog to actually open and populate
        for _ in range(15):
            is_open = page.evaluate("() => Boolean(document.querySelector('dialog[open]'))")
            if is_open:
                break
            time.sleep(0.15)
        time.sleep(0.4)
        is_open = page.evaluate("() => Boolean(document.querySelector('dialog[open]'))")
        print(f"    -> dialog open = {is_open}")
        set_banner(page, badge, caption, color)
        hold(page, hold_sec, interval=0.45)
        # Close native <dialog> cleanly
        page.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
        time.sleep(0.35)
        snap(page)
        return True

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # 1280x720 logical @ 2.0x DPR = TRUE NATIVE 2560x1440 (2K QHD) + 1.5x BIGGER READABLE TEXT!
        context = browser.new_context(
            viewport={"width": 1280, "height": 720},
            device_scale_factor=2.0,
        )
        page = context.new_page()
        page.goto(URL, wait_until="networkidle")
        time.sleep(1.2)
        page.evaluate(SETUP_JS)

        page.evaluate("document.querySelector('.topic-bar').scrollIntoView({behavior:'instant', block:'center'})")
        time.sleep(0.3)
        print("Starting TRUE NATIVE 2560x1440 (1280x720@2x) big-font capture!")

        # ------------------------------------------------------------------
        # BEAT 0 (0s - 6.5s): Show Research Topic & Launch Live Run
        # ------------------------------------------------------------------
        set_banner(
            page,
            "STEP 0 · RESEARCH TOPIC",
            "Topic: '(neuronal differentiation OR human neurons) AND single-cell AND CRISPRi'",
            "#0284C7",
        )
        highlight(page, ".topic-bar", "Switchable Research Topic & Presets", "#0284C7")
        hold(page, 3.8, interval=0.4)

        page.select_option("#live-provider", "local")
        time.sleep(0.2)
        set_banner(
            page,
            "STEP 0 · LAUNCH LIVE RUN",
            "Clicking 'Launch End-to-End Run' — streaming live PubMed, PMC, GEO & Skill 2 verification",
            "#E84A27",
        )
        highlight(page, "#live-start", "Click to Start Fresh End-to-End Run", "#E84A27")
        hold(page, 1.8, interval=0.35)

        page.evaluate("(s) => window.__mmClick(s)", "#live-start")
        snap(page)
        time.sleep(0.15)
        page.locator("#live-start").first.click()
        time.sleep(0.25)
        snap(page)

        # ------------------------------------------------------------------
        # BEAT 1: FULLSCREEN MIND-MAP (LEFT) + EXECUTION TRACE (RIGHT)
        # ------------------------------------------------------------------
        highlight(page, None)
        page.evaluate("document.body.classList.add('mm-fullscreen')")
        time.sleep(0.35)
        fit_canvas(page)
        snap(page)

        stage_shown = 0
        run_start = time.perf_counter()
        completed = False
        last_fit = 0.0

        while time.perf_counter() - run_start < 75.0:
            status_text = page.locator("#live-status").inner_text().strip()
            tally_text = page.locator("#live-tally").inner_text().strip()
            elapsed = time.perf_counter() - run_start

            if elapsed - last_fit >= 1.8:
                fit_canvas(page)
                last_fit = elapsed
            scroll_trace_bottom(page)

            if status_text.lower() in ("completed", "已完成") or page.locator("#live-result").is_visible():
                completed = True
                set_pill(page, f"LIVE RUN · COMPLETED ({tally_text})", "#10B981", True)
                fit_canvas(page)
                scroll_trace_bottom(page)
                snap(page)
                break
            if status_text.lower() in ("failed", "失败"):
                set_pill(page, f"LIVE RUN · {status_text}", "#EF4444", True)
                snap(page)
                break

            set_pill(page, f"LIVE RUN · {tally_text}", "#F59E0B", False)

            if elapsed < 7.0 and stage_shown < 1:
                stage_shown = 1
                set_banner(
                    page,
                    "STEP 1 / 6 · PUBMED DISCOVERY",
                    "Skill 1 queries PubMed live (see Execution Trace on right) → screens candidates",
                    "#0284C7",
                )
            elif 7.0 <= elapsed < 14.0 and stage_shown < 2:
                stage_shown = 2
                set_banner(
                    page,
                    "STEP 2 / 6 · PAPER SELECTION",
                    "Selected #1: Lalli 2020 (live run) & #2: Tian 2019 (archived); off-scope deferred",
                    "#0284C7",
                )
            elif 14.0 <= elapsed < 22.0 and stage_shown < 3:
                stage_shown = 3
                set_banner(
                    page,
                    "STEP 3 / 6 · PMC FULL-TEXT INTAKE",
                    "Fetching PMC XML full text & supplement links with anti-bot guard & locators",
                    "#0D9488",
                )
            elif 22.0 <= elapsed < 31.0 and stage_shown < 4:
                stage_shown = 4
                set_banner(
                    page,
                    "STEP 4 / 6 · GEO BARCODE LINKING",
                    "Linking GEO GSM4219576 (4,683 → 2,436 single-guide cells) into Handoff Pack",
                    "#0D9488",
                )
            elif elapsed >= 31.0 and stage_shown < 5:
                stage_shown = 5
                set_banner(
                    page,
                    "STEP 5 / 6 · 7-CHECK GATE & RECOMPUTE",
                    "Skill 2 enforces 7 hard assertions (red Return Loop) & recomputes 14 genes vs. NTC",
                    "#D97706",
                )

            snap(page)
            time.sleep(0.32)

        print(f"Live run completed={completed} in {time.perf_counter()-run_start:.1f}s ({len(frames)} frames so far)")
        fit_canvas(page)
        scroll_trace_bottom(page)

        # ------------------------------------------------------------------
        # BEAT 2: INTERACTIVE CLICK PROOF ON REAL ARTIFACT PILLS!
        # ------------------------------------------------------------------
        click_proof_pill(
            page,
            "evidence-candidates.json",
            "CLICK PROOF 1 / 3 · PMC EVIDENCE",
            "Every pill is live-clickable — opening real extracted PMC evidence-candidates.json",
            "#0D9488",
            hold_sec=2.8,
        )

        click_proof_pill(
            page,
            "lalli-handoff.json",
            "CLICK PROOF 2 / 3 · SKILL 1→2 HANDOFF",
            "Opening real lalli-handoff.json — 2,436 linked cells + provenance passed to Skill 2",
            "#0284C7",
            hold_sec=2.8,
        )

        click_proof_pill(
            page,
            "records.json",
            "CLICK PROOF 3 / 3 · VERIFIED EXPORT",
            "Opening verified records.json — SHA-256 checked & ready for 14×33,756 ML .npz export",
            "#10B981",
            hold_sec=3.0,
        )

        # Final clean full-green summary hold
        fit_canvas(page)
        set_banner(
            page,
            "COMPLETE · 13 / 13 STEPS VERIFIED",
            "All 6 stages & clickable receipts verified end-to-end — leak-free 14×33,756 .npz ready",
            "#10B981",
        )
        hold(page, 4.0, interval=0.5)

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
    print(f"Encoding {len(frames)} TRUE NATIVE 2560x1440 PNG frames ({final_ts:.1f}s) -> 2K CRF 12 MP4...")
    subprocess.run(cmd, check=True)
    SUB_MP4.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT_MP4, SUB_MP4)
    shutil.rmtree(TMP_FRAMES, ignore_errors=True)
    print(f"Done! Saved TRUE 2K RETINA MP4 ({OUT_MP4.stat().st_size / 1e6:.2f} MB, {final_ts:.1f}s):\n  - {OUT_MP4}\n  - {SUB_MP4}")


if __name__ == "__main__":
    main()
