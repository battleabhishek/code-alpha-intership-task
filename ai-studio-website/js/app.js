/* Global App Shell: Tab Routing, Theme Persistence, Shortcuts, Toast Helper */
(function () {
  "use strict";

  const VALID_TABS = ["music", "translator", "tracker", "chatbot"];
  const tabListeners = new Set();

  function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 200ms ease";
      setTimeout(() => toast.remove(), 210);
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg || "Copied to clipboard"),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg || "Copied to clipboard");
    } catch {
      showToast("Copy unavailable in this browser");
    }
    ta.remove();
  }

  function getActiveTab() {
    const activeBtn = document.querySelector(".tab-btn.active");
    return activeBtn ? activeBtn.dataset.tab : "music";
  }

  function switchTab(tabName, updateHash = true) {
    if (!VALID_TABS.includes(tabName)) tabName = "music";

    const buttons = document.querySelectorAll(".tab-btn");
    const panels = document.querySelectorAll(".tab-panel");

    buttons.forEach((btn) => {
      const isTarget = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isTarget);
      btn.setAttribute("aria-selected", String(isTarget));
      btn.tabIndex = isTarget ? 0 : -1;
    });

    panels.forEach((panel) => {
      const isTarget = panel.id === `panel-${tabName}`;
      panel.classList.toggle("active", isTarget);
      panel.hidden = !isTarget;
    });

    if (updateHash && window.location.hash !== `#${tabName}`) {
      history.replaceState(null, "", `#${tabName}`);
    }

    tabListeners.forEach((fn) => {
      try {
        fn(tabName);
      } catch (err) {
        console.error("Tab listener error:", err);
      }
    });
  }

  function onTabChange(fn) {
    tabListeners.add(fn);
  }

  function initTheme() {
    const saved = localStorage.getItem("synthra-theme");
    const theme = saved === "light" || saved === "dark" ? saved : "dark";
    document.documentElement.setAttribute("data-theme", theme);

    const toggleBtn = document.getElementById("theme-toggle-btn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("synthra-theme", next);
        showToast(`Switched to ${next} theme`);
      });
    }
  }

  function initTabs() {
    const tabNav = document.querySelector(".tab-nav");
    const buttons = Array.from(document.querySelectorAll(".tab-btn"));

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Accessible ArrowLeft / ArrowRight keyboard navigation on tablist
    if (tabNav) {
      tabNav.addEventListener("keydown", (e) => {
        const idx = buttons.indexOf(document.activeElement);
        if (idx === -1) return;
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % buttons.length;
        if (e.key === "ArrowLeft") nextIdx = (idx - 1 + buttons.length) % buttons.length;
        if (nextIdx !== -1) {
          e.preventDefault();
          buttons[nextIdx].focus();
          switchTab(buttons[nextIdx].dataset.tab);
        }
      });
    }

    // Load initial tab from URL hash if present
    const hashTab = window.location.hash.replace("#", "").toLowerCase();
    if (VALID_TABS.includes(hashTab)) {
      switchTab(hashTab, false);
    }

    window.addEventListener("hashchange", () => {
      const next = window.location.hash.replace("#", "").toLowerCase();
      if (VALID_TABS.includes(next)) {
        switchTab(next, false);
      }
    });
  }

  function initShortcutsModal() {
    const btn = document.getElementById("shortcuts-btn");
    const modal = document.getElementById("shortcuts-modal");
    const closeBtn = document.getElementById("shortcuts-close-btn");
    if (!btn || !modal || !closeBtn) return;

    const toggleModal = (force) => {
      const willShow = typeof force === "boolean" ? force : modal.classList.contains("hidden");
      modal.classList.toggle("hidden", !willShow);
    };

    btn.addEventListener("click", () => toggleModal());
    closeBtn.addEventListener("click", () => toggleModal(false));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) toggleModal(false);
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable;

      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        toggleModal(false);
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "1") switchTab("music");
      else if (e.key === "2") switchTab("translator");
      else if (e.key === "3") switchTab("tracker");
      else if (e.key === "4") switchTab("chatbot");
      else if (e.key === "?") {
        e.preventDefault();
        toggleModal();
      } else if (e.code === "Space" && getActiveTab() === "music") {
        e.preventDefault();
        const playBtn = document.getElementById("music-play-btn");
        if (playBtn) playBtn.click();
      }
    });
  }

  window.SynthraApp = {
    switchTab,
    getActiveTab,
    onTabChange,
    showToast,
    copyText
  };

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initTabs();
    initShortcutsModal();
  });
})();
