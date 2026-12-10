const canvas = document.querySelector("[data-provider-flow]");

if (canvas) {
  const context = canvas.getContext("2d", { alpha: true });
  const hero = document.querySelector(".hero");
  const packageSection = document.querySelector("#packages");
  const endpoints = [...document.querySelectorAll("[data-provider-endpoint]")];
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
    if (!hero || !packageSection || !endpoints.length) return;

    const heroRect = hero.getBoundingClientRect();
    const packageRect = packageSection.getBoundingClientRect();
    const enter = smooth((height * 0.9 - heroRect.bottom) / (height * 0.7));
    const leave = smooth((packageRect.bottom + height * 0.18) / (height * 0.58));
    const alpha = enter * leave;
    if (alpha < 0.005) return;

    const mobile = width < 680;
    const sourceX = heroRect.left + heroRect.width * (mobile ? 0.77 : 0.29);
    const sourceY = heroRect.top + heroRect.height * 0.5 + (mobile ? 70 : 120);
    const hubX = width * 0.5;
    const hubY = packageRect.top + 16;

    // A single trunk carries the signal down from the processor, then branches
    // toward the supported provider integration packages.
    const trunk = {
      x0: sourceX, y0: sourceY,
      x1: sourceX + (hubX - sourceX) * 0.18, y1: sourceY + (hubY - sourceY) * 0.34,
      x2: hubX, y2: hubY - Math.max(60, (hubY - sourceY) * 0.22),
      x3: hubX, y3: hubY,
    };
    drawPath(trunk, alpha, 0.05);

    endpoints.forEach((element, index) => {
      const rect = element.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const targetX = centerX >= hubX ? rect.left - 4 : rect.right + 4;
      const targetY = rect.top + rect.height / 2;
      const branch = {
        x0: hubX, y0: hubY,
        x1: hubX + (targetX - hubX) * 0.12, y1: hubY + Math.max(30, (targetY - hubY) * 0.48),
        x2: targetX - (targetX - hubX) * 0.16, y2: targetY - Math.max(24, (targetY - hubY) * 0.22),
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
    observer.observe(packageSection);
    endpoints.forEach((endpoint) => observer.observe(endpoint));
  }

  resize();
  start();
}
