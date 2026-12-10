const canvas = document.querySelector("[data-hero-particles]");

if (canvas) {
  const hero = canvas.closest(".hero");
  const context = canvas.getContext("2d", { alpha: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastFrame = 0;
  let pixelRatio = 1;
  let scanPosition = 0.5;
  let scanDirection = 1;
  let scanBoost = 1;
  let scanPulse = 0;
  let time = 0;

  canvas.dataset.visual = "database-mri-scan";

  function geometry() {
    const mobile = width < 680;
    const scale = Math.min(1, height / 540);
    // Keep the scanner in the open left-side hero space on desktop; the code
    // window occupies the right column and has an opaque surface.
    const x = width * (mobile ? 0.77 : 0.29);
    const y = height * (mobile ? 0.51 : 0.46);
    const desktopScale = mobile ? 1 : 0.92;
    return {
      x: x + (pointer.active ? (pointer.x - width / 2) * 0.012 : 0),
      y: y + (pointer.active ? (pointer.y - height / 2) * 0.009 : 0),
      rx: (mobile ? 37 : 66) * scale * desktopScale,
      ry: (mobile ? 12 : 21) * scale * desktopScale,
      bodyHeight: (mobile ? 132 : 224) * scale * desktopScale,
    };
  }

  function resize() {
    const bounds = hero.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw(0);
  }

  function roundedRect(x, y, w, h, radius) {
    context.beginPath();
    context.roundRect(x, y, w, h, radius);
  }

  function drawScanner(db, timestamp) {
    const { x, y, rx, ry, bodyHeight } = db;
    const top = y - bodyHeight / 2;
    const bottom = y + bodyHeight / 2;
    const scanY = top + scanPosition * bodyHeight;
    const scanThickness = Math.max(10, bodyHeight * 0.075);
    const mobile = width < 680;

    context.save();
    context.translate(x, y);
    const tilt = pointer.active ? (pointer.x / Math.max(width, 1) - 0.5) * 0.075 : 0;
    context.rotate(tilt);

    // MRI-style gantry: a pair of translucent rings surrounding the data core.
    const gantryGlow = context.createRadialGradient(0, 0, rx, 0, 0, rx * 2.7);
    gantryGlow.addColorStop(0, "rgba(68, 174, 219, 0.08)");
    gantryGlow.addColorStop(0.72, "rgba(57, 139, 194, 0.035)");
    gantryGlow.addColorStop(1, "rgba(20, 60, 100, 0)");
    context.fillStyle = gantryGlow;
    context.beginPath();
    context.ellipse(0, 0, rx * 2.35, bodyHeight * 0.76, 0, 0, Math.PI * 2);
    context.fill();

    for (const ring of [-1, 1]) {
      context.beginPath();
      context.ellipse(ring * rx * 0.88, 0, rx * 0.32, bodyHeight * 0.68, 0, 0, Math.PI * 2);
      context.strokeStyle = "rgba(116, 198, 231, 0.22)";
      context.lineWidth = mobile ? 2 : 3;
      context.stroke();
    }

    // Transparent database housing.
    const shell = context.createLinearGradient(-rx, 0, rx, 0);
    shell.addColorStop(0, "rgba(15, 48, 77, 0.48)");
    shell.addColorStop(0.5, "rgba(31, 92, 126, 0.23)");
    shell.addColorStop(1, "rgba(12, 37, 67, 0.5)");
    context.fillStyle = shell;
    context.beginPath();
    context.moveTo(-rx, -bodyHeight / 2);
    context.lineTo(-rx, bodyHeight / 2);
    context.ellipse(0, bodyHeight / 2, rx, ry, 0, Math.PI, 0, true);
    context.lineTo(rx, -bodyHeight / 2);
    context.ellipse(0, -bodyHeight / 2, rx, ry, 0, 0, Math.PI, true);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(125, 210, 239, 0.65)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-rx, -bodyHeight / 2);
    context.lineTo(-rx, bodyHeight / 2);
    context.ellipse(0, bodyHeight / 2, rx, ry, 0, Math.PI, 0, true);
    context.moveTo(rx, -bodyHeight / 2);
    context.lineTo(rx, bodyHeight / 2);
    context.ellipse(0, -bodyHeight / 2, rx, ry, 0, 0, Math.PI, true);
    context.stroke();

    // Internal table layers and fine schema grid.
    for (let layer = 0; layer < 5; layer += 1) {
      const layerY = -bodyHeight * 0.38 + layer * bodyHeight * 0.19;
      context.beginPath();
      context.ellipse(0, layerY, rx * 0.91, ry * 0.82, 0, 0, Math.PI * 2);
      context.strokeStyle = "rgba(113, 205, 229, 0.3)";
      context.lineWidth = 0.8;
      context.stroke();
      if (layer < 4) {
        context.beginPath();
        context.moveTo(-rx * 0.72, layerY + bodyHeight * 0.095);
        context.lineTo(rx * 0.72, layerY + bodyHeight * 0.095);
        context.strokeStyle = "rgba(118, 184, 218, 0.12)";
        context.stroke();
      }
    }

    for (let column = -2; column <= 2; column += 1) {
      context.beginPath();
      context.moveTo(column * rx * 0.28, -bodyHeight * 0.36);
      context.lineTo(column * rx * 0.28, bodyHeight * 0.36);
      context.strokeStyle = "rgba(125, 202, 229, 0.13)";
      context.lineWidth = 0.65;
      context.stroke();
    }

    // The scan plane lights only the cross-section currently being examined.
    context.save();
    context.beginPath();
    context.rect(-rx * 1.08, scanY - scanThickness / 2 - y, rx * 2.16, scanThickness);
    context.clip();
    const sliceGlow = context.createLinearGradient(0, scanY - scanThickness / 2 - y, 0, scanY + scanThickness / 2 - y);
    sliceGlow.addColorStop(0, "rgba(89, 192, 236, 0)");
    sliceGlow.addColorStop(0.5, "rgba(102, 224, 241, " + (0.22 + scanPulse * 0.18).toFixed(3) + ")");
    sliceGlow.addColorStop(1, "rgba(89, 192, 236, 0)");
    context.fillStyle = sliceGlow;
    context.fillRect(-rx * 1.1, scanY - scanThickness / 2 - y, rx * 2.2, scanThickness);
    context.strokeStyle = "rgba(133, 245, 241, 0.92)";
    context.lineWidth = 1.2 + scanPulse * 0.5;
    context.beginPath();
    context.ellipse(0, scanY - y, rx * 0.99, ry * 0.96, 0, 0, Math.PI * 2);
    context.stroke();
    for (let dot = -3; dot <= 3; dot += 1) {
      context.beginPath();
      context.arc(dot * rx * 0.2, scanY - y, 1.2 + (dot === 0 ? scanPulse : 0), 0, Math.PI * 2);
      context.fillStyle = "rgba(197, 255, 248, 0.95)";
      context.fill();
    }
    context.restore();

    // Scanning head and luminous beam, moving from top to bottom.
    context.restore();
    const beam = context.createLinearGradient(0, scanY - scanThickness * 1.8, 0, scanY + scanThickness * 1.8);
    beam.addColorStop(0, "rgba(97, 210, 239, 0)");
    beam.addColorStop(0.42, "rgba(97, 210, 239, 0.06)");
    beam.addColorStop(0.5, "rgba(146, 250, 245, 0.5)");
    beam.addColorStop(0.58, "rgba(97, 210, 239, 0.06)");
    beam.addColorStop(1, "rgba(97, 210, 239, 0)");
    context.fillStyle = beam;
    context.fillRect(x - rx * 1.22, scanY - scanThickness * 1.8, rx * 2.44, scanThickness * 3.6);
    context.shadowColor = "rgba(116, 239, 247, 0.9)";
    context.shadowBlur = 14 + scanPulse * 10;
    context.fillStyle = "rgba(174, 255, 247, 0.9)";
    context.fillRect(x - rx * 1.1, scanY - 0.7, rx * 2.2, 1.4);
    context.shadowBlur = 0;

    // Small scan markers and labels.
    context.fillStyle = "rgba(151, 203, 225, 0.68)";
    context.font = "9px ui-monospace, monospace";
    context.textAlign = "left";
    context.fillText("DATA CORE / MRI SCAN", x - rx * 1.55, top - 15);
    context.textAlign = "right";
    context.fillText("LAYER " + (Math.min(5, Math.floor(scanPosition * 5) + 1)), x + rx * 1.55, top - 15);
    context.textAlign = "center";
    context.fillStyle = "rgba(222, 247, 250, 0.9)";
    context.font = "500 8px ui-monospace, monospace";
    context.fillText("AJDBLIB", x, y + 3);
    context.fillStyle = "rgba(131, 228, 196, 0.92)";
    context.font = "500 7px ui-monospace, monospace";
    context.fillText("CORE DATABASE", x, y + 15);

    // Fine scan guides at the edges of the data cylinder.
    context.strokeStyle = "rgba(112, 196, 226, 0.18)";
    context.lineWidth = 0.8;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(x + side * rx * 1.25, top);
      context.lineTo(x + side * rx * 1.25, bottom);
      context.stroke();
      for (let tick = 0; tick <= 8; tick += 1) {
        const tickY = top + tick * bodyHeight / 8;
        context.beginPath();
        context.moveTo(x + side * rx * 1.25, tickY);
        context.lineTo(x + side * (rx * 1.25 + 5), tickY);
        context.stroke();
      }
    }

    context.restore();
  }

  function draw(timestamp) {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    time = timestamp * 0.001;
    if (pointer.active && !reducedMotion.matches) {
      pointer.x += (pointer.targetX - pointer.x) * 0.09;
      pointer.y += (pointer.targetY - pointer.y) * 0.09;
    }
    if (!reducedMotion.matches) {
      scanPosition += 0.0026 * scanBoost * scanDirection;
      if (scanPosition >= 0.94 || scanPosition <= 0.06) scanDirection *= -1;
      scanPulse *= 0.965;
      scanBoost += (1 - scanBoost) * 0.018;
    }

    const db = geometry();
    const { x, y, rx, bodyHeight } = db;
    const aura = context.createRadialGradient(x, y, rx * 0.3, x, y, bodyHeight * 1.2);
    aura.addColorStop(0, "rgba(66, 160, 211, 0.16)");
    aura.addColorStop(0.58, "rgba(43, 111, 169, 0.07)");
    aura.addColorStop(1, "rgba(8, 16, 32, 0)");
    context.fillStyle = aura;
    context.fillRect(x - bodyHeight, y - bodyHeight, bodyHeight * 2, bodyHeight * 2);

    // Data paths enter and leave the scanned database.
    const nodes = [
      { x: x - rx * 2.45, y: y - bodyHeight * 0.32, label: "SQL" },
      { x: x + rx * 2.35, y: y - bodyHeight * 0.2, label: "ADO.NET" },
      { x: x - rx * 2.35, y: y + bodyHeight * 0.34, label: "ROWS" },
      { x: x + rx * 2.45, y: y + bodyHeight * 0.32, label: "JSON" },
    ];
    nodes.forEach((node, index) => {
      const controlX = (node.x + x) / 2;
      const endX = x + (node.x < x ? -rx * 0.94 : rx * 0.94);
      const endY = y + (node.y < y ? -bodyHeight * 0.25 : bodyHeight * 0.25);
      context.beginPath();
      context.moveTo(node.x, node.y);
      context.bezierCurveTo(controlX, node.y, controlX, endY, endX, endY);
      context.strokeStyle = "rgba(107, 190, 221, 0.28)";
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.arc(node.x, node.y, 2.7 + Math.sin(time * 1.7 + index) * 0.5, 0, Math.PI * 2);
      context.fillStyle = "rgba(131, 228, 196, 0.85)";
      context.fill();
      context.fillStyle = "rgba(164, 195, 220, 0.72)";
      context.font = "9px ui-monospace, monospace";
      context.textAlign = "center";
      context.fillText(node.label, node.x, node.y + 16);
    });

    drawScanner(db, timestamp);

    if (pointer.active) {
      const distance = Math.hypot(pointer.x - x, pointer.y - y);
      if (distance < 250) {
        context.beginPath();
        context.ellipse(x, y, rx * 2.15, bodyHeight * 0.76, 0, 0, Math.PI * 2);
        context.strokeStyle = "rgba(131, 228, 196, " + ((1 - distance / 250) * 0.18).toFixed(3) + ")";
        context.lineWidth = 1;
        context.stroke();
      }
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

  window.addEventListener("ajdb:query-start", () => {
    scanBoost = 2.8;
    scanPulse = 1;
    if (reducedMotion.matches) draw(0);
  });
  window.addEventListener("ajdb:query-response", () => {
    scanBoost = 1.8;
    scanPulse = 0.8;
    if (reducedMotion.matches) draw(0);
  });
  window.addEventListener("ajdb:query-page", () => {
    scanBoost = 2.1;
    scanPulse = 0.7;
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