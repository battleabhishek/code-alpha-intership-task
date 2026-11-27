/* Tab 3: Real-Time Object Tracker (Synthetic CV Scenes + Webcam/Video/Image Motion Blob Tracker) */
(function () {
  "use strict";

  const CANVAS_W = 960;
  const CANVAS_H = 540;

  const CLASS_COLORS = {
    Vehicle: "#3b82f6",
    Person: "#ec4899",
    Cyclist: "#a855f7",
    "AGV Bot": "#d946ef",
    Pallet: "#60a5fa",
    Wildlife: "#c084fc",
    Bird: "#f472b6",
    "Motion Blob": "#d946ef",
    Region: "#3b82f6"
  };

  const ROI_ZONE = { x: 560, y: 150, w: 280, h: 220 };

  let currentFeed = "traffic";
  let isPaused = false;
  let nextTrackId = 1;
  let simObjects = [];
  let blobTracks = [];
  let imageRegions = [];
  let activeDetections = [];
  let lockedId = null;

  let confThreshold = 0.55;
  let showBoxes = true;
  let showTrails = true;
  let showLabels = true;
  let showRoi = true;
  let hiddenClasses = new Set();

  let mediaStream = null;
  let uploadedImage = null;
  let uploadedMediaKind = null;
  let prevSampleFrame = null;
  let offscreenCanvas = null;
  let offscreenCtx = null;

  let rafId = null;
  let lastFrameTime = performance.now();
  let fpsAvg = 30;
  let countHistory = new Array(36).fill(0);
  let lastChartUpdate = 0;
  let lastTableUpdate = 0;
  const alertCooldown = new Map();

  function formatTrackId(n) {
    return `#${String(n).padStart(2, "0")}`;
  }

  function addLogEntry(msg, warn = false) {
    const log = document.getElementById("tracker-alert-log");
    if (!log) return;
    const now = new Date().toLocaleTimeString([], { hour12: false, minute: "2-digit", second: "2-digit" });
    const entry = document.createElement("div");
    entry.className = `alert-entry ${warn ? "warn" : ""}`;
    entry.textContent = `[${now}] ${msg}`;
    log.prepend(entry);
    while (log.children.length > 25) log.lastChild.remove();
  }

  function seedSyntheticScene(feed) {
    nextTrackId = 1;
    simObjects = [];
    lockedId = null;
    hiddenClasses.clear();
    updateLockedBanner();

    if (feed === "traffic") {
      simObjects = [
        { id: nextTrackId++, cls: "Vehicle", x: 110, y: 205, w: 92, h: 46, vx: 135, vy: 0, conf: 0.94, trail: [] },
        { id: nextTrackId++, cls: "Vehicle", x: 760, y: 295, w: 102, h: 48, vx: -150, vy: 0, conf: 0.91, trail: [] },
        { id: nextTrackId++, cls: "Cyclist", x: 260, y: 156, w: 46, h: 32, vx: 82, vy: 4, conf: 0.84, trail: [] },
        { id: nextTrackId++, cls: "Person", x: 590, y: 92, w: 30, h: 50, vx: 8, vy: 46, conf: 0.88, trail: [] },
        { id: nextTrackId++, cls: "Person", x: 640, y: 430, w: 30, h: 50, vx: -10, vy: -44, conf: 0.79, trail: [] },
        { id: nextTrackId++, cls: "Vehicle", x: 420, y: 208, w: 84, h: 44, vx: 105, vy: 0, conf: 0.62, trail: [] }
      ];
    } else if (feed === "warehouse") {
      simObjects = [
        { id: nextTrackId++, cls: "AGV Bot", x: 140, y: 185, w: 68, h: 56, vx: 92, vy: 0, conf: 0.96, trail: [] },
        { id: nextTrackId++, cls: "AGV Bot", x: 780, y: 345, w: 68, h: 56, vx: -105, vy: 0, conf: 0.93, trail: [] },
        { id: nextTrackId++, cls: "Person", x: 615, y: 130, w: 32, h: 54, vx: 22, vy: 48, conf: 0.89, trail: [] },
        { id: nextTrackId++, cls: "Pallet", x: 350, y: 260, w: 74, h: 52, vx: 45, vy: 28, conf: 0.78, trail: [] },
        { id: nextTrackId++, cls: "Person", x: 240, y: 400, w: 32, h: 54, vx: 55, vy: -22, conf: 0.68, trail: [] }
      ];
    } else if (feed === "wildlife") {
      simObjects = [
        { id: nextTrackId++, cls: "Wildlife", x: 180, y: 240, w: 58, h: 42, vx: 64, vy: 18, conf: 0.92, trail: [] },
        { id: nextTrackId++, cls: "Wildlife", x: 240, y: 290, w: 54, h: 40, vx: 58, vy: 14, conf: 0.86, trail: [] },
        { id: nextTrackId++, cls: "Bird", x: 720, y: 120, w: 38, h: 30, vx: -115, vy: 36, conf: 0.77, trail: [] },
        { id: nextTrackId++, cls: "Bird", x: 520, y: 410, w: 36, h: 28, vx: 95, vy: -52, conf: 0.64, trail: [] },
        { id: nextTrackId++, cls: "Vehicle", x: 650, y: 310, w: 86, h: 46, vx: -42, vy: -12, conf: 0.95, trail: [] }
      ];
    }

    buildClassFilters();
  }

  function buildClassFilters() {
    const container = document.getElementById("tracker-class-filters");
    if (!container) return;
    const sourceList =
      currentFeed === "webcam" || currentFeed === "upload" ? activeDetections : simObjects;
    const counts = {};
    sourceList.forEach((o) => {
      counts[o.cls] = (counts[o.cls] || 0) + 1;
    });
    const classes = Object.keys(counts);
    if (classes.length === 0) {
      container.innerHTML = `<span class="muted">Waiting for detections...</span>`;
      return;
    }

    container.innerHTML = "";
    classes.forEach((cls) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = !hiddenClasses.has(cls);
      btn.className = `pill-btn ${isActive ? "active" : ""}`;
      btn.textContent = `${cls} (${counts[cls]})`;
      btn.addEventListener("click", () => {
        if (hiddenClasses.has(cls)) hiddenClasses.delete(cls);
        else hiddenClasses.add(cls);
        buildClassFilters();
      });
      container.appendChild(btn);
    });
  }

  function updateSyntheticObjects(dt) {
    simObjects.forEach((obj, idx) => {
      obj.x += obj.vx * dt;
      obj.y += obj.vy * dt;

      if (currentFeed === "wildlife" && obj.cls === "Bird") {
        obj.vy += Math.sin(performance.now() * 0.002 + idx) * 28 * dt;
      }

      if (obj.x > CANVAS_W + 40) {
        obj.x = -obj.w;
        obj.trail = [];
      } else if (obj.x + obj.w < -40) {
        obj.x = CANVAS_W + 20;
        obj.trail = [];
      }
      if (obj.y < 30 || obj.y + obj.h > CANVAS_H - 30) {
        obj.vy *= -1;
        obj.y = Math.max(30, Math.min(CANVAS_H - 30 - obj.h, obj.y));
      }

      obj.conf = Math.max(0.45, Math.min(0.99, obj.conf + (Math.random() - 0.5) * 0.015));

      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;
      if (!obj.trail.length || Math.hypot(cx - obj.trail[obj.trail.length - 1].x, cy - obj.trail[obj.trail.length - 1].y) > 8) {
        obj.trail.push({ x: cx, y: cy });
        if (obj.trail.length > 26) obj.trail.shift();
      }
    });
  }

  function drawSyntheticBackground(ctx) {
    if (currentFeed === "traffic") {
      ctx.fillStyle = "#0c0a1d";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.fillStyle = "#171436";
      ctx.fillRect(0, 145, CANVAS_W, 230);

      ctx.strokeStyle = "rgba(196, 181, 253, 0.28)";
      ctx.setLineDash([28, 22]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 260);
      ctx.lineTo(CANVAS_W, 260);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(236, 72, 153, 0.16)";
      for (let y = 160; y < 365; y += 28) {
        ctx.fillRect(585, y, 58, 14);
      }

      ctx.fillStyle = "#261f4d";
      ctx.fillRect(0, 138, CANVAS_W, 7);
      ctx.fillRect(0, 375, CANVAS_W, 7);
    } else if (currentFeed === "warehouse") {
      ctx.fillStyle = "#0b091c";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.strokeStyle = "rgba(139, 92, 246, 0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x < CANVAS_W; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }
      for (let y = 0; y < CANVAS_H; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }

      ctx.fillStyle = "#1a153a";
      ctx.strokeStyle = "rgba(217, 70, 239, 0.28)";
      [60, 440].forEach((ry) => {
        ctx.fillRect(60, ry, 280, 52);
        ctx.strokeRect(60, ry, 280, 52);
        ctx.fillRect(420, ry, 280, 52);
        ctx.strokeRect(420, ry, 280, 52);
      });
    } else if (currentFeed === "wildlife") {
      const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
      grad.addColorStop(0, "#0b0c24");
      grad.addColorStop(1, "#1b1138");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.strokeStyle = "rgba(217, 70, 239, 0.16)";
      ctx.lineWidth = 1.5;
      for (let r = 80; r <= 340; r += 65) {
        ctx.beginPath();
        ctx.ellipse(320, 260, r * 1.4, r * 0.75, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(59, 130, 246, 0.28)";
      ctx.lineWidth = 28;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 460);
      ctx.bezierCurveTo(320, 380, 580, 180, CANVAS_W, 90);
      ctx.stroke();
    }

    simObjects.forEach((obj) => {
      if (obj.conf < confThreshold || hiddenClasses.has(obj.cls)) return;
      ctx.save();
      ctx.fillStyle = "rgba(245, 243, 255, 0.22)";
      if (obj.cls === "Person" || obj.cls === "Wildlife") {
        ctx.beginPath();
        ctx.ellipse(obj.x + obj.w / 2, obj.y + obj.h / 2, obj.w * 0.34, obj.h * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(obj.x + 4, obj.y + 4, obj.w - 8, obj.h - 8);
      }
      ctx.restore();
    });
  }

  function ensureOffscreen() {
    if (!offscreenCanvas) {
      offscreenCanvas = document.createElement("canvas");
      offscreenCanvas.width = 120;
      offscreenCanvas.height = 68;
      offscreenCtx = offscreenCanvas.getContext("2d", { willReadFrequently: true });
    }
  }

  function detectMotionBlobsFromVideo(videoEl) {
    if (!videoEl || videoEl.readyState < 2) return [];
    ensureOffscreen();
    const gw = offscreenCanvas.width;
    const gh = offscreenCanvas.height;
    offscreenCtx.drawImage(videoEl, 0, 0, gw, gh);
    const frame = offscreenCtx.getImageData(0, 0, gw, gh).data;

    if (!prevSampleFrame) {
      prevSampleFrame = new Uint8ClampedArray(frame);
      return [];
    }

    const cols = 20;
    const rows = 12;
    const cellW = gw / cols;
    const cellH = gh / rows;
    const activeGrid = new Uint8Array(cols * rows);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let diffSum = 0;
        let samples = 0;
        const x0 = Math.floor(c * cellW);
        const y0 = Math.floor(r * cellH);
        const x1 = Math.floor((c + 1) * cellW);
        const y1 = Math.floor((r + 1) * cellH);

        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const idx = (y * gw + x) * 4;
            const d =
              Math.abs(frame[idx] - prevSampleFrame[idx]) +
              Math.abs(frame[idx + 1] - prevSampleFrame[idx + 1]) +
              Math.abs(frame[idx + 2] - prevSampleFrame[idx + 2]);
            diffSum += d / 3;
            samples++;
          }
        }
        if (samples > 0 && diffSum / samples > 22) {
          activeGrid[r * cols + c] = 1;
        }
      }
    }

    prevSampleFrame.set(frame);

    const visited = new Uint8Array(cols * rows);
    const rawBoxes = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const start = r * cols + c;
        if (!activeGrid[start] || visited[start]) continue;

        const queue = [[r, c]];
        visited[start] = 1;
        let minC = c, maxC = c, minR = r, maxR = r, cellCount = 0;

        while (queue.length) {
          const [cr, cc] = queue.shift();
          cellCount++;
          if (cc < minC) minC = cc;
          if (cc > maxC) maxC = cc;
          if (cr < minR) minR = cr;
          if (cr > maxR) maxR = cr;

          const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          for (const [dr, dc] of dirs) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              const ni = nr * cols + nc;
              if (activeGrid[ni] && !visited[ni]) {
                visited[ni] = 1;
                queue.push([nr, nc]);
              }
            }
          }
        }

        if (cellCount >= 2) {
          const bx = (minC / cols) * CANVAS_W;
          const by = (minR / rows) * CANVAS_H;
          const bw = ((maxC - minC + 1) / cols) * CANVAS_W;
          const bh = ((maxR - minR + 1) / rows) * CANVAS_H;
          rawBoxes.push({
            x: bx,
            y: by,
            w: Math.max(46, bw),
            h: Math.max(46, bh),
            conf: Math.min(0.96, 0.52 + cellCount * 0.04)
          });
        }
      }
    }

    const updated = [];
    const usedIds = new Set();
    rawBoxes.slice(0, 8).forEach((box) => {
      const cx = box.x + box.w / 2;
      const cy = box.y + box.h / 2;
      let best = null;
      let bestDist = 140;

      blobTracks.forEach((tr) => {
        if (usedIds.has(tr.id)) return;
        const tx = tr.x + tr.w / 2;
        const ty = tr.y + tr.h / 2;
        const d = Math.hypot(cx - tx, cy - ty);
        if (d < bestDist) {
          bestDist = d;
          best = tr;
        }
      });

      if (best) {
        usedIds.add(best.id);
        const vx = (cx - (best.x + best.w / 2)) * 12;
        const vy = (cy - (best.y + best.h / 2)) * 12;
        const trail = [...best.trail, { x: cx, y: cy }].slice(-22);
        updated.push({ id: best.id, cls: "Motion Blob", ...box, vx, vy, trail });
      } else {
        updated.push({
          id: nextTrackId++,
          cls: "Motion Blob",
          ...box,
          vx: 0,
          vy: 0,
          trail: [{ x: cx, y: cy }]
        });
      }
    });

    blobTracks = updated;
    return blobTracks;
  }

  function detectStaticImageRegions(img) {
    ensureOffscreen();
    const gw = offscreenCanvas.width;
    const gh = offscreenCanvas.height;
    offscreenCtx.drawImage(img, 0, 0, gw, gh);
    const data = offscreenCtx.getImageData(0, 0, gw, gh).data;

    const cols = 12;
    const rows = 7;
    const cw = Math.floor(gw / cols);
    const ch = Math.floor(gh / rows);
    const candidates = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let energy = 0;
        for (let y = r * ch + 1; y < (r + 1) * ch - 1; y++) {
          for (let x = c * cw + 1; x < (c + 1) * cw - 1; x++) {
            const idx = (y * gw + x) * 4;
            const right = (y * gw + (x + 1)) * 4;
            const down = ((y + 1) * gw + x) * 4;
            energy +=
              Math.abs(data[idx] - data[right]) +
              Math.abs(data[idx + 1] - data[down + 1]);
          }
        }
        const score = energy / (cw * ch * 60);
        if (score > 0.45) {
          candidates.push({
            id: nextTrackId++,
            cls: "Region",
            x: (c / cols) * CANVAS_W,
            y: (r / rows) * CANVAS_H,
            w: (CANVAS_W / cols) * 1.4,
            h: (CANVAS_H / rows) * 1.4,
            vx: 0,
            vy: 0,
            conf: Math.min(0.95, 0.55 + score * 0.25),
            trail: []
          });
        }
      }
    }

    candidates.sort((a, b) => b.conf - a.conf);
    imageRegions = candidates.slice(0, 6);
    buildClassFilters();
  }

  function inRoi(obj) {
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    return (
      cx >= ROI_ZONE.x &&
      cx <= ROI_ZONE.x + ROI_ZONE.w &&
      cy >= ROI_ZONE.y &&
      cy <= ROI_ZONE.y + ROI_ZONE.h
    );
  }

  function renderDetections(ctx, detections) {
    if (showRoi) {
      const anyInside = detections.some((d) => inRoi(d));
      ctx.save();
      ctx.strokeStyle = anyInside ? "#fb7185" : "rgba(217, 70, 239, 0.78)";
      ctx.fillStyle = anyInside ? "rgba(244, 63, 94, 0.14)" : "rgba(139, 92, 246, 0.08)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.fillRect(ROI_ZONE.x, ROI_ZONE.y, ROI_ZONE.w, ROI_ZONE.h);
      ctx.strokeRect(ROI_ZONE.x, ROI_ZONE.y, ROI_ZONE.w, ROI_ZONE.h);
      ctx.setLineDash([]);
      ctx.font = "600 11px JetBrains Mono, monospace";
      ctx.fillStyle = anyInside ? "#fda4af" : "#f0abfc";
      ctx.fillText(anyInside ? "ROI ZONE A · ALERT" : "ROI ZONE A · CLEAR", ROI_ZONE.x + 8, ROI_ZONE.y + 18);
      ctx.restore();
    }

    detections.forEach((obj) => {
      const alert = showRoi && inRoi(obj);
      const isLocked = lockedId === obj.id;
      const baseColor = alert ? "#fb7185" : CLASS_COLORS[obj.cls] || "#d946ef";

      if (alert) {
        const now = performance.now();
        const prev = alertCooldown.get(obj.id) || 0;
        if (now - prev > 4500) {
          alertCooldown.set(obj.id, now);
          addLogEntry(`${formatTrackId(obj.id)} ${obj.cls} entered ROI Zone A`, true);
        }
      }

      if (showTrails && obj.trail && obj.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = isLocked ? 2.5 : 1.6;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        obj.trail.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      if (showBoxes) {
        ctx.save();
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = isLocked ? 3 : 1.8;
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);

        if (isLocked) {
          const cx = obj.x + obj.w / 2;
          const cy = obj.y + obj.h / 2;
          ctx.strokeStyle = "rgba(244, 114, 182, 0.75)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, CANVAS_H);
          ctx.moveTo(0, cy);
          ctx.lineTo(CANVAS_W, cy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      if (showLabels) {
        const label = `${formatTrackId(obj.id)} ${obj.cls} ${Math.round(obj.conf * 100)}%`;
        ctx.font = "600 11px JetBrains Mono, monospace";
        const tw = ctx.measureText(label).width + 12;
        const ty = Math.max(20, obj.y - 4);
        ctx.fillStyle = baseColor;
        ctx.fillRect(obj.x, ty - 16, tw, 17);
        ctx.fillStyle = "#080714";
        ctx.fillText(label, obj.x + 6, ty - 4);
      }
    });
  }

  function updateSidebarTelemetry(detections, now) {
    document.getElementById("tracker-fps-badge").textContent = `${Math.round(fpsAvg)} FPS · ${detections.length} Targets`;

    if (now - lastTableUpdate > 160) {
      lastTableUpdate = now;
      const tbody = document.getElementById("tracker-objects-tbody");
      if (tbody) {
        if (detections.length === 0) {
          tbody.innerHTML = `<tr><td colspan="5" class="muted">No active detections above threshold</td></tr>`;
        } else {
          tbody.innerHTML = detections
            .map((d) => {
              const speed = Math.round(Math.hypot(d.vx || 0, d.vy || 0));
              const alert = showRoi && inRoi(d);
              return `
                <tr data-id="${d.id}" class="${lockedId === d.id ? "locked-row" : ""}">
                  <td>${formatTrackId(d.id)}</td>
                  <td>${d.cls}</td>
                  <td>${Math.round(d.conf * 100)}%</td>
                  <td>${speed}px/s</td>
                  <td><span class="zone-badge ${alert ? "alert" : "ok"}">${alert ? "ROI" : "OK"}</span></td>
                </tr>`;
            })
            .join("");
        }
      }
    }

    if (now - lastChartUpdate > 260) {
      lastChartUpdate = now;
      countHistory.push(detections.length);
      if (countHistory.length > 36) countHistory.shift();
      drawSparkline();
    }

    updateLockedBanner();
  }

  function drawSparkline() {
    const canvas = document.getElementById("tracker-chart-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const maxVal = Math.max(6, ...countHistory);
    const barW = w / countHistory.length;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, "#3b82f6");
    grad.addColorStop(0.5, "#d946ef");
    grad.addColorStop(1, "#ec4899");

    countHistory.forEach((v, i) => {
      const bh = (v / maxVal) * (h - 12);
      ctx.fillStyle = grad;
      ctx.fillRect(i * barW + 2, h - bh - 4, Math.max(3, barW - 4), bh);
    });
  }

  function updateLockedBanner() {
    const banner = document.getElementById("tracker-locked-banner");
    const info = document.getElementById("tracker-locked-info");
    const stat = document.getElementById("tracker-lock-stat");
    const target = activeDetections.find((d) => d.id === lockedId);

    if (!target) {
      banner.classList.add("hidden");
      stat.textContent = "Unlocked";
      return;
    }

    banner.classList.remove("hidden");
    const speed = Math.round(Math.hypot(target.vx || 0, target.vy || 0));
    info.textContent = `LOCKED ${formatTrackId(target.id)} · ${target.cls} (${Math.round(target.x)},${Math.round(target.y)}) · ${speed}px/s`;
    stat.textContent = `${formatTrackId(target.id)} ${target.cls}`;
  }

  function stopMediaStream() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    const videoEl = document.getElementById("tracker-video");
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.srcObject = null;
    }
    prevSampleFrame = null;
  }

  async function switchFeed(feed) {
    currentFeed = feed;
    document.querySelectorAll("#tracker-feed-group .pill-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.feed === feed);
    });

    const overlay = document.getElementById("tracker-upload-overlay");
    const caption = document.getElementById("tracker-mode-caption");
    const videoEl = document.getElementById("tracker-video");

    stopMediaStream();
    overlay.classList.add("hidden");
    blobTracks = [];
    imageRegions = [];
    lockedId = null;

    if (feed === "traffic" || feed === "warehouse" || feed === "wildlife") {
      caption.textContent = "Mode: Synthetic Multi-Object Simulation";
      seedSyntheticScene(feed);
      addLogEntry(`Switched feed to ${feed}`);
    } else if (feed === "webcam") {
      caption.textContent = "Mode: Live Webcam Motion-Blob Tracker";
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        window.SynthraApp?.showToast("Webcam API unavailable in this environment");
        return;
      }
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: { width: 960, height: 540 }, audio: false });
        videoEl.srcObject = mediaStream;
        await videoEl.play();
        addLogEntry("Webcam stream started");
      } catch {
        window.SynthraApp?.showToast("Webcam permission denied or no camera found");
        addLogEntry("Webcam unavailable — switch back to a demo feed", true);
      }
    } else if (feed === "upload") {
      caption.textContent = "Mode: Uploaded Media Vision Tracker";
      overlay.classList.remove("hidden");
    }
  }

  function handleUploadedFile(file) {
    if (!file) return;
    const overlay = document.getElementById("tracker-upload-overlay");
    const videoEl = document.getElementById("tracker-video");
    overlay.classList.add("hidden");
    stopMediaStream();
    nextTrackId = 1;
    blobTracks = [];
    imageRegions = [];

    const url = URL.createObjectURL(file);
    if (file.type.startsWith("image/")) {
      uploadedMediaKind = "image";
      const img = new Image();
      img.onload = () => {
        uploadedImage = img;
        detectStaticImageRegions(img);
        addLogEntry(`Analyzed image: ${file.name}`);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } else if (file.type.startsWith("video/")) {
      uploadedMediaKind = "video";
      uploadedImage = null;
      videoEl.src = url;
      videoEl.loop = true;
      videoEl.play().catch(() => {});
      addLogEntry(`Tracking video: ${file.name}`);
    } else {
      window.SynthraApp?.showToast("Please select an image or video file");
    }
  }

  function frameLoop(now) {
    rafId = requestAnimationFrame(frameLoop);

    const activeTab = window.SynthraApp?.getActiveTab?.() || "music";
    if (activeTab !== "tracker") {
      lastFrameTime = now;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    fpsAvg = fpsAvg * 0.9 + (1 / dt) * 0.1;

    const canvas = document.getElementById("tracker-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const videoEl = document.getElementById("tracker-video");

    let rawList = [];

    if (currentFeed === "traffic" || currentFeed === "warehouse" || currentFeed === "wildlife") {
      if (!isPaused) updateSyntheticObjects(dt);
      drawSyntheticBackground(ctx);
      rawList = simObjects;
    } else if (currentFeed === "webcam") {
      if (videoEl && videoEl.readyState >= 2) {
        ctx.drawImage(videoEl, 0, 0, CANVAS_W, CANVAS_H);
        if (!isPaused) detectMotionBlobsFromVideo(videoEl);
        rawList = blobTracks;
      } else {
        ctx.fillStyle = "#080714";
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = "#c4b5fd";
        ctx.font = "500 15px Inter, sans-serif";
        ctx.fillText("Waiting for webcam stream... grant camera access or choose a demo feed.", 210, CANVAS_H / 2);
      }
    } else if (currentFeed === "upload") {
      if (uploadedMediaKind === "image" && uploadedImage) {
        ctx.drawImage(uploadedImage, 0, 0, CANVAS_W, CANVAS_H);
        rawList = imageRegions;
      } else if (uploadedMediaKind === "video" && videoEl && videoEl.readyState >= 2) {
        ctx.drawImage(videoEl, 0, 0, CANVAS_W, CANVAS_H);
        if (!isPaused) detectMotionBlobsFromVideo(videoEl);
        rawList = blobTracks;
      } else {
        ctx.fillStyle = "#080714";
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }
    }

    activeDetections = rawList.filter((d) => d.conf >= confThreshold && !hiddenClasses.has(d.cls));
    if (currentFeed === "webcam" || (currentFeed === "upload" && uploadedMediaKind === "video")) {
      if (Math.random() < 0.15) buildClassFilters();
    }

    renderDetections(ctx, activeDetections);
    updateSidebarTelemetry(activeDetections, now);
  }

  function initTrackerTab() {
    seedSyntheticScene("traffic");
    addLogEntry("Tracker initialized on Urban Traffic feed");

    document.querySelectorAll("#tracker-feed-group .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchFeed(btn.dataset.feed));
    });

    const fileInput = document.getElementById("tracker-file-input");
    document.getElementById("tracker-choose-file-btn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) handleUploadedFile(e.target.files[0]);
    });

    const playBtn = document.getElementById("tracker-play-btn");
    playBtn.addEventListener("click", () => {
      isPaused = !isPaused;
      playBtn.textContent = isPaused ? "Resume Feed" : "Pause Feed";
      const videoEl = document.getElementById("tracker-video");
      if (videoEl && (currentFeed === "webcam" || uploadedMediaKind === "video")) {
        if (isPaused) videoEl.pause();
        else videoEl.play().catch(() => {});
      }
    });

    document.getElementById("tracker-reset-btn").addEventListener("click", () => {
      if (currentFeed === "traffic" || currentFeed === "warehouse" || currentFeed === "wildlife") {
        seedSyntheticScene(currentFeed);
      } else {
        nextTrackId = 1;
        blobTracks = [];
      }
      addLogEntry("Track IDs reset");
      window.SynthraApp?.showToast("Tracker IDs reset");
    });

    document.getElementById("tracker-snapshot-btn").addEventListener("click", () => {
      const canvas = document.getElementById("tracker-canvas");
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `synthra-tracker-${currentFeed}.png`;
      a.click();
      window.SynthraApp?.showToast("Exported annotated PNG snapshot");
    });

    document.getElementById("tracker-conf-slider").addEventListener("input", (e) => {
      confThreshold = Number(e.target.value) / 100;
      document.getElementById("tracker-conf-val").textContent = `${e.target.value}%`;
    });

    document.getElementById("tracker-toggle-boxes").addEventListener("change", (e) => (showBoxes = e.target.checked));
    document.getElementById("tracker-toggle-trails").addEventListener("change", (e) => (showTrails = e.target.checked));
    document.getElementById("tracker-toggle-labels").addEventListener("change", (e) => (showLabels = e.target.checked));
    document.getElementById("tracker-toggle-roi").addEventListener("change", (e) => (showRoi = e.target.checked));

    document.getElementById("tracker-canvas").addEventListener("click", (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

      const hit = activeDetections.find(
        (d) => sx >= d.x && sx <= d.x + d.w && sy >= d.y && sy <= d.y + d.h
      );
      if (hit) {
        lockedId = lockedId === hit.id ? null : hit.id;
        if (lockedId) addLogEntry(`Target ${formatTrackId(hit.id)} (${hit.cls}) locked`);
      } else {
        lockedId = null;
      }
      updateLockedBanner();
    });

    document.getElementById("tracker-objects-tbody").addEventListener("click", (e) => {
      const row = e.target.closest("tr[data-id]");
      if (!row) return;
      const id = Number(row.dataset.id);
      lockedId = lockedId === id ? null : id;
      updateLockedBanner();
    });

    document.getElementById("tracker-unlock-btn").addEventListener("click", () => {
      lockedId = null;
      updateLockedBanner();
    });

    rafId = requestAnimationFrame(frameLoop);
  }

  document.addEventListener("DOMContentLoaded", initTrackerTab);
})();
