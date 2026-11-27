/* Tab 1: AI Music Generation (Prompt -> Multi-Stem Web Audio Output + WAV Export) */
(function () {
  "use strict";

  const SCALES = {
    "D Dorian": { root: 62, intervals: [0, 2, 3, 5, 7, 9, 10], chords: ["Dm9", "G13", "Am7", "Em7"] },
    "C Minor": { root: 60, intervals: [0, 2, 3, 5, 7, 8, 10], chords: ["Cm7", "Abmaj7", "Fm7", "G7sus4"] },
    "F Major": { root: 65, intervals: [0, 2, 4, 5, 7, 9, 11], chords: ["Fmaj9", "Dm7", "Bbmaj7", "C7"] },
    "A Minor": { root: 57, intervals: [0, 2, 3, 5, 7, 8, 10], chords: ["Am9", "Fmaj7", "Dm7", "E7"] },
    "G Mixolydian": { root: 55, intervals: [0, 2, 4, 5, 7, 9, 10], chords: ["G7", "Fmaj7", "Dm7", "Cadd9"] },
    "E Pentatonic": { root: 64, intervals: [0, 3, 5, 7, 10, 12, 15], chords: ["Em7", "G6", "Am9", "Bm7"] }
  };

  const PRESETS = [
    {
      label: "Cyberpunk Chase",
      prompt: "Pulsing analog synthwave with arpeggiated neon basslines, gated snare, and midnight city tension",
      negative: "acoustic guitar, heavy distortion",
      genre: "synthwave",
      key: "C Minor",
      mood: "energetic",
      bpm: 124,
      duration: 30,
      mode: "lead"
    },
    {
      label: "Kyoto Lo-Fi Rain",
      prompt: "Warm dusty Rhodes chords over soft lo-fi hip-hop drums, mellow sub bass, and gentle rain atmosphere",
      negative: "harsh leads, fast EDM",
      genre: "lofi",
      key: "D Dorian",
      mood: "dreamy",
      bpm: 82,
      duration: 30,
      mode: "instrumental"
    },
    {
      label: "Cinematic Horizon",
      prompt: "Expansive ambient orchestral pads with deep brass swells, shimmering high strings, and slow emotional build",
      negative: "trap hi-hats, bright synths",
      genre: "orchestral",
      key: "A Minor",
      mood: "epic",
      bpm: 92,
      duration: 45,
      mode: "instrumental"
    },
    {
      label: "Afro-House Groove",
      prompt: "Sunlit percussive house groove with bouncy marimba plucks, warm organ chords, and rolling sub bass",
      negative: "dark drones",
      genre: "house",
      key: "G Mixolydian",
      mood: "energetic",
      bpm: 120,
      duration: 30,
      mode: "lead"
    },
    {
      label: "Deep Focus Study",
      prompt: "Minimalist glass-marimba arpeggios, soft felt piano harmonies, and unobtrusive ambient texture for coding",
      negative: "loud drums, sudden drops",
      genre: "ambient",
      key: "E Pentatonic",
      mood: "focus",
      bpm: 76,
      duration: 45,
      mode: "instrumental"
    }
  ];

  const GENRE_STYLES = {
    synthwave: { bassWave: "sawtooth", padWave: "sawtooth", leadWave: "square", drumStyle: "driving" },
    lofi: { bassWave: "sine", padWave: "triangle", leadWave: "sine", drumStyle: "chill" },
    ambient: { bassWave: "sine", padWave: "sine", leadWave: "triangle", drumStyle: "sparse" },
    house: { bassWave: "triangle", padWave: "sawtooth", leadWave: "triangle", drumStyle: "fourOnFloor" },
    jazz: { bassWave: "triangle", padWave: "sine", leadWave: "sine", drumStyle: "swing" },
    orchestral: { bassWave: "sawtooth", padWave: "sawtooth", leadWave: "triangle", drumStyle: "cinematic" }
  };

  let tracks = [];
  let activeTrack = null;
  let audioCtx = null;
  let masterGain = null;
  let stemGains = {};
  let noiseBuffer = null;

  let isPlaying = false;
  let loopEnabled = true;
  let currentStep = 0;
  let elapsedSec = 0;
  let schedulerTimer = null;
  let animFrameId = null;
  let nextStepTime = 0;
  let lastTickTime = 0;

  const stemState = {
    drums: { level: 0.85, muted: false },
    bass: { level: 0.85, muted: false },
    chords: { level: 0.85, muted: false },
    lead: { level: 0.8, muted: false }
  };

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRandom(seed) {
    let s = seed || 1;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function buildTrackTitle(prompt, genre, mood) {
    const words = prompt
      .replace(/[^a-zA-Z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !["with", "over", "that", "this", "from", "into", "soft", "warm", "deep"].includes(w.toLowerCase()));
    if (words.length >= 2) {
      const w1 = words[0][0].toUpperCase() + words[0].slice(1).toLowerCase();
      const w2 = words[1][0].toUpperCase() + words[1].slice(1).toLowerCase();
      return `${w1} ${w2}`;
    }
    const genreName = genre[0].toUpperCase() + genre.slice(1);
    const moodName = mood[0].toUpperCase() + mood.slice(1);
    return `${moodName} ${genreName} Echo`;
  }

  function createTrackSpec({ prompt, negative, genre, key, mood, bpm, duration, mode, idOverride, titleOverride }) {
    const seed = hashString(`${prompt}|${genre}|${key}|${mood}|${bpm}`);
    const rand = seededRandom(seed);
    const scaleInfo = SCALES[key] || SCALES["D Dorian"];
    const bars = 76;
    const waveform = [];
    for (let i = 0; i < bars; i++) {
      const pos = i / bars;
      const env = pos < 0.14 ? 0.35 + pos * 3.5 : pos > 0.84 ? 0.9 - (pos - 0.84) * 3.5 : 0.72 + Math.sin(pos * Math.PI * 3) * 0.18;
      const val = Math.min(1, Math.max(0.18, env * (0.68 + rand() * 0.42)));
      waveform.push(Number(val.toFixed(3)));
    }

    // Generate 16-step melodic pattern within chosen scale
    const melodyPattern = [];
    for (let step = 0; step < 16; step++) {
      const active = mode === "lead" ? rand() > 0.28 : rand() > 0.45;
      if (!active) {
        melodyPattern.push(null);
      } else {
        const degree = Math.floor(rand() * scaleInfo.intervals.length);
        const octaveOffset = rand() > 0.65 ? 12 : 0;
        melodyPattern.push(scaleInfo.root + scaleInfo.intervals[degree] + octaveOffset);
      }
    }

    return {
      id: idOverride || `GEN-${String(tracks.length + 1).padStart(3, "0")}`,
      title: titleOverride || buildTrackTitle(prompt, genre, mood),
      prompt: prompt.trim(),
      negative: (negative || "").trim(),
      genre,
      key,
      mood,
      bpm: Number(bpm),
      duration: Number(duration),
      mode,
      seed,
      chords: scaleInfo.chords,
      scaleRoot: scaleInfo.root,
      scaleIntervals: scaleInfo.intervals,
      melodyPattern,
      waveform,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
  }

  function drawCoverArt(track) {
    const canvas = document.getElementById("music-cover-canvas");
    if (!canvas || !track) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const rand = seededRandom(track.seed);

    const palettes = {
      synthwave: ["#1e1b4b", "#8b5cf6", "#ec4899"],
      lofi: ["#0f172a", "#3b82f6", "#d946ef"],
      ambient: ["#172554", "#6366f1", "#f472b6"],
      house: ["#1e1b4b", "#3b82f6", "#ec4899"],
      jazz: ["#2e1065", "#a855f7", "#fb7185"],
      orchestral: ["#090d2c", "#3b82f6", "#d946ef"]
    };
    const pal = palettes[track.genre] || palettes.synthwave;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(0.55, pal[1]);
    grad.addColorStop(1, pal[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Geometric rings & waveform bars
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = "#ffffff";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(w * (0.3 + rand() * 0.4), h * (0.3 + rand() * 0.4), 14 + i * 11, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "#ffffff";
    const count = 9;
    const barW = 4;
    const gap = (w - 28 - count * barW) / (count - 1);
    for (let i = 0; i < count; i++) {
      const bh = 12 + rand() * 40;
      const x = 14 + i * (barW + gap);
      const y = (h - bh) / 2;
      ctx.fillRect(x, y, barW, bh);
    }
    ctx.globalAlpha = 1;
  }

  function drawWaveform() {
    const canvas = document.getElementById("music-waveform-canvas");
    if (!canvas || !activeTrack) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bars = activeTrack.waveform;
    const progress = Math.min(1, elapsedSec / activeTrack.duration);
    const barStep = w / bars.length;
    const barW = Math.max(3, barStep * 0.58);

    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const unplayedColor = isDark ? "rgba(167, 139, 250, 0.25)" : "rgba(109, 40, 217, 0.22)";
    const activeGrad = ctx.createLinearGradient(0, 0, w, 0);
    activeGrad.addColorStop(0, "#3b82f6");
    activeGrad.addColorStop(0.45, "#8b5cf6");
    activeGrad.addColorStop(0.75, "#d946ef");
    activeGrad.addColorStop(1, "#ec4899");

    for (let i = 0; i < bars.length; i++) {
      const ratio = i / bars.length;
      const pulse = isPlaying && Math.abs(ratio - progress) < 0.03 ? 1.15 : 1;
      const amp = Math.min(1, bars[i] * pulse);
      const bh = Math.max(8, amp * (h - 14));
      const x = i * barStep + (barStep - barW) / 2;
      const y = (h - bh) / 2;

      ctx.fillStyle = ratio <= progress ? activeGrad : unplayedColor;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barW, bh, 3);
      } else {
        ctx.rect(x, y, barW, bh);
      }
      ctx.fill();
    }

    // Playhead line
    const headX = progress * w;
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(Math.max(0, headX - 1), 4, 2, h - 8);
  }

  function ensureAudioGraph() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      const volSlider = document.getElementById("music-volume");
      masterGain.gain.value = volSlider ? Number(volSlider.value) : 0.8;
      masterGain.connect(audioCtx.destination);

      ["drums", "bass", "chords", "lead"].forEach((stem) => {
        const g = audioCtx.createGain();
        g.gain.value = stemState[stem].muted ? 0 : stemState[stem].level;
        g.connect(masterGain);
        stemGains[stem] = g;
      });

      // Create reusable noise buffer for snares/hats
      const length = audioCtx.sampleRate * 0.4;
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return true;
  }

  function scheduleStepToGraph(ctx, destMap, nBuffer, track, stepIndex, time, stepDur) {
    const style = GENRE_STYLES[track.genre] || GENRE_STYLES.synthwave;
    const barIdx = Math.floor(stepIndex / 16) % 4;
    const stepInBar = stepIndex % 16;

    // 1. Drums
    const kickSteps =
      style.drumStyle === "fourOnFloor"
        ? [0, 4, 8, 12]
        : style.drumStyle === "sparse"
        ? [0]
        : [0, 6, 10];
    if (kickSteps.includes(stepInBar)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
      g.gain.setValueAtTime(0.55, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(g).connect(destMap.drums);
      osc.start(time);
      osc.stop(time + 0.19);
    }

    if (style.drumStyle !== "sparse" && (stepInBar === 4 || stepInBar === 12)) {
      const src = ctx.createBufferSource();
      src.buffer = nBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 950;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      src.connect(filter).connect(g).connect(destMap.drums);
      src.start(time);
      src.stop(time + 0.13);
    }

    if (stepInBar % 2 === 0 && style.drumStyle !== "cinematic") {
      const src = ctx.createBufferSource();
      src.buffer = nBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 5500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(stepInBar % 4 === 2 ? 0.11 : 0.06, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      src.connect(filter).connect(g).connect(destMap.drums);
      src.start(time);
      src.stop(time + 0.05);
    }

    // Root note offsets for 4-bar chord cycle
    const chordRootShift = [0, 5, 3, 7][barIdx];
    const bassMidi = track.scaleRoot - 24 + chordRootShift;

    // 2. Bass
    if (stepInBar % 4 === 0 || (style.drumStyle === "driving" && stepInBar % 2 === 0)) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = style.bassWave;
      osc.frequency.setValueAtTime(midiToFreq(bassMidi), time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(380, time);
      g.gain.setValueAtTime(0.32, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 1.6);
      osc.connect(filter).connect(g).connect(destMap.bass);
      osc.start(time);
      osc.stop(time + stepDur * 1.7);
    }

    // 3. Chords / Pad on beat 1 of each bar
    if (stepInBar === 0) {
      const triad = [0, track.scaleIntervals[2], track.scaleIntervals[4]];
      triad.forEach((semi) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = style.padWave;
        osc.frequency.setValueAtTime(midiToFreq(track.scaleRoot - 12 + chordRootShift + semi), time);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(track.mood === "dreamy" ? 1100 : 1850, time);
        const dur = stepDur * 15;
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.11, time + 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(filter).connect(g).connect(destMap.chords);
        osc.start(time);
        osc.stop(time + dur + 0.05);
      });
    }

    // 4. Lead / Arp
    const leadMidi = track.melodyPattern[stepInBar];
    if (leadMidi !== null) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = style.leadWave;
      osc.frequency.setValueAtTime(midiToFreq(leadMidi + (barIdx % 2 === 1 ? 2 : 0)), time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, time);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.15, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 1.4);
      osc.connect(filter).connect(g).connect(destMap.lead);
      osc.start(time);
      osc.stop(time + stepDur * 1.5);
    }
  }

  function updateTransportUI() {
    const playBtn = document.getElementById("music-play-btn");
    if (playBtn) {
      playBtn.classList.toggle("is-playing", isPlaying);
      playBtn.querySelector(".icon-play")?.classList.toggle("hidden", isPlaying);
      playBtn.querySelector(".icon-pause")?.classList.toggle("hidden", !isPlaying);
    }
    const cover = document.getElementById("music-cover-canvas");
    if (cover) cover.classList.toggle("is-playing", isPlaying);
    const timeEl = document.getElementById("music-timecode");
    if (timeEl && activeTrack) {
      timeEl.textContent = `${formatTime(elapsedSec)} / ${formatTime(activeTrack.duration)}`;
    }
    drawWaveform();
  }

  function stopPlayback(resetPos = false) {
    isPlaying = false;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (resetPos) {
      elapsedSec = 0;
      currentStep = 0;
    }
    updateTransportUI();
  }

  function startPlayback() {
    if (!activeTrack) return;
    if (!ensureAudioGraph()) {
      window.SynthraApp?.showToast("Web Audio API is unavailable in this browser");
      return;
    }
    if (elapsedSec >= activeTrack.duration) {
      elapsedSec = 0;
      currentStep = 0;
    }

    isPlaying = true;
    const stepDur = 60 / activeTrack.bpm / 4; // 16th-note step
    nextStepTime = audioCtx.currentTime + 0.04;
    lastTickTime = performance.now();

    schedulerTimer = setInterval(() => {
      if (!isPlaying || !audioCtx) return;
      while (nextStepTime < audioCtx.currentTime + 0.14) {
        scheduleStepToGraph(audioCtx, stemGains, noiseBuffer, activeTrack, currentStep, nextStepTime, stepDur);
        nextStepTime += stepDur;
        currentStep++;
      }
    }, 35);

    const tick = (now) => {
      if (!isPlaying) return;
      const dt = (now - lastTickTime) / 1000;
      lastTickTime = now;
      elapsedSec += dt;

      if (elapsedSec >= activeTrack.duration) {
        if (loopEnabled) {
          elapsedSec = 0;
          currentStep = 0;
        } else {
          stopPlayback(true);
          return;
        }
      }
      updateTransportUI();
      animFrameId = requestAnimationFrame(tick);
    };
    animFrameId = requestAnimationFrame(tick);
    updateTransportUI();
  }

  function audioBufferToWavBlob(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const length = buffer.length * numChannels * 2;
    const arrayBuffer = new ArrayBuffer(44 + length);
    const view = new DataView(arrayBuffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + length, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, length, true);

    const channels = [];
    for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c));
    let offset = 44;
    for (let i = 0; i < buffer.length; i++) {
      for (let c = 0; c < numChannels; c++) {
        const sample = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([arrayBuffer], { type: "audio/wav" });
  }

  async function exportCurrentTrackWav() {
    if (!activeTrack) return;
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtx) {
      window.SynthraApp?.showToast("Offline WAV rendering is unsupported here");
      return;
    }

    const btn = document.getElementById("music-export-wav");
    if (btn) btn.disabled = true;
    window.SynthraApp?.showToast("Rendering 16-bit WAV...");

    try {
      const sampleRate = 44100;
      const totalSamples = Math.floor(sampleRate * activeTrack.duration);
      const offline = new OfflineCtx(2, totalSamples, sampleRate);
      const oMaster = offline.createGain();
      oMaster.gain.value = 0.8;
      oMaster.connect(offline.destination);

      const oStems = {};
      ["drums", "bass", "chords", "lead"].forEach((s) => {
        const g = offline.createGain();
        g.gain.value = stemState[s].muted ? 0 : stemState[s].level;
        g.connect(oMaster);
        oStems[s] = g;
      });

      const nBuf = offline.createBuffer(1, sampleRate * 0.4, sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nData.length; i++) nData[i] = Math.random() * 2 - 1;

      const stepDur = 60 / activeTrack.bpm / 4;
      let t = 0.02;
      let step = 0;
      while (t < activeTrack.duration - 0.1) {
        scheduleStepToGraph(offline, oStems, nBuf, activeTrack, step, t, stepDur);
        t += stepDur;
        step++;
      }

      const rendered = await offline.startRendering();
      const wavBlob = audioBufferToWavBlob(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeTrack.title.toLowerCase().replace(/\s+/g, "-")}.wav`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      window.SynthraApp?.showToast(`Exported ${a.download}`);
    } catch (err) {
      console.error(err);
      window.SynthraApp?.showToast("WAV export failed");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function loadTrackIntoStudio(track) {
    stopPlayback(true);
    activeTrack = track;

    document.getElementById("music-track-id").textContent = track.id;
    document.getElementById("music-track-title").textContent = track.title;
    document.getElementById("music-track-prompt").textContent = `"${track.prompt}"`;

    const metaEl = document.getElementById("music-track-meta");
    metaEl.innerHTML = [
      `${track.bpm} BPM`,
      track.key,
      track.genre.toUpperCase(),
      track.mood,
      `${track.duration}s`
    ]
      .map((item) => `<span class="meta-pill">${item}</span>`)
      .join("");

    const chordsEl = document.getElementById("music-chords-badge");
    chordsEl.innerHTML = track.chords.map((c) => `<span class="chord-pill">${c}</span>`).join("");

    const structEl = document.getElementById("music-structure-bar");
    const segs = ["Intro", "Groove", "Peak", "Outro"];
    structEl.innerHTML = segs.map((s) => `<div class="structure-seg">${s}</div>`).join("");

    drawCoverArt(track);
    updateTransportUI();
    renderHistory();
  }

  function renderHistory() {
    const list = document.getElementById("music-history-list");
    const count = document.getElementById("music-history-count");
    if (!list) return;

    if (count) count.textContent = `${tracks.length} track${tracks.length === 1 ? "" : "s"}`;
    list.innerHTML = "";

    tracks.forEach((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `history-item ${activeTrack && activeTrack.id === t.id ? "active" : ""}`;
      btn.innerHTML = `
        <div>
          <div class="history-item-title">${t.title} <span class="mono-tag">${t.id}</span></div>
          <div class="history-item-sub">${t.prompt}</div>
        </div>
        <span class="meta-pill">${t.bpm} BPM · ${t.duration}s</span>
      `;
      btn.addEventListener("click", () => loadTrackIntoStudio(t));
      list.appendChild(btn);
    });
  }

  function applyPreset(preset) {
    document.getElementById("music-prompt").value = preset.prompt;
    document.getElementById("music-negative-prompt").value = preset.negative;
    document.getElementById("music-genre").value = preset.genre;
    document.getElementById("music-key").value = preset.key;
    document.getElementById("music-bpm").value = preset.bpm;
    document.getElementById("music-bpm-val").textContent = `${preset.bpm} BPM`;
    document.getElementById("music-duration").value = String(preset.duration);

    document.querySelectorAll("#music-mood-group .pill-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mood === preset.mood);
    });
    document.querySelectorAll("#music-mode-group .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === preset.mode);
    });
  }

  function runGeneration() {
    const promptInput = document.getElementById("music-prompt");
    const prompt = promptInput.value.trim();
    if (!prompt) {
      window.SynthraApp?.showToast("Enter a music prompt first or pick a preset");
      promptInput.focus();
      return;
    }

    const activeMoodBtn = document.querySelector("#music-mood-group .pill-btn.active");
    const activeModeBtn = document.querySelector("#music-mode-group .seg-btn.active");

    const params = {
      prompt,
      negative: document.getElementById("music-negative-prompt").value,
      genre: document.getElementById("music-genre").value,
      key: document.getElementById("music-key").value,
      mood: activeMoodBtn ? activeMoodBtn.dataset.mood : "dreamy",
      bpm: document.getElementById("music-bpm").value,
      duration: document.getElementById("music-duration").value,
      mode: activeModeBtn ? activeModeBtn.dataset.mode : "instrumental"
    };

    const genBtn = document.getElementById("music-generate-btn");
    const progressWrap = document.getElementById("music-gen-progress");
    const fill = document.getElementById("music-gen-fill");
    const stage = document.getElementById("music-gen-stage");

    genBtn.disabled = true;
    progressWrap.classList.remove("hidden");

    const stages = [
      { pct: 24, text: "Tokenizing prompt & musical descriptors..." },
      { pct: 56, text: "Composing chord progression & bassline..." },
      { pct: 84, text: "Synthesizing 4-stem polyphonic arrangement..." },
      { pct: 100, text: "Mastering output buffer..." }
    ];

    let idx = 0;
    const stepStage = () => {
      const s = stages[idx];
      fill.style.width = `${s.pct}%`;
      stage.textContent = s.text;
      idx++;
      if (idx < stages.length) {
        setTimeout(stepStage, 220);
      } else {
        setTimeout(() => {
          const newTrack = createTrackSpec(params);
          tracks.unshift(newTrack);
          loadTrackIntoStudio(newTrack);
          genBtn.disabled = false;
          progressWrap.classList.add("hidden");
          fill.style.width = "0%";
          window.SynthraApp?.showToast(`Generated "${newTrack.title}"`);
          startPlayback();
        }, 200);
      }
    };
    stepStage();
  }

  function initMusicTab() {
    const presetsEl = document.getElementById("music-presets");
    PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = p.label;
      btn.addEventListener("click", () => applyPreset(p));
      presetsEl.appendChild(btn);
    });

    // Apply first preset into form inputs cleanly
    applyPreset(PRESETS[1]);

    // Seed 2 initial outputs so output studio is rich immediately
    const seed1 = createTrackSpec({
      prompt: PRESETS[0].prompt,
      negative: PRESETS[0].negative,
      genre: PRESETS[0].genre,
      key: PRESETS[0].key,
      mood: PRESETS[0].mood,
      bpm: PRESETS[0].bpm,
      duration: PRESETS[0].duration,
      mode: PRESETS[0].mode,
      idOverride: "GEN-001",
      titleOverride: "Midnight Neon Drift"
    });
    const seed2 = createTrackSpec({
      prompt: PRESETS[1].prompt,
      negative: PRESETS[1].negative,
      genre: PRESETS[1].genre,
      key: PRESETS[1].key,
      mood: PRESETS[1].mood,
      bpm: PRESETS[1].bpm,
      duration: PRESETS[1].duration,
      mode: PRESETS[1].mode,
      idOverride: "GEN-002",
      titleOverride: "Kyoto Lo-Fi Rain"
    });
    tracks = [seed2, seed1];
    loadTrackIntoStudio(seed2);

    // Controls bindings
    document.getElementById("music-clear-prompt").addEventListener("click", () => {
      document.getElementById("music-prompt").value = "";
      document.getElementById("music-prompt").focus();
    });

    document.getElementById("music-bpm").addEventListener("input", (e) => {
      document.getElementById("music-bpm-val").textContent = `${e.target.value} BPM`;
    });

    document.querySelectorAll("#music-mood-group .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#music-mood-group .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    document.querySelectorAll("#music-mode-group .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#music-mode-group .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    document.getElementById("music-generate-btn").addEventListener("click", runGeneration);

    document.getElementById("music-play-btn").addEventListener("click", () => {
      if (isPlaying) stopPlayback(false);
      else startPlayback();
    });

    const loopBtn = document.getElementById("music-loop-btn");
    loopBtn.addEventListener("click", () => {
      loopEnabled = !loopEnabled;
      loopBtn.setAttribute("aria-pressed", String(loopEnabled));
      window.SynthraApp?.showToast(loopEnabled ? "Loop enabled" : "Loop disabled");
    });

    document.getElementById("music-volume").addEventListener("input", (e) => {
      if (masterGain) masterGain.gain.value = Number(e.target.value);
    });

    // Click waveform to seek
    document.getElementById("music-waveform-canvas").addEventListener("click", (e) => {
      if (!activeTrack) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      elapsedSec = ratio * activeTrack.duration;
      currentStep = Math.floor(elapsedSec / (60 / activeTrack.bpm / 4));
      updateTransportUI();
    });

    // 4-Stem Mixer sliders & mute toggles
    document.querySelectorAll(".stem-slider").forEach((slider) => {
      slider.addEventListener("input", (e) => {
        const stem = e.target.dataset.stem;
        stemState[stem].level = Number(e.target.value);
        if (stemGains[stem] && !stemState[stem].muted) {
          stemGains[stem].gain.value = stemState[stem].level;
        }
      });
    });

    document.querySelectorAll(".stem-mute-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const stem = btn.dataset.stem;
        stemState[stem].muted = !stemState[stem].muted;
        const card = btn.closest(".stem-card");
        card.classList.toggle("muted-stem", stemState[stem].muted);
        btn.textContent = stemState[stem].muted ? "MUTED" : "ON";
        if (stemGains[stem]) {
          stemGains[stem].gain.value = stemState[stem].muted ? 0 : stemState[stem].level;
        }
      });
    });

    document.getElementById("music-export-wav").addEventListener("click", exportCurrentTrackWav);
    document.getElementById("music-copy-spec").addEventListener("click", () => {
      if (!activeTrack) return;
      const spec = JSON.stringify(
        {
          id: activeTrack.id,
          title: activeTrack.title,
          prompt: activeTrack.prompt,
          negativePrompt: activeTrack.negative,
          genre: activeTrack.genre,
          mood: activeTrack.mood,
          key: activeTrack.key,
          bpm: activeTrack.bpm,
          durationSec: activeTrack.duration,
          chords: activeTrack.chords
        },
        null,
        2
      );
      window.SynthraApp?.copyText(spec, "Copied track prompt JSON");
    });

    // Re-draw waveform if theme toggles or tab becomes active
    window.SynthraApp?.onTabChange((tab) => {
      if (tab === "music") drawWaveform();
    });
  }

  document.addEventListener("DOMContentLoaded", initMusicTab);
})();
