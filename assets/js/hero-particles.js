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
    const y = height * (mobile ? 0.51 : 0.50);
    const desktopScale = mobile ? 1 : 1.12;
    return {
      x: x + (pointer.active ? (pointer.x - width / 2) * 0.012 : 0),
      y: y + (pointer.active ? (pointer.y - height / 2) * 0.009 : 0),
      rx: (mobile ? 37 : 78) * scale * desktopScale,
      ry: (mobile ? 12 : 28) * scale * desktopScale,
      bodyHeight: (mobile ? 132 : 286) * scale * desktopScale,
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

    // Five independently pulsing table layers make the core feel active.
    for (let layer = 0; layer < 5; layer += 1) {
      const layerY = -bodyHeight * 0.38 + layer * bodyHeight * 0.19;
      const layerProgress = layer / 4;
      const proximity = Math.max(0, 1 - Math.abs(scanPosition - layerProgress) * 4.2);
      const shimmer = 0.18 + proximity * 0.52 + Math.sin(time * 1.8 + layer * 1.3) * 0.035;
      context.beginPath();
      context.ellipse(0, layerY, rx * 0.91, ry * 0.82, 0, 0, Math.PI * 2);
      context.strokeStyle = "rgba(113, 220, 239, " + shimmer.toFixed(3) + ")";
      context.lineWidth = 0.9 + proximity * 1.15;
      context.shadowColor = "rgba(80, 220, 239, " + (proximity * 0.7).toFixed(3) + ")";
      context.shadowBlur = proximity * 13;
      context.stroke();
      context.shadowBlur = 0;

      // Tiny row indicators orbit each table layer.
      for (let cell = 0; cell < 9; cell += 1) {
        const angle = (cell / 9) * Math.PI * 2 + time * (layer % 2 ? -0.12 : 0.12);
        const dotX = Math.cos(angle) * rx * 0.72;
        const dotY = layerY + Math.sin(angle) * ry * 0.56;
        context.beginPath();
        context.arc(dotX, dotY, 1.1 + proximity * 1.25, 0, Math.PI * 2);
        context.fillStyle = "rgba(145, 247, 231, " + (0.28 + proximity * 0.65).toFixed(3) + ")";
        context.fill();
      }
      if (layer < 4) {
        context.beginPath();
        context.moveTo(-rx * 0.72, layerY + bodyHeight * 0.095);
        context.lineTo(rx * 0.72, layerY + bodyHeight * 0.095);
        context.strokeStyle = "rgba(118, 184, 218, 0.16)";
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

  function drawCodeWindowConnection(db) {
    // A curved data conduit visually links the database core to the live code window.
    if (width < 900) return;
    const codeWindow = hero.querySelector(".hero-demo");
    if (!codeWindow) return;
    const heroBounds = hero.getBoundingClientRect();
    const windowBounds = codeWindow.getBoundingClientRect();
    const endX = windowBounds.left - heroBounds.left + 2;
    const endY = windowBounds.top - heroBounds.top + windowBounds.height * 0.34;
    const startX = db.x + db.rx * 1.12;
    const startY = db.y - db.bodyHeight * 0.08;
    if (endX <= startX + 24) return;

    const bend = Math.max(48, (endX - startX) * 0.38);
    const cp1x = startX + bend;
    const cp2x = endX - bend * 0.72;
    const cp1y = startY - 52;
    const cp2y = endY - 34;

    context.save();
    context.beginPath();
    context.moveTo(startX, startY);
    context.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    context.strokeStyle = "rgba(91, 190, 224, 0.12)";
    context.lineWidth = 8;
    context.shadowColor = "rgba(95, 215, 237, 0.48)";
    context.shadowBlur = 18;
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(126, 218, 231, 0.58)";
    context.lineWidth = 1.15;
    context.setLineDash([3, 7]);
    context.stroke();
    context.setLineDash([]);

    // Three traveling packets make the connection feel like live data transfer.
    for (let packet = 0; packet < 3; packet += 1) {
      const t = (time * 0.19 + packet * 0.34) % 1;
      const inverse = 1 - t;
      const px = inverse ** 3 * startX
        + 3 * inverse ** 2 * t * cp1x
        + 3 * inverse * t ** 2 * cp2x
        + t ** 3 * endX;
      const py = inverse ** 3 * startY
        + 3 * inverse ** 2 * t * cp1y
        + 3 * inverse * t ** 2 * cp2y
        + t ** 3 * endY;
      context.beginPath();
      context.arc(px, py, packet === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
      context.fillStyle = packet === 0
        ? "rgba(177, 255, 244, 0.98)"
        : "rgba(112, 205, 238, 0.82)";
      context.shadowColor = "rgba(112, 238, 244, 0.95)";
      context.shadowBlur = packet === 0 ? 12 : 7;
      context.fill();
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
      context.strokeStyle = "rgba(107, 190, 221, 0.42)";
      context.lineWidth = 1.15;
      context.stroke();

      // Traveling packets show data moving between the application and the core.
      for (let packet = 0; packet < 3; packet += 1) {
        const progress = (time * (0.2 + scanBoost * 0.035) + index * 0.19 + packet * 0.34) % 1;
        const inverse = index % 2 === 0 ? progress : 1 - progress;
        const inverseT = 1 - inverse;
        const packetX = inverseT ** 3 * node.x
          + 3 * inverseT ** 2 * inverse * controlX
          + 3 * inverseT * inverse ** 2 * controlX
          + inverse ** 3 * endX;
        const packetY = inverseT ** 3 * node.y
          + 3 * inverseT ** 2 * inverse * node.y
          + 3 * inverseT * inverse ** 2 * endY
          + inverse ** 3 * endY;
        context.beginPath();
        context.arc(packetX, packetY, packet === 0 ? 2.5 : 1.65, 0, Math.PI * 2);
        context.fillStyle = packet === 0 ? "rgba(167, 255, 239, 0.98)" : "rgba(104, 201, 238, 0.8)";
        context.shadowColor = "rgba(106, 231, 240, 0.95)";
        context.shadowBlur = packet === 0 ? 11 : 6;
        context.fill();
        context.shadowBlur = 0;
      }

      context.beginPath();
      context.arc(node.x, node.y, 2.7 + Math.sin(time * 1.7 + index) * 0.5, 0, Math.PI * 2);
      context.fillStyle = "rgba(131, 228, 196, 0.85)";
      context.fill();
      context.fillStyle = "rgba(164, 195, 220, 0.72)";
      context.font = "9px ui-monospace, monospace";
      context.textAlign = "center";
      context.fillText(node.label, node.x, node.y + 16);
    });

    drawCodeWindowConnection(db);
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