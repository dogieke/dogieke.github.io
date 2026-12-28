/* ============================================================================
   Single Wind-Bent Lombardy Poplar (Populus nigra 'Italica')
   - Stands along the left horizon beside the terminal portfolio canvas
   - Cantilever wind-bending physics (bend ∝ h^2) + upward gust wave + leaf flutter
   - 4x4 Ordered Bayer pixel dithering (image-rendering: pixelated)
   - Syncs automatically with Light (#fcfbf9) and Nord Dark (#2e3440) themes
   ============================================================================ */
(function () {
  const WIND_STORAGE_KEY = "enze-portfolio-wind";

  function initPoplar() {
    const canvas = document.getElementById("poplar-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const W = 360;
    const H = 225;
    canvas.width = W;
    canvas.height = H;

    const shadeBuf = document.createElement("canvas");
    shadeBuf.width = W;
    shadeBuf.height = H;
    const sctx = shadeBuf.getContext("2d", { willReadFrequently: true });

    const BAYER4 = [
       0 / 16,  8 / 16,  2 / 16, 10 / 16,
      12 / 16,  4 / 16, 14 / 16,  6 / 16,
       3 / 16, 11 / 16,  1 / 16,  9 / 16,
      15 / 16,  7 / 16, 13 / 16,  5 / 16
    ];

    // Deterministic PRNG for consistent sculptural silhouette
    let seed = 7331;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Build ONE tall, slender, flame-shaped Lombardy poplar
    function createPoplar(cfg) {
      const tufts = [];
      const steps = cfg.tuftCount;
      for (let i = 0; i < steps; i++) {
        // u = 0 at ground, u = 1 at spire tip; foliage begins cleanly above lower trunk
        const u = 0.08 + (i / (steps - 1)) * 0.92;
        const env =
          u < 0.24
            ? 0.42 + 0.58 * Math.sin(((u - 0.08) / 0.16) * (Math.PI / 2))
            : Math.pow(Math.max(0.04, 1 - (u - 0.24) / 0.78), 0.72);

        const halfW = cfg.crownW * env;
        const clusterN = u > 0.86 ? 2 : 3;
        for (let j = 0; j < clusterN; j++) {
          const side = (j / (clusterN - 1) - 0.5) * 2 + (rand() - 0.5) * 0.5;
          tufts.push({
            u,
            offsetX: side * halfW * (0.45 + rand() * 0.62),
            rx: (2.1 + rand() * 2.5) * (0.48 + 0.52 * env) * cfg.scale,
            ry: (4.8 + rand() * 5.2) * (0.55 + 0.45 * env) * cfg.scale,
            tilt: side * 0.13 + (rand() - 0.5) * 0.15,
            phase: rand() * Math.PI * 2,
            quiverFreq: 1.4 + rand() * 1.5,
            sunExposure: side > -0.15 ? 0.68 + rand() * 0.32 : 0.14 + rand() * 0.24,
            density: 0.48 + rand() * 0.42
          });
        }
      }

      // Slender ascending side-shoot (characteristic fastigiate poplar secondary spire)
      for (let i = 0; i < 24; i++) {
        const u = 0.28 + (i / 23) * 0.46;
        const localU = (u - 0.28) / 0.46;
        const env = Math.sin(localU * Math.PI * 0.88 + 0.15);
        tufts.push({
          u,
          offsetX: cfg.crownW * (0.52 + localU * 0.72) + (rand() - 0.5) * 3.0,
          rx: (1.7 + rand() * 2.0) * cfg.scale,
          ry: (4.0 + rand() * 4.2) * cfg.scale,
          tilt: 0.22 + (rand() - 0.5) * 0.1,
          phase: rand() * Math.PI * 2,
          quiverFreq: 1.7 + rand() * 1.4,
          sunExposure: 0.88,
          density: 0.54 + rand() * 0.34
        });
      }

      return Object.assign({}, cfg, { tufts });
    }

    const poplar = createPoplar({
      baseX: W * 0.125,
      baseY: H * 1.02,
      height: H * 0.96,
      crownW: 12.2,
      scale: 0.98,
      leanBase: 16.5,
      swayAmp: 7.8,
      phase: 0.0,
      tuftCount: 66
    });

    // Subtle mouse-driven passing breeze
    let gustVelocity = 0;
    let lastX = 0;
    window.addEventListener(
      "mousemove",
      function (e) {
        const dx = Math.abs(e.clientX - lastX);
        lastX = e.clientX;
        gustVelocity = Math.min(1.5, gustVelocity + dx * 0.0045);
      },
      { passive: true }
    );

    // Wind state with prefers-reduced-motion respect + persisted preference
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let windOn = !prefersReduced;
    try {
      const savedWind = localStorage.getItem(WIND_STORAGE_KEY);
      if (savedWind === "off") windOn = false;
      if (savedWind === "on") windOn = true;
    } catch (_) {}

    const windBtn = document.getElementById("wind-toggle");
    function syncWindBtn() {
      if (windBtn) windBtn.textContent = windOn ? "[w] wind: on" : "[w] wind: still";
    }
    function toggleWind() {
      windOn = !windOn;
      try {
        localStorage.setItem(WIND_STORAGE_KEY, windOn ? "on" : "off");
      } catch (_) {}
      syncWindBtn();
      if (!windOn) render(simT);
    }
    syncWindBtn();
    if (windBtn) windBtn.addEventListener("click", toggleWind);

    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "w") toggleWind();
    });

    let simT = 1.15;
    let lastTs = 0;
    const FRAME_MS = 64; // ~15.5fps

    function spineX(p, u, t) {
      const steadyWind =
        Math.sin(t * 0.72 + p.phase) * 0.65 +
        Math.sin(t * 1.58 + p.phase * 1.4) * 0.35 +
        gustVelocity * 0.85;
      const ripple = Math.sin(t * 2.15 - u * 4.2 + p.phase) * 1.8 * u * u;
      const bend = (p.leanBase + steadyWind * p.swayAmp) * Math.pow(u, 2.05) + ripple;
      return p.baseX + bend;
    }

    function render(t) {
      const isDark = document.documentElement.getAttribute("data-theme") === "nord";

      sctx.clearRect(0, 0, W, H);
      sctx.save();
      sctx.filter = "blur(1.15px)";

      // 1. Slender rooted trunk curving gently upward into the wind
      sctx.strokeStyle = "rgba(235, 30, 0, 0.94)";
      sctx.lineCap = "round";
      for (let seg = 0; seg < 10; seg++) {
        const u0 = seg * 0.09;
        const u1 = (seg + 1) * 0.09;
        sctx.lineWidth = Math.max(0.85, (3.5 - u0 * 2.6) * poplar.scale);
        sctx.beginPath();
        sctx.moveTo(spineX(poplar, u0, t), poplar.baseY - u0 * poplar.height);
        sctx.lineTo(spineX(poplar, u1, t), poplar.baseY - u1 * poplar.height);
        sctx.stroke();
      }

      // 2. Dense ascending fastigiate foliage tufts
      for (let i = 0; i < poplar.tufts.length; i++) {
        const tf = poplar.tufts[i];
        const sx = spineX(poplar, tf.u, t);
        const y = poplar.baseY - tf.u * poplar.height;
        const flutter = Math.sin(t * tf.quiverFreq + tf.phase) * (0.9 + tf.u * 1.4);
        const x = sx + tf.offsetX + flutter;
        const slopeBend = (poplar.leanBase + poplar.swayAmp * 0.45) * 0.011 * tf.u;
        const rot = tf.tilt + slopeBend + Math.sin(t * 2.0 + tf.phase) * 0.07;

        const rVal = Math.round(255 * tf.density);
        const gVal = Math.round(255 * tf.sunExposure);
        sctx.fillStyle = "rgba(" + rVal + "," + gVal + ",0,0.74)";

        sctx.save();
        sctx.translate(x, y);
        sctx.rotate(rot);
        sctx.beginPath();
        sctx.moveTo(0, -tf.ry);
        sctx.quadraticCurveTo(tf.rx * 1.25, -tf.ry * 0.15, 0, tf.ry * 0.85);
        sctx.quadraticCurveTo(-tf.rx * 1.25, -tf.ry * 0.15, 0, -tf.ry);
        sctx.fill();
        sctx.restore();
      }
      sctx.restore();

      // 3. 4x4 Ordered Bayer dithering + sunlit windward edge highlight
      const src = sctx.getImageData(0, 0, W, H).data;
      const out = ctx.createImageData(W, H);
      const dst = out.data;

      for (let y = 0; y < H; y++) {
        const row = y * W;
        const by = (y & 3) << 2;
        for (let x = 0; x < W; x++) {
          const idx = (row + x) << 2;
          const a = src[idx + 3] / 255;
          if (a < 0.03) continue;

          const density = (src[idx] / 255) * a;
          const sun = (src[idx + 1] / 255) * a;
          const threshold = BAYER4[by + (x & 3)];

          const rIdx = (row + Math.min(W - 1, x + 1)) << 2;
          const uIdx = (Math.max(0, y - 1) * W + x) << 2;
          const edgeDiff =
            Math.max(0, a - src[rIdx + 3] / 255) +
            Math.max(0, a - src[uIdx + 3] / 255);

          if (!isDark) {
            // Light theme (#fcfbf9): sunlit poplar chartreuse-gold rim + sage/pine body
            if (edgeDiff > 0.045 && sun + edgeDiff * 1.4 > threshold * 0.85) {
              dst[idx] = 148;
              dst[idx + 1] = 168;
              dst[idx + 2] = 68;
              dst[idx + 3] = 96;
            } else if (density > threshold * 0.82 + 0.14) {
              dst[idx] = 32;
              dst[idx + 1] = 76;
              dst[idx + 2] = 56;
              dst[idx + 3] = 74;
            } else if (density > threshold * 0.55 + 0.04) {
              dst[idx] = 84;
              dst[idx + 1] = 126;
              dst[idx + 2] = 78;
              dst[idx + 3] = 62;
            }
          } else {
            // Nord Dark theme (#2e3440): moonlit Nord frost & aurora-green poplar
            if (edgeDiff > 0.045 && sun + edgeDiff * 1.3 > threshold * 0.85) {
              dst[idx] = 163;
              dst[idx + 1] = 190;
              dst[idx + 2] = 140;
              dst[idx + 3] = 68;
            } else if (density > threshold * 0.82 + 0.14) {
              dst[idx] = 136;
              dst[idx + 1] = 192;
              dst[idx + 2] = 208;
              dst[idx + 3] = 54;
            } else if (density > threshold * 0.55 + 0.04) {
              dst[idx] = 143;
              dst[idx + 1] = 188;
              dst[idx + 2] = 187;
              dst[idx + 3] = 44;
            }
          }
        }
      }

      ctx.putImageData(out, 0, 0);
    }

    function tick(ts) {
      requestAnimationFrame(tick);
      if (document.hidden || !windOn) return;
      if (ts - lastTs < FRAME_MS) return;
      const dt = Math.min(0.12, (ts - lastTs) / 1000 || 0.05);
      lastTs = ts;
      gustVelocity *= 0.93;
      simT += dt * (1.0 + gustVelocity * 0.8);
      render(simT);
    }

    // Re-render immediately when tui.js toggles data-theme="nord"
    new MutationObserver(function () {
      render(simT);
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });

    render(simT);
    requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPoplar);
  } else {
    initPoplar();
  }
})();
