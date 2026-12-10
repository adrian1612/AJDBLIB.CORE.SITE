const canvas = document.querySelector("[data-provider-flow]");

if (canvas) {
  const context = canvas.getContext("2d", { alpha: true });
  const hero = document.querySelector(".hero");
  const codeWindow = document.querySelector(".hero-demo");
  const providerStrip = document.querySelector(".trust-strip");
  const endpoints = [...document.querySelectorAll(".trust-strip [data-provider-endpoint]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let ratio = 1;
  let frame = 0;
  let lastFrame = 0;
  let time = 0;

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const smooth = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(performance.now());
  }

  function curvePoint(points, t) {
    const inverse = 1 - t;
    return {
      x: inverse ** 3 * points.x0 + 3 * inverse ** 2 * t * points.x1
        + 3 * inverse * t ** 2 * points.x2 + t ** 3 * points.x3,
      y: inverse ** 3 * points.y0 + 3 * inverse ** 2 * t * points.y1
        + 3 * inverse * t ** 2 * points.y2 + t ** 3 * points.y3,
    };
  }

  function drawPath(points, alpha, packetOffset = 0) {
    context.beginPath();
    context.moveTo(points.x0, points.y0);
    context.bezierCurveTo(points.x1, points.y1, points.x2, points.y2, points.x3, points.y3);
    context.strokeStyle = "rgba(83, 190, 218, " + (alpha * 0.12).toFixed(3) + ")";
    context.lineWidth = 7;
    context.shadowColor = "rgba(90, 219, 231, 0.38)";
    context.shadowBlur = 15;
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(126, 225, 232, " + (alpha * 0.58).toFixed(3) + ")";
    context.lineWidth = 1.1;
    context.setLineDash([3, 7]);
    context.stroke();
    context.setLineDash([]);

    if (reducedMotion.matches) return;
    for (let packet = 0; packet < 2; packet += 1) {
      const t = (time * 0.14 + packet * 0.5 + packetOffset) % 1;
      const point = curvePoint(points, t);
      context.beginPath();
      context.arc(point.x, point.y, packet === 0 ? 2.2 : 1.6, 0, Math.PI * 2);
      context.fillStyle = packet === 0 ? "rgba(177, 255, 244, 0.96)" : "rgba(112, 205, 238, 0.84)";
      context.shadowColor = "rgba(112, 238, 244, 0.9)";
      context.shadowBlur = 9;
      context.fill();
      context.shadowBlur = 0;
    }
  }

  function draw(timestamp) {
    context.clearRect(0, 0, width, height);
    time = timestamp * 0.001;
    if (!hero || !codeWindow || !providerStrip || !endpoints.length) return;

    const heroRect = hero.getBoundingClientRect();
    const windowRect = codeWindow.getBoundingClientRect();
    const stripRect = providerStrip.getBoundingClientRect();

    // This is a continuation of the processor-to-window connection: the
    // pipeline leaves from the code window's incoming edge, never the chip.
    const sourceX = windowRect.left + 2;
    const sourceY = windowRect.top + windowRect.height * 0.5;
    const hubX = stripRect.left + stripRect.width * 0.5;
    const hubY = stripRect.top + stripRect.height * 0.5;

    // Reveal the continuation only as the hero moves out and the provider
    // strip enters view, so the line reads as one scroll-driven journey.
    const heroExit = smooth((height * 0.78 - heroRect.bottom) / (height * 0.52));
    const stripEnter = smooth((height * 0.94 - stripRect.top) / (height * 0.62));
    const stripLeave = smooth((stripRect.bottom + height * 0.15) / (height * 0.5));
    const alpha = heroExit * stripEnter * stripLeave;
    if (alpha < 0.005) return;

    const trunk = {
      x0: sourceX, y0: sourceY,
      x1: sourceX + (hubX - sourceX) * 0.12,
      y1: sourceY + (hubY - sourceY) * 0.38,
      x2: hubX,
      y2: hubY - Math.max(28, (hubY - sourceY) * 0.2),
      x3: hubX, y3: hubY,
    };
    drawPath(trunk, alpha, 0.05);

    endpoints.forEach((element, index) => {
      const rect = element.getBoundingClientRect();
      const targetX = rect.left + rect.width * 0.5;
      const targetY = rect.top + rect.height * 0.5;
      const branch = {
        x0: hubX, y0: hubY,
        x1: hubX + (targetX - hubX) * 0.28,
        y1: hubY + (targetY - hubY) * 0.3,
        x2: targetX - (targetX - hubX) * 0.2,
        y2: targetY - (targetY - hubY) * 0.24,
        x3: targetX, y3: targetY,
      };
      drawPath(branch, alpha, index * 0.17 + 0.21);
      context.beginPath();
      context.arc(targetX, targetY, 3.1, 0, Math.PI * 2);
      context.fillStyle = "rgba(151, 247, 231, " + (alpha * 0.9).toFixed(3) + ")";
      context.shadowColor = "rgba(106, 231, 240, 0.9)";
      context.shadowBlur = 12;
      context.fill();
      context.shadowBlur = 0;
    });
  }

  function animate(timestamp) {
    if (document.hidden) {
      frame = 0;
      return;
    }
    if (timestamp - lastFrame >= 1000 / 30) {
      draw(timestamp);
      lastFrame = timestamp;
    }
    frame = window.requestAnimationFrame(animate);
  }

  function start() {
    if (reducedMotion.matches || frame || document.hidden) return;
    frame = window.requestAnimationFrame(animate);
  }

  function stop() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  window.addEventListener("scroll", () => draw(performance.now()), { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
  reducedMotion.addEventListener?.("change", () => {
    if (reducedMotion.matches) {
      stop();
      draw(performance.now());
    } else {
      start();
    }
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => draw(performance.now()));
    observer.observe(hero);
    observer.observe(codeWindow);
    observer.observe(providerStrip);
    endpoints.forEach((endpoint) => observer.observe(endpoint));
  }

  resize();
  start();
}