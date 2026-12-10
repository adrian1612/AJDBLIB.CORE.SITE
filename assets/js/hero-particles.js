const canvas = document.querySelector("[data-hero-particles]");

if (canvas) {
  const hero = canvas.closest(".hero");
  const context = canvas.getContext("2d", { alpha: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  let lastFrame = 0;
  let pixelRatio = 1;

  const random = (min, max) => min + Math.random() * (max - min);

  function createParticles() {
    const count = Math.max(42, Math.min(104, Math.round((width * height) / 9800)));
    particles = Array.from({ length: count }, (_, index) => {
      const depth = random(0.35, 1);
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        originX: 0,
        originY: 0,
        vx: random(-0.12, 0.12) * depth,
        vy: random(-0.12, 0.12) * depth,
        depth,
        radius: random(0.55, 1.45) * depth,
        phase: random(0, Math.PI * 2),
        pulse: random(0.7, 1.35),
        hue: index % 5 === 0 ? "mint" : "blue",
      };
    });
  }

  function resize() {
    const bounds = hero.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    createParticles();
    draw(0);
  }

  function draw(timestamp) {
    if (!context) return;
    context.clearRect(0, 0, width, height);

    const pointerX = pointer.x;
    const pointerY = pointer.y;
    const glow = context.createRadialGradient(
      pointer.active ? pointerX : width * 0.72,
      pointer.active ? pointerY : height * 0.38,
      0,
      pointer.active ? pointerX : width * 0.72,
      pointer.active ? pointerY : height * 0.38,
      Math.max(width, height) * 0.42
    );
    glow.addColorStop(0, "rgba(75, 139, 205, 0.075)");
    glow.addColorStop(0.48, "rgba(70, 128, 183, 0.025)");
    glow.addColorStop(1, "rgba(8, 16, 32, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    if (pointer.active && !reducedMotion.matches) {
      pointer.x += (pointer.targetX - pointer.x) * 0.12;
      pointer.y += (pointer.targetY - pointer.y) * 0.12;
    }

    const time = timestamp * 0.001;
    for (const particle of particles) {
      if (!reducedMotion.matches) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.phase += 0.012 * particle.pulse;
        if (particle.x < -12) particle.x = width + 12;
        if (particle.x > width + 12) particle.x = -12;
        if (particle.y < -12) particle.y = height + 12;
        if (particle.y > height + 12) particle.y = -12;
      }

      if (pointer.active) {
        const dx = pointer.x - particle.x;
        const dy = pointer.y - particle.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 190 && distance > 0.1 && !reducedMotion.matches) {
          const influence = (1 - distance / 190) * (0.018 + particle.depth * 0.018);
          particle.x += dx * influence;
          particle.y += dy * influence;
        }
      }

      const shimmer = 0.72 + Math.sin(time * particle.pulse + particle.phase) * 0.18;
      const radius = particle.radius * (1 + Math.sin(time * particle.pulse + particle.phase) * 0.16);
      context.beginPath();
      context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      context.fillStyle = particle.hue === "mint"
        ? "rgba(131, 228, 196, " + (shimmer * 0.82).toFixed(3) + ")"
        : "rgba(145, 186, 255, " + (shimmer * 0.68).toFixed(3) + ")";
      context.fill();

      if (particle.depth > 0.78) {
        context.beginPath();
        context.arc(particle.x, particle.y, radius * 3.8, 0, Math.PI * 2);
        context.fillStyle = "rgba(131, 228, 196, " + (shimmer * 0.035).toFixed(3) + ")";
        context.fill();
      }
    }

    const maxLinkDistance = Math.min(148, Math.max(104, width * 0.105));
    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j += 1) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.hypot(dx, dy);
        if (distance > maxLinkDistance) continue;
        const depth = (a.depth + b.depth) * 0.5;
        const opacity = (1 - distance / maxLinkDistance) * 0.19 * depth;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.strokeStyle = "rgba(117, 177, 221, " + opacity.toFixed(3) + ")";
        context.lineWidth = 0.45 + depth * 0.35;
        context.stroke();
      }
    }

    if (pointer.active) {
      const cursorGlow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 172);
      cursorGlow.addColorStop(0, "rgba(131, 228, 196, 0.09)");
      cursorGlow.addColorStop(0.5, "rgba(131, 228, 196, 0.025)");
      cursorGlow.addColorStop(1, "rgba(131, 228, 196, 0)");
      context.fillStyle = cursorGlow;
      context.fillRect(pointer.x - 172, pointer.y - 172, 344, 344);

      for (const particle of particles) {
        const distance = Math.hypot(pointer.x - particle.x, pointer.y - particle.y);
        if (distance > 174) continue;
        const alpha = (1 - distance / 174) * 0.32;
        context.beginPath();
        context.moveTo(pointer.x, pointer.y);
        context.lineTo(particle.x, particle.y);
        context.strokeStyle = "rgba(131, 228, 196, " + alpha.toFixed(3) + ")";
        context.lineWidth = 0.6;
        context.stroke();
      }
      context.beginPath();
      context.arc(pointer.x, pointer.y, 2.1, 0, Math.PI * 2);
      context.fillStyle = "rgba(184, 239, 222, 0.9)";
      context.fill();
    }
  }

  function animate(timestamp) {
    if (document.hidden) {
      frame = 0;
      return;
    }
    if (timestamp - lastFrame >= 1000 / 45) {
      draw(timestamp);
      lastFrame = timestamp;
    }
    frame = window.requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (reducedMotion.matches || frame || document.hidden) return;
    frame = window.requestAnimationFrame(animate);
  }

  function stopAnimation() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const bounds = hero.getBoundingClientRect();
    pointer.targetX = event.clientX - bounds.left;
    pointer.targetY = event.clientY - bounds.top;
    if (!pointer.active) {
      pointer.x = pointer.targetX;
      pointer.y = pointer.targetY;
    }
    pointer.active = true;
    if (reducedMotion.matches) draw(0);
  }, { passive: true });

  hero.addEventListener("pointerleave", () => {
    pointer.active = false;
    if (reducedMotion.matches) draw(0);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAnimation();
    else startAnimation();
  });

  reducedMotion.addEventListener?.("change", () => {
    if (reducedMotion.matches) {
      stopAnimation();
      draw(0);
    } else {
      startAnimation();
    }
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(hero);
  } else {
    window.addEventListener("resize", resize, { passive: true });
  }

  resize();
  startAnimation();
}