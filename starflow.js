/* Starflow Canvas — 3-layer reactive starfield with scroll velocity & glowing pointer trails */
(() => {
  "use strict";

  const PALETTE = {
    void: "#070A16",
    indigo: "#11172E",
    gold: "243, 213, 141",     // #F3D58D
    lavender: "183, 166, 246", // #B7A6F6
    white: "245, 246, 250"     // #F5F6FA
  };

  function initStarflow(canvasId = "starflowCanvas") {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return { setReducedMotion() {} };
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return { setReducedMotion() {} };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let trails = [];
    let rafId = null;
    let reducedMotion = false;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let pointerX = -999;
    let pointerY = -999;
    let pointerVX = 0;
    let pointerVY = 0;
    let lastPointerTime = 0;
    let tick = 0;

    function buildStars() {
      const area = Math.max(1, width * height);
      const baseCount = Math.min(220, Math.max(75, Math.round(area / 6200)));
      const layerSpecs = [
        { layer: 0, ratio: 0.50, speed: 0.08, parallax: 0.06, minR: 0.6, maxR: 1.25, alpha: 0.42 },
        { layer: 1, ratio: 0.34, speed: 0.18, parallax: 0.16, minR: 1.0, maxR: 1.9, alpha: 0.66 },
        { layer: 2, ratio: 0.16, speed: 0.34, parallax: 0.30, minR: 1.4, maxR: 2.6, alpha: 0.88 }
      ];

      stars = [];
      for (const spec of layerSpecs) {
        const count = Math.round(baseCount * spec.ratio);
        for (let i = 0; i < count; i++) {
          const tintRoll = Math.random();
          const rgb =
            tintRoll < 0.42 ? PALETTE.gold : tintRoll < 0.76 ? PALETTE.lavender : PALETTE.white;
          stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: spec.minR + Math.random() * (spec.maxR - spec.minR),
            baseAlpha: spec.alpha * (0.55 + Math.random() * 0.45),
            twinklePhase: Math.random() * Math.PI * 2,
            twinkleSpeed: 0.008 + Math.random() * 0.02,
            speed: spec.speed,
            parallax: spec.parallax,
            layer: spec.layer,
            rgb
          });
        }
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      if (reducedMotion) drawFrame(true);
    }

    function spawnTrail(x, y, vx, vy) {
      if (reducedMotion) return;
      const speed = Math.hypot(vx, vy);
      const count = speed > 14 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        if (trails.length > 68) trails.shift();
        trails.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.5 - vx * 0.04,
          vy: (Math.random() - 0.5) * 0.5 - vy * 0.04,
          r: 1.8 + Math.random() * 3.0,
          life: 1,
          decay: 0.022 + Math.random() * 0.018,
          rgb: Math.random() < 0.55 ? PALETTE.gold : PALETTE.lavender
        });
      }
    }

    function drawBackdrop() {
      ctx.fillStyle = PALETTE.void;
      ctx.fillRect(0, 0, width, height);

      // Subtle Cosmic Indigo aurora washes
      const g1 = ctx.createRadialGradient(
        width * 0.5,
        height * 0.06,
        0,
        width * 0.5,
        height * 0.06,
        Math.max(width, height) * 0.68
      );
      g1.addColorStop(0, "rgba(25, 29, 64, 0.92)");
      g1.addColorStop(0.52, "rgba(17, 23, 46, 0.55)");
      g1.addColorStop(1, "rgba(7, 10, 22, 0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(
        width * 0.84,
        height * 0.24,
        0,
        width * 0.84,
        height * 0.24,
        Math.max(width, height) * 0.42
      );
      g2.addColorStop(0, "rgba(183, 166, 246, 0.08)");
      g2.addColorStop(1, "rgba(7, 10, 22, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      const g3 = ctx.createRadialGradient(
        width * 0.16,
        height * 0.72,
        0,
        width * 0.16,
        height * 0.72,
        Math.max(width, height) * 0.36
      );
      g3.addColorStop(0, "rgba(243, 213, 141, 0.06)");
      g3.addColorStop(1, "rgba(7, 10, 22, 0)");
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, width, height);
    }

    function drawFrame(isStatic = false) {
      drawBackdrop();
      tick += isStatic ? 0 : 1;

      const curScroll = window.scrollY;
      const rawDelta = curScroll - lastScrollY;
      lastScrollY = curScroll;
      if (!isStatic) {
        scrollVelocity = scrollVelocity * 0.84 + Math.max(-42, Math.min(42, rawDelta)) * 0.16;
      } else {
        scrollVelocity = 0;
      }

      const pointerActive = !isStatic && Date.now() - lastPointerTime < 2200;

      for (const s of stars) {
        if (!isStatic) {
          s.y += s.speed - scrollVelocity * s.parallax;
          if (s.y > height + 8) s.y = -6;
          if (s.y < -8) s.y = height + 6;
          if (s.x > width + 8) s.x = -6;
          if (s.x < -8) s.x = width + 6;
        }

        const twinkle = isStatic
          ? 0.85
          : 0.62 + 0.38 * Math.sin(tick * s.twinkleSpeed + s.twinklePhase);
        const alpha = Math.min(1, s.baseAlpha * twinkle);

        // Gentle streak on fast scroll for mid & foreground layers
        const streak = !isStatic ? Math.abs(scrollVelocity) * s.parallax * 1.15 : 0;

        if (streak > 1.4 && s.layer > 0) {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x, s.y + (scrollVelocity >= 0 ? streak : -streak));
          ctx.strokeStyle = `rgba(${s.rgb}, ${alpha * 0.72})`;
          ctx.lineWidth = s.r * 0.9;
          ctx.lineCap = "round";
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.rgb}, ${alpha})`;
          ctx.fill();
        }

        // Subtle soft glow on brighter foreground stars
        if (s.layer === 2 && alpha > 0.62) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.rgb}, ${alpha * 0.14})`;
          ctx.fill();
        }
      }

      // Soft aura around active pointer/touch
      if (pointerActive && pointerX >= 0) {
        const aura = ctx.createRadialGradient(pointerX, pointerY, 0, pointerX, pointerY, 92);
        aura.addColorStop(0, "rgba(243, 213, 141, 0.10)");
        aura.addColorStop(0.45, "rgba(183, 166, 246, 0.05)");
        aura.addColorStop(1, "rgba(7, 10, 22, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(pointerX, pointerY, 92, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing trails
      if (!isStatic && trails.length) {
        for (let i = trails.length - 1; i >= 0; i--) {
          const p = trails[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.decay;
          if (p.life <= 0) {
            trails.splice(i, 1);
            continue;
          }
          const rad = p.r * (0.4 + p.life * 0.9);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 2.4);
          grad.addColorStop(0, `rgba(${p.rgb}, ${p.life * 0.55})`);
          grad.addColorStop(1, `rgba(${p.rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function loop() {
      if (reducedMotion || document.hidden) {
        rafId = null;
        return;
      }
      drawFrame(false);
      rafId = requestAnimationFrame(loop);
    }

    function startLoop() {
      if (!rafId && !reducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function handlePointer(x, y) {
      const now = Date.now();
      if (pointerX >= 0 && now - lastPointerTime < 120) {
        pointerVX = x - pointerX;
        pointerVY = y - pointerY;
      } else {
        pointerVX = 0;
        pointerVY = 0;
      }
      pointerX = x;
      pointerY = y;
      lastPointerTime = now;
      if (Math.hypot(pointerVX, pointerVY) > 1.2) {
        spawnTrail(x, y, pointerVX, pointerVY);
      }
    }

    window.addEventListener("pointermove", (e) => handlePointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches && e.touches[0]) {
          handlePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else startLoop();
    });

    function setReducedMotion(value) {
      reducedMotion = Boolean(value);
      trails = [];
      scrollVelocity = 0;
      if (reducedMotion) {
        stopLoop();
        drawFrame(true);
      } else {
        startLoop();
      }
    }

    resize();
    startLoop();
    return { setReducedMotion };
  }

  window.Starflow = { init: initStarflow };
})();
