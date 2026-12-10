const canvas = document.querySelector("[data-hero-particles]");

if (canvas) {
  const hero = canvas.closest(".hero");
  const context = canvas.getContext("2d", { alpha: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  const streams = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastFrame = 0;
  let pixelRatio = 1;
  let phase = 0;

  canvas.dataset.visual = "database-core";
  const random = (min, max) => min + Math.random() * (max - min);

  function resize() {
    const bounds = hero.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    streams.length = 0;
    for (let i = 0; i < 34; i += 1) {
      streams.push({ lane: i % 4, progress: Math.random(), speed: random(0.0015, 0.004), size: random(0.8, 1.8), direction: i % 2 ? 1 : -1 });
    }
    draw(0);
  }

  function databaseGeometry() {
    const mobile = width < 680;
    const scale = Math.min(1, height / 590);
    const x = width * (mobile ? 0.78 : 0.505) + (pointer.active ? (pointer.x - width / 2) * 0.012 : 0);
    const y = height * (mobile ? 0.56 : 0.49) + (pointer.active ? (pointer.y - height / 2) * 0.009 : 0);
    return { x, y, rx: (mobile ? 43 : 66) * scale, ry: (mobile ? 15 : 22) * scale, h: (mobile ? 88 : 126) * scale };
  }

  function strokePath(points, color, lineWidth = 1) {
    context.beginPath();
    points.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.stroke();
  }

  function drawDatabase(db, time) {
    const { x, y, rx, ry, h } = db;
    const tilt = pointer.active ? (pointer.x / Math.max(width, 1) - 0.5) * 0.12 : 0;
    context.save();
    context.translate(x, y);
    context.rotate(tilt);

    const halo = context.createRadialGradient(0, 0, ry, 0, 0, rx * 2.9);
    halo.addColorStop(0, "rgba(82, 169, 211, 0.15)");
    halo.addColorStop(0.55, "rgba(61, 135, 190, 0.055)");
    halo.addColorStop(1, "rgba(20, 65, 105, 0)");
    context.fillStyle = halo;
    context.beginPath();
    context.ellipse(0, 0, rx * 2.9, h * 1.12, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "rgba(108, 190, 225, 0.25)";
    context.lineWidth = 1;
    context.beginPath();
    context.ellipse(0, 0, rx * 1.72, ry * 1.8, 0, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = "rgba(131, 228, 196, 0.13)";
    context.beginPath();
    context.ellipse(0, 0, rx * 2.12, ry * 2.18, 0, time * 0.08, Math.PI * 1.58 + time * 0.08);
    context.stroke();

    const top = y - h / 2;
    const bottom = y + h / 2;
    const body = context.createLinearGradient(-rx, 0, rx, 0);
    body.addColorStop(0, "rgba(17, 48, 75, 0.8)");
    body.addColorStop(0.5, "rgba(24, 76, 105, 0.72)");
    body.addColorStop(1, "rgba(12, 35, 62, 0.88)");
    context.fillStyle = body;
    context.beginPath();
    context.moveTo(-rx, -h / 2);
    context.lineTo(-rx, h / 2);
    context.ellipse(0, h / 2, rx, ry, 0, Math.PI, 0, true);
    context.lineTo(rx, -h / 2);
    context.ellipse(0, -h / 2, rx, ry, 0, 0, Math.PI, true);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(115, 198, 229, 0.66)";
    context.lineWidth = 1.15;
    context.beginPath();
    context.moveTo(-rx, -h / 2);
    context.lineTo(-rx, h / 2);
    context.ellipse(0, h / 2, rx, ry, 0, Math.PI, 0, true);
    context.lineTo(rx, -h / 2);
    context.stroke();

    for (let layer = 0; layer < 3; layer += 1) {
      const layerY = -h / 2 + 9 + layer * (h - 18) / 2;
      context.beginPath();
      context.ellipse(0, layerY, rx, ry, 0, 0, Math.PI * 2);
      context.strokeStyle = layer === 1 ? "rgba(131, 228, 196, 0.4)" : "rgba(115, 198, 229, 0.32)";
      context.lineWidth = layer === 1 ? 1.2 : 0.8;
      context.stroke();
    }

    const topGlow = context.createLinearGradient(0, top - ry, 0, top + ry);
    topGlow.addColorStop(0, "rgba(107, 199, 231, 0.45)");
    topGlow.addColorStop(1, "rgba(28, 83, 115, 0.12)");
    context.fillStyle = topGlow;
    context.beginPath();
    context.ellipse(0, top, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(164, 229, 239, 0.8)";
    context.lineWidth = 1.25;
    context.stroke();

    context.fillStyle = "rgba(220, 245, 249, 0.9)";
    context.font = "500 8px ui-monospace, monospace";
    context.textAlign = "center";
    context.fillText("AJDBLIB", 0, -2);
    context.fillStyle = "rgba(131, 228, 196, 0.9)";
    context.font = "500 7px ui-monospace, monospace";
    context.fillText("CORE DATABASE", 0, 10);
    context.restore();
  }

  function draw(timestamp) {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    const time = timestamp * 0.001;
    if (pointer.active && !reducedMotion.matches) {
      pointer.x += (pointer.targetX - pointer.x) * 0.1;
      pointer.y += (pointer.targetY - pointer.y) * 0.1;
    }
    if (!reducedMotion.matches) phase += 0.006;

    const db = databaseGeometry();
    const { x, y, rx, ry, h } = db;
    const glow = context.createRadialGradient(x, y, 0, x, y, Math.max(rx * 3.5, 150));
    glow.addColorStop(0, "rgba(67, 151, 201, 0.12)");
    glow.addColorStop(1, "rgba(8, 16, 32, 0)");
    context.fillStyle = glow;
    context.fillRect(x - 200, y - 200, 400, 400);

    const orbitRadiusX = rx * 2.25;
    const orbitRadiusY = h * 0.9;
    context.save();
    context.translate(x, y);
    context.strokeStyle = "rgba(108, 178, 213, 0.17)";
    context.lineWidth = 0.8;
    for (let ring = 0; ring < 2; ring += 1) {
      context.beginPath();
      context.ellipse(0, 0, orbitRadiusX + ring * 18, orbitRadiusY + ring * 11, -0.08, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();

    const satellites = [
      { x: x - orbitRadiusX, y: y - orbitRadiusY * 0.38, label: "SQL" },
      { x: x + orbitRadiusX * 0.82, y: y - orbitRadiusY * 0.55, label: "ADO.NET" },
      { x: x - orbitRadiusX * 0.92, y: y + orbitRadiusY * 0.72, label: "ROWS" },
      { x: x + orbitRadiusX * 0.9, y: y + orbitRadiusY * 0.62, label: "JSON" },
    ];

    satellites.forEach((node, index) => {
      const pulse = 0.65 + Math.sin(time * 1.5 + index) * 0.18;
      const startX = node.x;
      const startY = node.y;
      const endX = x + (node.x < x ? -rx * 0.78 : rx * 0.78);
      const endY = y + (node.y < y ? -h * 0.26 : h * 0.26);
      context.beginPath();
      context.moveTo(startX, startY);
      context.bezierCurveTo(startX + (x - startX) * 0.42, startY, endX + (x - startX) * 0.15, endY, endX, endY);
      context.strokeStyle = "rgba(106, 181, 214, 0.26)";
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.arc(startX, startY, 3.2, 0, Math.PI * 2);
      context.fillStyle = "rgba(131, 228, 196, " + pulse.toFixed(3) + ")";
      context.fill();
      context.beginPath();
      context.arc(startX, startY, 7, 0, Math.PI * 2);
      context.strokeStyle = "rgba(131, 228, 196, 0.18)";
      context.stroke();
      context.fillStyle = "rgba(166, 193, 218, 0.7)";
      context.font = "9px ui-monospace, monospace";
      context.textAlign = "center";
      context.fillText(node.label, startX, startY + 17);
    });

    if (!reducedMotion.matches) {
      for (const stream of streams) {
        stream.progress += stream.speed * stream.direction;
        if (stream.progress > 1 || stream.progress < 0) stream.direction *= -1;
      }
    }
    streams.forEach((stream) => {
      const node = satellites[stream.lane];
      const t = Math.max(0, Math.min(1, stream.progress));
      const sx = node.x;
      const sy = node.y;
      const ex = x + (node.x < x ? -rx * 0.78 : rx * 0.78);
      const ey = y + (node.y < y ? -h * 0.26 : h * 0.26);
      const c1x = sx + (x - sx) * 0.42;
      const c1y = sy;
      const c2x = ex + (x - sx) * 0.15;
      const c2y = ey;
      const mt = 1 - t;
      const px = mt * mt * mt * sx + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * ex;
      const py = mt * mt * mt * sy + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * ey;
      context.beginPath();
      context.arc(px, py, stream.size, 0, Math.PI * 2);
      context.fillStyle = "rgba(151, 226, 224, 0.9)";
      context.shadowColor = "rgba(96, 202, 222, 0.8)";
      context.shadowBlur = 8;
      context.fill();
      context.shadowBlur = 0;
    });

    drawDatabase(db, time);

    if (pointer.active) {
      const dx = pointer.x - x;
      const dy = pointer.y - y;
      const distance = Math.hypot(dx, dy);
      if (distance < 240) {
        context.beginPath();
        context.arc(x, y, Math.max(rx * 1.9, 120), 0, Math.PI * 2);
        context.strokeStyle = "rgba(131, 228, 196, " + ((1 - distance / 240) * 0.16).toFixed(3) + ")";
        context.lineWidth = 1;
        context.stroke();
      }
      context.beginPath();
      context.arc(pointer.x, pointer.y, 2, 0, Math.PI * 2);
      context.fillStyle = "rgba(184, 239, 222, 0.85)";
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