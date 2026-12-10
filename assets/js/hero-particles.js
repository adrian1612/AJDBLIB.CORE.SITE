const canvas = document.querySelector("[data-hero-particles]");

if (canvas) {
  const hero = canvas.closest(".hero");
  const context = canvas.getContext("2d", { alpha: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: -1000, y: -1000, active: false };
  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  let lastFrame = 0;

  function createParticles() {
    const count = Math.max(24, Math.min(82, Math.round((width * height) / 12500)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      radius: Math.random() * 1.25 + 0.55,
    }));
  }

  function resize() {
    const bounds = hero.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    createParticles();
    draw();
  }

  function draw() {
    if (!context) return;
    context.clearRect(0, 0, width, height);

    for (const particle of particles) {
      if (!reducedMotion.matches) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < -8) particle.x = width + 8;
        if (particle.x > width + 8) particle.x = -8;
        if (particle.y < -8) particle.y = height + 8;
        if (particle.y > height + 8) particle.y = -8;
      }

      let distanceToPointer = Infinity;
      if (pointer.active) {
        const dx = pointer.x - particle.x;
        const dy = pointer.y - particle.y;
        distanceToPointer = Math.hypot(dx, dy);
        if (!reducedMotion.matches && distanceToPointer < 150 && distanceToPointer > 1) {
          const force = (1 - distanceToPointer / 150) * 0.012;
          particle.x += dx * force;
          particle.y += dy * force;
        }
      }

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = distanceToPointer < 150 ? "rgba(131,228,196,.9)" : "rgba(145,186,255,.56)";
      context.fill();
    }

    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const a = particles[i];
        const b = particles[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > 112) continue;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.strokeStyle = "rgba(131,228,196," + ((1 - distance / 112) * 0.2).toFixed(3) + ")";
        context.lineWidth = 0.7;
        context.stroke();
      }
    }

    if (pointer.active) {
      for (const particle of particles) {
        const distance = Math.hypot(pointer.x - particle.x, pointer.y - particle.y);
        if (distance > 150) continue;
        context.beginPath();
        context.moveTo(pointer.x, pointer.y);
        context.lineTo(particle.x, particle.y);
        context.strokeStyle = "rgba(131,228,196," + ((1 - distance / 150) * 0.28).toFixed(3) + ")";
        context.lineWidth = 0.85;
        context.stroke();
      }
    }
  }

  function animate(timestamp) {
    if (document.hidden) {
      frame = 0;
      return;
    }
    if (timestamp - lastFrame >= 30) {
      draw();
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
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.active = true;
    if (reducedMotion.matches) draw();
  }, { passive: true });

  hero.addEventListener("pointerleave", () => {
    pointer.active = false;
    if (reducedMotion.matches) draw();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAnimation();
    else startAnimation();
  });

  reducedMotion.addEventListener?.("change", () => {
    if (reducedMotion.matches) {
      stopAnimation();
      draw();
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
