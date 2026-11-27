/* Tab 4: Intelligent FAQ Chatbot & Searchable Knowledge Base */
(function () {
  "use strict";

  const FAQ_ITEMS = [
    {
      id: "faq-music-how",
      cat: "music",
      q: "How does the AI Music Generator turn prompts into audio?",
      a: "It analyzes your prompt descriptors, genre, musical key, mood, and BPM to compose a 4-bar chord progression, bassline, arpeggiated melody, and rhythmic drum groove synthesized live via the Web Audio API.",
      keywords: ["music", "prompt", "generate", "audio", "synth", "how", "work", "compose"],
      targetTab: "music",
      targetLabel: "Open Music Gen"
    },
    {
      id: "faq-music-wav",
      cat: "music",
      q: "Can I download or export generated music as a WAV file?",
      a: "Yes! Click 'Export WAV Audio' below the player in the Music Gen tab. It renders your current stem mix offline into a 16-bit PCM stereo .wav file ready for DAWs or video editors.",
      keywords: ["export", "wav", "download", "save", "file", "audio", "pcm"],
      targetTab: "music",
      targetLabel: "Go to Music Export"
    },
    {
      id: "faq-music-stems",
      cat: "music",
      q: "What can I control in the 4-Stem Mixer?",
      a: "You can isolate, mute, or balance Drums, Bass, Chords/Pad, and Lead/Arp independently in real time while the track plays—and those stem levels are also preserved when exporting to WAV.",
      keywords: ["stem", "stems", "mixer", "mute", "drums", "bass", "chords", "lead"],
      targetTab: "music",
      targetLabel: "Try Stem Mixer"
    },
    {
      id: "faq-music-seek",
      cat: "music",
      q: "How do I scrub or loop a generated track?",
      a: "Click anywhere along the waveform visualizer to seek to that timestamp, and toggle the Loop icon next to the volume slider to repeat seamlessly.",
      keywords: ["waveform", "seek", "scrub", "loop", "repeat", "play", "pause"],
      targetTab: "music",
      targetLabel: "Open Player"
    },
    {
      id: "faq-trans-langs",
      cat: "translator",
      q: "Which languages and scripts does the Translator support?",
      a: "It supports 11 languages: English, Spanish, French, German, Hindi, Japanese, Korean, Arabic (with automatic RTL layout), Portuguese, Italian, and Simplified Chinese, with phonetic romanization for non-Latin scripts.",
      keywords: ["language", "languages", "hindi", "japanese", "korean", "arabic", "chinese", "spanish", "romanization", "transliteration"],
      targetTab: "translator",
      targetLabel: "Open Translator"
    },
    {
      id: "faq-trans-tone",
      cat: "translator",
      q: "What do the Natural, Formal, Casual, and Technical tones do?",
      a: "The tone selector adjusts register, honorifics, and phrasing style—useful for switching between polite business phrasing and everyday conversational wording.",
      keywords: ["tone", "formal", "casual", "natural", "technical", "register", "polite"],
      targetTab: "translator",
      targetLabel: "Switch Tone"
    },
    {
      id: "faq-trans-speech",
      cat: "translator",
      q: "Does the Translator support voice input and spoken audio?",
      a: "Yes. Click the speaker icon to hear source or translated text via Web Speech TTS (with 1.0x / 0.8x speed toggle), or click the microphone button for voice dictation in supported browsers.",
      keywords: ["voice", "speech", "tts", "speak", "mic", "microphone", "dictation", "pronounce"],
      targetTab: "translator",
      targetLabel: "Try Voice & TTS"
    },
    {
      id: "faq-trans-phrasebook",
      cat: "translator",
      q: "How do I save favorite translations to the phrasebook?",
      a: "Click the star icon in the output card header to bookmark any translation. Switch between 'All' and 'Saved' in the History & Saved Phrasebook card below.",
      keywords: ["save", "star", "phrasebook", "bookmark", "history", "glossary"],
      targetTab: "translator",
      targetLabel: "View Phrasebook"
    },
    {
      id: "faq-tracker-feeds",
      cat: "tracker",
      q: "What input sources work with the Object Tracker?",
      a: "You can test three built-in computer-vision scenes (Urban Traffic, Warehouse Robotics, Wildlife Aerial), connect your Live Webcam, or upload a local image or video file.",
      keywords: ["tracker", "object", "webcam", "camera", "upload", "video", "image", "feed", "traffic", "warehouse"],
      targetTab: "tracker",
      targetLabel: "Open Object Tracker"
    },
    {
      id: "faq-tracker-roi",
      cat: "tracker",
      q: "How does the ROI Alert Zone work?",
      a: "ROI Zone A is a monitored geofence rectangle inside the viewport. Whenever a tracked target's center enters the zone, its bounding box turns red, the Zone badge changes to ROI, and an alert is logged.",
      keywords: ["roi", "zone", "alert", "geofence", "intrusion", "red", "alarm"],
      targetTab: "tracker",
      targetLabel: "Inspect ROI Zone"
    },
    {
      id: "faq-tracker-lock",
      cat: "tracker",
      q: "How do I lock onto a specific tracked object?",
      a: "Click directly on any bounding box inside the canvas viewport—or click a row in the Tracked Objects telemetry table—to engage reticle lock and inspect live coordinates and speed.",
      keywords: ["lock", "target", "click", "reticle", "coordinates", "speed", "id"],
      targetTab: "tracker",
      targetLabel: "Test Target Lock"
    },
    {
      id: "faq-privacy",
      cat: "general",
      q: "Is my webcam video, audio, or text uploaded to an external server?",
      a: "No. All four tabs—Web Audio music synthesis, client-side translation, webcam/media object tracking, and FAQ retrieval—run 100% locally in your browser with zero external uploads.",
      keywords: ["privacy", "local", "server", "upload", "data", "offline", "security", "safe"],
      targetTab: null,
      targetLabel: null
    },
    {
      id: "faq-shortcuts",
      cat: "general",
      q: "What keyboard shortcuts are available in Synthra Studio?",
      a: "Press keys 1, 2, 3, or 4 (when not typing in a text box) to jump between Music Gen, Translator, Object Tracker, and FAQ Chatbot. Press Space in Music Gen to play/pause, or ? to open the shortcuts dialog.",
      keywords: ["shortcut", "shortcuts", "keyboard", "key", "keys", "space", "tab", "switch"],
      targetTab: null,
      targetLabel: null
    },
    {
      id: "faq-theme",
      cat: "general",
      q: "Can I switch between Dark and Light mode?",
      a: "Yes! Click the Sun/Moon icon in the top-right header bar to switch themes. Your preference is saved automatically in localStorage.",
      keywords: ["theme", "dark", "light", "mode", "color", "appearance"],
      targetTab: null,
      targetLabel: null
    }
  ];

  const SUGGESTED_PROMPTS = [
    "How do I export music as WAV?",
    "Which languages support transliteration?",
    "How does the Object Tracker ROI zone work?",
    "Is my webcam data uploaded anywhere?",
    "What keyboard shortcuts exist?"
  ];

  let activeCategory = "all";
  let searchQuery = "";
  let chatHistory = [];
  let lastMatchedItem = null;

  function scoreMatch(query, item) {
    const q = query.toLowerCase().trim();
    if (!q) return 0;
    const words = q.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1);
    let score = 0;

    const fullText = `${item.q} ${item.a} ${item.keywords.join(" ")}`.toLowerCase();
    if (fullText.includes(q)) score += 12;

    words.forEach((w) => {
      if (item.keywords.includes(w)) score += 5;
      else if (item.q.toLowerCase().includes(w)) score += 3;
      else if (item.a.toLowerCase().includes(w)) score += 1.5;
    });

    return score;
  }

  function generateBotReply(userText) {
    const q = userText.toLowerCase().trim();

    if (/^(hi|hello|hey|good morning|good evening|hola|namaste)\b/.test(q)) {
      return {
        text: "Hello! I'm Synthra Assistant. Ask me anything about generating music prompts, translating languages, tracking objects in video/webcam, or keyboard shortcuts.",
        item: null
      };
    }

    if (/\b(thanks|thank you|thx|awesome|cool|nice)\b/.test(q)) {
      return {
        text: "You're welcome! Let me know if you want to explore any other tool in Synthra Studio.",
        item: null
      };
    }

    if (/\b(more|details|explain|how do i try|open it)\b/.test(q) && lastMatchedItem) {
      return {
        text: `Here is more context on "${lastMatchedItem.q}": ${lastMatchedItem.a}`,
        item: lastMatchedItem
      };
    }

    let best = null;
    let bestScore = 0;
    const runnerUps = [];

    FAQ_ITEMS.forEach((item) => {
      const s = scoreMatch(q, item);
      if (s > bestScore) {
        if (best) runnerUps.push(best);
        bestScore = s;
        best = item;
      } else if (s >= 3) {
        runnerUps.push(item);
      }
    });

    if (best && bestScore >= 3) {
      lastMatchedItem = best;
      const related = runnerUps.slice(0, 2).map((r) => r.q);
      return {
        text: best.a,
        item: best,
        related
      };
    }

    return {
      text: "I couldn't find an exact FAQ match for that wording, but I specialize in Music Generation, Language Translation, Object Tracking, Privacy, and Shortcuts. Try one of the topics below or search the FAQ directory on the left!",
      item: null,
      related: [
        "How do I export generated music as a WAV file?",
        "What input sources work with the Object Tracker?",
        "Which languages and scripts does the Translator support?"
      ]
    };
  }

  function renderFaqList() {
    const listEl = document.getElementById("faq-list");
    const countStat = document.getElementById("faq-count-stat");
    if (!listEl) return;

    const filtered = FAQ_ITEMS.filter((item) => {
      const catOk = activeCategory === "all" || item.cat === activeCategory;
      const qOk =
        !searchQuery ||
        item.q.toLowerCase().includes(searchQuery) ||
        item.a.toLowerCase().includes(searchQuery) ||
        item.keywords.some((k) => k.includes(searchQuery));
      return catOk && qOk;
    });

    if (countStat) countStat.textContent = `${FAQ_ITEMS.length} Articles`;

    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="muted" style="padding:12px;">No FAQ entries matched "${searchQuery}".</p>`;
      return;
    }

    listEl.innerHTML = "";
    filtered.forEach((item) => {
      const card = document.createElement("div");
      card.className = "faq-item";
      card.innerHTML = `
        <button type="button" class="faq-q-btn" aria-expanded="false">
          <span>${item.q}</span>
          <svg class="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="faq-answer-wrap">
          <p>${item.a}</p>
          <div class="faq-answer-actions">
            ${
              item.targetTab
                ? `<button type="button" class="text-btn jump-link" data-tab="${item.targetTab}">${item.targetLabel} →</button>`
                : `<span></span>`
            }
            <button type="button" class="ghost-btn compact ask-bot-btn">Ask Bot</button>
          </div>
        </div>
      `;

      const qBtn = card.querySelector(".faq-q-btn");
      qBtn.addEventListener("click", () => {
        const willOpen = !card.classList.contains("open");
        card.classList.toggle("open", willOpen);
        qBtn.setAttribute("aria-expanded", String(willOpen));
      });

      const askBtn = card.querySelector(".ask-bot-btn");
      askBtn.addEventListener("click", () => sendUserMessage(item.q));

      const jumpBtn = card.querySelector(".jump-link");
      if (jumpBtn) {
        jumpBtn.addEventListener("click", () => window.SynthraApp?.switchTab(jumpBtn.dataset.tab));
      }

      listEl.appendChild(card);
    });
  }

  function appendMessageElement(role, contentHtml, meta = {}) {
    const container = document.getElementById("chat-messages");
    if (!container) return;

    const msgWrap = document.createElement("div");
    msgWrap.className = `chat-msg ${role}`;
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = contentHtml;

    if (role === "bot" && meta.item && meta.item.targetTab) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "msg-jump-btn";
      jump.textContent = `${meta.item.targetLabel} →`;
      jump.addEventListener("click", () => window.SynthraApp?.switchTab(meta.item.targetTab));
      bubble.appendChild(document.createElement("br"));
      bubble.appendChild(jump);
    }

    if (role === "bot" && meta.related && meta.related.length) {
      const relList = document.createElement("ul");
      meta.related.forEach((rq) => {
        const li = document.createElement("li");
        const link = document.createElement("button");
        link.type = "button";
        link.className = "text-btn";
        link.textContent = rq;
        link.addEventListener("click", () => sendUserMessage(rq));
        li.appendChild(link);
        relList.appendChild(li);
      });
      bubble.appendChild(relList);
    }

    const footer = document.createElement("div");
    footer.className = "msg-footer";
    footer.innerHTML = `<span>${role === "user" ? "You" : "Synthra Bot"} · ${time}</span>`;

    if (role === "bot" && !meta.isWelcome) {
      const up = document.createElement("button");
      up.type = "button";
      up.className = "fb-btn";
      up.textContent = "Helpful";
      const down = document.createElement("button");
      down.type = "button";
      down.className = "fb-btn";
      down.textContent = "Not helpful";

      up.addEventListener("click", () => {
        up.classList.add("voted");
        down.classList.remove("voted");
        window.SynthraApp?.showToast("Thanks for the feedback!");
      });
      down.addEventListener("click", () => {
        down.classList.add("voted");
        up.classList.remove("voted");
        window.SynthraApp?.showToast("Feedback noted — try rephrasing or check the FAQ directory");
      });
      footer.appendChild(up);
      footer.appendChild(down);
    }

    msgWrap.appendChild(bubble);
    msgWrap.appendChild(footer);
    container.appendChild(msgWrap);
    container.scrollTop = container.scrollHeight;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function showTypingAndReply(userText) {
    const container = document.getElementById("chat-messages");
    const typingWrap = document.createElement("div");
    typingWrap.className = "chat-msg bot";
    typingWrap.innerHTML = `<div class="msg-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
    container.appendChild(typingWrap);
    container.scrollTop = container.scrollHeight;

    setTimeout(() => {
      typingWrap.remove();
      const reply = generateBotReply(userText);
      chatHistory.push({ role: "bot", text: reply.text });
      appendMessageElement("bot", escapeHtml(reply.text), {
        item: reply.item,
        related: reply.related
      });
    }, 360);
  }

  function sendUserMessage(rawText) {
    const text = rawText.trim();
    if (!text) return;
    chatHistory.push({ role: "user", text });
    appendMessageElement("user", escapeHtml(text));
    showTypingAndReply(text);
  }

  function resetChat() {
    const container = document.getElementById("chat-messages");
    container.innerHTML = "";
    chatHistory = [];
    lastMatchedItem = null;
    const welcome =
      "Hi! I'm Synthra Assistant. Ask me anything about Music Generation, the Language Translator, Object Tracking, privacy, or shortcuts—or click a question from the FAQ directory.";
    chatHistory.push({ role: "bot", text: welcome });
    appendMessageElement("bot", welcome, { isWelcome: true });
  }

  function exportChatTranscript() {
    if (chatHistory.length === 0) return;
    const lines = chatHistory.map((m) => `[${m.role.toUpperCase()}] ${m.text}`).join("\n\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "synthra-faq-chat.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    window.SynthraApp?.showToast("Exported chat transcript");
  }

  function initChatbotTab() {
    renderFaqList();
    resetChat();

    const sugEl = document.getElementById("chat-suggestions");
    SUGGESTED_PROMPTS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = p;
      btn.addEventListener("click", () => sendUserMessage(p));
      sugEl.appendChild(btn);
    });

    document.getElementById("faq-search-input").addEventListener("input", (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderFaqList();
    });

    document.querySelectorAll("#faq-category-pills .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#faq-category-pills .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.dataset.cat;
        renderFaqList();
      });
    });

    const form = document.getElementById("chat-form");
    const input = document.getElementById("chat-input");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      const val = input.value;
      input.value = "";
      sendUserMessage(val);
    });

    document.getElementById("chat-clear-btn").addEventListener("click", () => {
      resetChat();
      window.SynthraApp?.showToast("Chat conversation reset");
    });

    document.getElementById("chat-export-btn").addEventListener("click", exportChatTranscript);
  }

  document.addEventListener("DOMContentLoaded", initChatbotTab);
})();
