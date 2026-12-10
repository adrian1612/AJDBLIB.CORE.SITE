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

  canvas.dataset.visual = "processor-core";

  function geometry() {
    const mobile = width < 680;
    const scale = Math.min(1, height / 540);
    // Keep the scanner in the open left-side hero space on desktop; the code
    // window occupies the right column and has an opaque surface.
    const x = width * (mobile ? 0.77 : 0.29);
    const y = height * (mobile ? 0.51 : 0.50);
    const desktopScale = mobile ? 1 : 1.12;
    return {
      x,
      y,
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

  function drawProcessor(db, timestamp) {
    const { x, y, rx, ry, bodyHeight } = db;
    const size = Math.min(rx * 1.78, bodyHeight * 0.82);
    const half = size / 2;
    const depth = size * 0.19;
    const pulse = 0.5 + Math.sin(time * 2.1) * 0.12 + scanPulse * 0.3;
    const activeTrace = (time * 0.24 * scanBoost) % 1;

    context.save();
    context.translate(x, y);
    // Soft motherboard aura beneath the processor package.
    const aura = context.createRadialGradient(0, 0, size * 0.12, 0, 0, size * 1.65);
    aura.addColorStop(0, "rgba(67, 176, 218, 0.19)");
    aura.addColorStop(0.58, "rgba(46, 120, 180, 0.075)");
    aura.addColorStop(1, "rgba(8, 16, 32, 0)");
    context.fillStyle = aura;
    context.beginPath();
    context.ellipse(0, depth * 0.45, size * 1.55, size * 0.95, 0, 0, Math.PI * 2);
    context.fill();

    // Circuit board traces radiate from the chip package.
    for (let side = 0; side < 4; side += 1) {
      context.save();
      context.rotate(side * Math.PI / 2);
      for (let lane = -2; lane <= 2; lane += 1) {
        const laneY = lane * size * 0.105;
        const outerX = half + size * (0.22 + Math.abs(lane) * 0.035);
        const innerX = half * 0.76;
        context.beginPath();
        context.moveTo(innerX, laneY * 0.72);
        context.lineTo(outerX - size * 0.09, laneY * 0.72);
        context.lineTo(outerX, laneY * 0.72 + (lane === 0 ? 0 : Math.sign(lane) * size * 0.075));
        context.lineTo(outerX + size * 0.08, laneY * 0.72 + (lane === 0 ? 0 : Math.sign(lane) * size * 0.075));
        context.strokeStyle = "rgba(99, 194, 224, 0.32)";
        context.lineWidth = 1;
        context.stroke();

        const travel = (activeTrace + (lane + 2) * 0.17 + side * 0.11) % 1;
        const packetX = innerX + (outerX - innerX) * travel;
        context.beginPath();
        context.arc(packetX, laneY * 0.72, 1.6 + scanPulse, 0, Math.PI * 2);
        context.fillStyle = "rgba(162, 255, 239, 0.92)";
        context.shadowColor = "rgba(105, 232, 239, 0.9)";
        context.shadowBlur = 8;
        context.fill();
        context.shadowBlur = 0;
      }
      context.restore();
    }

    // Processor package: metallic lower substrate and raised beveled edges.
    context.beginPath();
    context.moveTo(-half, -half + depth * 0.25);
    context.lineTo(half, -half + depth * 0.25);
    context.lineTo(half, half + depth * 0.25);
    context.lineTo(-half, half + depth * 0.25);
    context.closePath();
    const substrate = context.createLinearGradient(-half, -half, half, half);
    substrate.addColorStop(0, "rgba(47, 82, 112, 0.92)");
    substrate.addColorStop(0.5, "rgba(18, 39, 65, 0.98)");
    substrate.addColorStop(1, "rgba(8, 20, 39, 0.98)");
    context.fillStyle = substrate;
    context.shadowColor = "rgba(50, 173, 219, 0.28)";
    context.shadowBlur = 25;
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(137, 218, 238, 0.78)";
    context.lineWidth = 1.4;
    context.stroke();

    // Fine metallic pins around all four edges.
    for (let pin = -5; pin <= 5; pin += 1) {
      const offset = pin * size * 0.075;
      context.strokeStyle = "rgba(139, 221, 237, 0.62)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(offset, -half + depth * 0.25);
      context.lineTo(offset, -half - depth * 0.12);
      context.moveTo(offset, half + depth * 0.25);
      context.lineTo(offset, half + depth * 0.62);
      context.moveTo(-half, offset + depth * 0.25);
      context.lineTo(-half - depth * 0.34, offset + depth * 0.25);
      context.moveTo(half, offset + depth * 0.25);
      context.lineTo(half + depth * 0.34, offset + depth * 0.25);
      context.stroke();
    }

    // Raised die and inner processing core.
    const die = size * 0.72;
    roundedRect(-die / 2, -die / 2, die, die, size * 0.055);
    const dieFill = context.createLinearGradient(-die / 2, -die / 2, die / 2, die / 2);
    dieFill.addColorStop(0, "rgba(28, 75, 104, 0.98)");
    dieFill.addColorStop(0.5, "rgba(11, 31, 54, 0.99)");
    dieFill.addColorStop(1, "rgba(15, 55, 72, 0.98)");
    context.fillStyle = dieFill;
    context.fill();
    context.strokeStyle = "rgba(109, 220, 235, 0.78)";
    context.lineWidth = 1.2;
    context.stroke();

    // Nested circuit paths converge on the central compute die.
    for (let ring = 0; ring < 3; ring += 1) {
      const inset = die * (0.12 + ring * 0.105);
      context.strokeStyle = "rgba(107, 204, 228, " + (0.24 + pulse * 0.22 - ring * 0.035).toFixed(3) + ")";
      context.lineWidth = 1;
      roundedRect(-die / 2 + inset, -die / 2 + inset, die - inset * 2, die - inset * 2, 5);
      context.stroke();
    }

    const coreSize = die * 0.34;
    const coreGlow = context.createRadialGradient(0, 0, 2, 0, 0, coreSize * 1.15);
    coreGlow.addColorStop(0, "rgba(174, 255, 242, " + (0.72 + scanPulse * 0.2).toFixed(3) + ")");
    coreGlow.addColorStop(0.35, "rgba(78, 211, 221, 0.55)");
    coreGlow.addColorStop(1, "rgba(55, 139, 195, 0)");
    context.fillStyle = coreGlow;
    context.beginPath();
    context.arc(0, 0, coreSize * 1.15, 0, Math.PI * 2);
    context.fill();
    roundedRect(-coreSize / 2, -coreSize / 2, coreSize, coreSize, 5);
    context.fillStyle = "rgba(20, 65, 83, 0.95)";
    context.fill();
    context.strokeStyle = "rgba(172, 255, 241, 0.92)";
    context.lineWidth = 1.4;
    context.shadowColor = "rgba(100, 239, 239, 0.9)";
    context.shadowBlur = 16 + scanPulse * 12;
    context.stroke();
    context.shadowBlur = 0;

    context.fillStyle = "rgba(229, 255, 250, 0.96)";
    context.textAlign = "center";
    context.font = "600 " + Math.max(8, size * 0.075) + "px ui-monospace, monospace";
    context.fillText("AJDBLIB", 0, 2);
    context.fillStyle = "rgba(131, 228, 196, 0.95)";
    context.font = "500 " + Math.max(6, size * 0.045) + "px ui-monospace, monospace";
    context.fillText("CORE", 0, size * 0.105);

    // Live activity indicators around the chip.
    for (let led = 0; led < 8; led += 1) {
      const angle = led * Math.PI / 4 + time * 0.08;
      const ledX = Math.cos(angle) * die * 0.43;
      const ledY = Math.sin(angle) * die * 0.43;
      context.beginPath();
      context.arc(ledX, ledY, 1.5 + (led % 3 === 0 ? scanPulse : 0), 0, Math.PI * 2);
      context.fillStyle = led % 2 === 0 ? "rgba(145, 247, 231, 0.95)" : "rgba(112, 190, 235, 0.82)";
      context.shadowColor = "rgba(106, 231, 240, 0.9)";
      context.shadowBlur = 6;
      context.fill();
      context.shadowBlur = 0;
    }

    context.restore();

    // Compact processor readout above the chip.
    context.fillStyle = "rgba(151, 203, 225, 0.76)";
    context.font = "9px ui-monospace, monospace";
    context.textAlign = "left";
    context.fillText("AJDBLIB / PROCESSOR CORE", x - half, y - half - 18);
    context.textAlign = "right";
    context.fillStyle = "rgba(131, 228, 196, 0.9)";
    context.fillText("EXEC " + String(Math.floor((time * 13) % 999)).padStart(3, "0"), x + half, y - half - 18);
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
    // Only the connecting data trace responds to the pointer; the processor
    // package itself remains anchored in place.
    const pointerInfluence = pointer.active
      ? Math.max(-1, Math.min(1, (pointer.y - (startY + endY) / 2) / Math.max(height * 0.42, 1)))
      : 0;
    const pointerBend = pointerInfluence * 34;
    const pointerReach = pointer.active
      ? Math.max(-1, Math.min(1, (pointer.x - (startX + endX) / 2) / Math.max((endX - startX) / 2, 1))) * 18
      : 0;
    const cp1y = startY - 52 + pointerBend;
    const cp2y = endY - 34 + pointerBend;
    const responsiveCp1x = cp1x + pointerReach;
    const responsiveCp2x = cp2x + pointerReach;

    context.save();
    context.beginPath();
    context.moveTo(startX, startY);
    context.bezierCurveTo(responsiveCp1x, cp1y, responsiveCp2x, cp2y, endX, endY);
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
        + 3 * inverse ** 2 * t * responsiveCp1x
        + 3 * inverse * t ** 2 * responsiveCp2x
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
    drawProcessor(db, timestamp);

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