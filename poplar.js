/* ============================================================================
   Single Lombardy Poplar (Populus nigra 'Italica') — Gentle Breeze Edition
   - Stands quietly to the left of the portfolio directory
   - 260x440 fine 4x4 Ordered Bayer dithering, gentle natural leaf green
   - Anchored trunk + ascending secondary branch + inner twigs (no floating tufts)
   - Gentle breeze by default (respects prefers-reduced-motion); press [w] to pause
   - Syncs automatically with Light (#fcfbf9) and Nord Dark (#2e3440) themes
   ============================================================================ */
(function () {
  const WIND_STORAGE_KEY = "enze-portfolio-wind-v3";

  function initPoplar() {
    const canvas = document.getElementById("poplar-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const W = 260;
    const H = 440;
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

    let seed = 7331;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    const scale = 1.82;
    const crownW = 20.5;
    const tufts = [];

    // Main crown foliage anchored close to trunk & inner ascending twigs
    const tuftCount = 96;
    for (let i = 0; i < tuftCount; i++) {
      const u = 0.08 + (i / (tuftCount - 1)) * 0.90;
      const env =
        u < 0.24
          ? 0.42 + 0.58 * Math.sin(((u - 0.08) / 0.16) * (Math.PI / 2))
          : Math.pow(Math.max(0.05, 1 - (u - 0.24) / 0.77), 0.76);
      const halfW = crownW * env;
      const clusterN = u > 0.84 ? 2 : 3;
      for (let j = 0; j < clusterN; j++) {
        const side = (j / (clusterN - 1) - 0.5) * 2 + (rand() - 0.5) * 0.34;
        const spread = 0.28 + rand() * 0.52;
        tufts.push({
          branch: "main",
          u,
          offsetX: side * halfW * spread,
          rx: (2.2 + rand() * 2.3) * (0.50 + 0.50 * env) * scale,
          ry: (5.0 + rand() * 4.8) * (0.55 + 0.45 * env) * scale,
          tilt: side * 0.11 + (rand() - 0.5) * 0.10,
          phase: rand() * Math.PI * 2,
          quiverFreq: 0.85 + rand() * 0.75,
          sunExposure: side > -0.15 ? 0.68 + rand() * 0.32 : 0.15 + rand() * 0.24,
          density: 0.56 + rand() * 0.38
        });
      }
    }

    // Secondary ascending spire anchored directly along side-limb curve
    const sideN = 34;
    for (let i = 0; i < sideN; i++) {
      const localU = i / (sideN - 1);
      const u = 0.24 + localU * 0.48;
      const branchEnv = Math.sin(localU * Math.PI * 0.85 + 0.18);
      tufts.push({
        branch: "side",
        u,
        localU,
        offsetX: (rand() - 0.5) * 1.5 * scale,
        rx: (1.8 + rand() * 1.8) * (0.48 + 0.52 * branchEnv) * scale,
        ry: (4.2 + rand() * 3.8) * (0.52 + 0.48 * branchEnv) * scale,
        tilt: 0.20 + (rand() - 0.5) * 0.08,
        phase: rand() * Math.PI * 2,
        quiverFreq: 0.95 + rand() * 0.75,
        sunExposure: 0.86,
        density: 0.58 + rand() * 0.34
      });
    }

    const poplar = {
      baseX: W * 0.36,
      baseY: H * 1.01,
      height: H * 0.95,
      crownW,
      scale,
      leanBase: 26.0,
      swayAmp: 5.2,
      rippleAmp: 0.55,
      tufts
    };

    // Gentle breeze by default (respects prefers-reduced-motion); [w] toggles pause
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let windOn = !prefersReducedMotion;
    try {
      const savedWind = localStorage.getItem(WIND_STORAGE_KEY);
      if (savedWind === "off") windOn = false;
      else if (savedWind === "on") windOn = true;
    } catch (_) {}

    let simT = 1.25;
    let lastTs = 0;
    let rafId = 0;
    const FRAME_MS = 78;

    function spineX(u, t) {
      const steady = Math.sin(t * 0.34) * 0.65 + Math.sin(t * 0.74) * 0.35;
      const ripple = Math.sin(t * 1.05 - u * 3.8) * poplar.rippleAmp * poplar.scale * u * u;
      return poplar.baseX + (poplar.leanBase + steady * poplar.swayAmp) * Math.pow(u, 2.05) + ripple;
    }

    function sideBranchX(u, localU, t) {
      return spineX(u, t) + poplar.crownW * (0.14 + Math.pow(localU, 0.82) * 0.88);
    }

    function render(t) {
      const isDark = document.documentElement.getAttribute("data-theme") === "nord";

      sctx.clearRect(0, 0, W, H);
      sctx.save();
      sctx.filter = "blur(1.85px)";
      sctx.strokeStyle = "rgba(230, 35, 0, 0.94)";
      sctx.lineCap = "round";

      // 1. Main trunk up to u = 0.96
      for (let seg = 0; seg < 12; seg++) {
        const u0 = (seg / 12) * 0.96;
        const u1 = ((seg + 1) / 12) * 0.96;
        sctx.lineWidth = Math.max(0.9, (3.2 - u0 * 2.4) * poplar.scale);
        sctx.beginPath();
        sctx.moveTo(spineX(u0, t), poplar.baseY - u0 * poplar.height);
        sctx.lineTo(spineX(u1, t), poplar.baseY - u1 * poplar.height);
        sctx.stroke();
      }

      // 2. Ascending secondary limb + inner structural twigs
      sctx.strokeStyle = "rgba(215, 45, 0, 0.86)";
      for (let seg = 0; seg < 7; seg++) {
        const l0 = seg / 7;
        const l1 = (seg + 1) / 7;
        const u0 = 0.22 + l0 * 0.48;
        const u1 = 0.22 + l1 * 0.48;
        sctx.lineWidth = Math.max(0.75, (1.85 - l0 * 1.15) * poplar.scale);
        sctx.beginPath();
        sctx.moveTo(
          seg === 0 ? spineX(u0, t) : sideBranchX(u0, l0, t),
          poplar.baseY - u0 * poplar.height
        );
        sctx.lineTo(sideBranchX(u1, l1, t), poplar.baseY - u1 * poplar.height);
        sctx.stroke();
      }

      const twigUs = [0.18, 0.30, 0.42, 0.54, 0.66, 0.78];
      sctx.strokeStyle = "rgba(195, 50, 0, 0.68)";
      for (let k = 0; k < twigUs.length; k++) {
        const uBase = twigUs[k];
        const uTip = Math.min(0.95, uBase + 0.11);
        const dir = k % 2 === 0 ? -1 : 1;
        const env = Math.pow(Math.max(0.15, 1 - (uBase - 0.22) / 0.78), 0.76);
        sctx.lineWidth = 0.85 * poplar.scale;
        sctx.beginPath();
        sctx.moveTo(spineX(uBase, t), poplar.baseY - uBase * poplar.height);
        sctx.lineTo(
          spineX(uTip, t) + dir * poplar.crownW * 0.48 * env,
          poplar.baseY - uTip * poplar.height
        );
        sctx.stroke();
      }

      // 3. Anchored foliage tufts
      for (let i = 0; i < poplar.tufts.length; i++) {
        const tf = poplar.tufts[i];
        const y = poplar.baseY - tf.u * poplar.height;
        const anchorX =
          tf.branch === "side"
            ? sideBranchX(tf.u, tf.localU, t)
            : spineX(tf.u, t);
        const flutter = Math.sin(t * tf.quiverFreq + tf.phase) * (0.18 + tf.u * 0.32) * poplar.scale;
        const x = anchorX + tf.offsetX + flutter;
        const rot = tf.tilt + 0.16 * tf.u + Math.sin(t * 0.9 + tf.phase) * 0.035;

        sctx.fillStyle =
          "rgba(" +
          Math.round(255 * tf.density) +
          "," +
          Math.round(255 * tf.sunExposure) +
          ",0,0.78)";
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

      // 4. 4x4 Ordered Bayer dithering with quiet natural poplar green
      const src = sctx.getImageData(0, 0, W, H).data;
      const out = ctx.createImageData(W, H);
      const dst = out.data;

      for (let y = 0; y < H; y++) {
        const row = y * W;
        const by = (y & 3) << 2;
        for (let x = 0; x < W; x++) {
          const idx = (row + x) << 2;
          const a = src[idx + 3] / 255;
          if (a < 0.035) continue;

          const dens = (src[idx] / 255) * a;
          const sun = (src[idx + 1] / 255) * a;
          const th = BAYER4[by + (x & 3)];

          const rIdx = (row + Math.min(W - 1, x + 1)) << 2;
          const uIdx = (Math.max(0, y - 1) * W + x) << 2;
          const edge =
            Math.max(0, a - src[rIdx + 3] / 255) +
            Math.max(0, a - src[uIdx + 3] / 255);

          if (!isDark) {
            if (edge > 0.04 && sun + edge * 1.25 > th * 0.86) {
              dst[idx] = 138;
              dst[idx + 1] = 164;
              dst[idx + 2] = 96;
              dst[idx + 3] = 66;
            } else if (dens > th * 0.84 + 0.15) {
              dst[idx] = 56;
              dst[idx + 1] = 102;
              dst[idx + 2] = 76;
              dst[idx + 3] = 60;
            } else if (dens > th * 0.56 + 0.06) {
              dst[idx] = 102;
              dst[idx + 1] = 138;
              dst[idx + 2] = 98;
              dst[idx + 3] = 44;
            }
          } else {
            if (edge > 0.045 && sun + edge * 1.25 > th * 0.86) {
              dst[idx] = 163;
              dst[idx + 1] = 190;
              dst[idx + 2] = 140;
              dst[idx + 3] = 52;
            } else if (dens > th * 0.84 + 0.15) {
              dst[idx] = 126;
              dst[idx + 1] = 174;
              dst[idx + 2] = 156;
              dst[idx + 3] = 44;
            } else if (dens > th * 0.56 + 0.06) {
              dst[idx] = 143;
              dst[idx + 1] = 188;
              dst[idx + 2] = 187;
              dst[idx + 3] = 32;
            }
          }
        }
      }

      ctx.putImageData(out, 0, 0);
    }

    function tick(ts) {
      if (!windOn) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;
      if (ts - lastTs < FRAME_MS) return;
      const dt = Math.min(0.12, (ts - lastTs) / 1000 || 0.05);
      lastTs = ts;
      simT += dt * 0.72;
      render(simT);
    }

    function toggleWind() {
      windOn = !windOn;
      try {
        localStorage.setItem(WIND_STORAGE_KEY, windOn ? "on" : "off");
      } catch (_) {}
      if (windOn && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!windOn) {
        render(simT);
      }
    }

    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "w") toggleWind();
    });

    new MutationObserver(function () {
      render(simT);
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });

    render(simT);
    if (windOn) rafId = requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPoplar);
  } else {
    initPoplar();
  }
})();
