/* Minimal TUI behavior: light/nord theme toggle + optional keyboard navigation */
(function () {
  const STORAGE_KEY = "enze-portfolio-theme";
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === "nord") {
      root.setAttribute("data-theme", "nord");
    } else {
      root.removeAttribute("data-theme");
    }
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.textContent = theme === "nord" ? "[t] theme: nord" : "[t] theme: light";
    }
  }

  function currentTheme() {
    return root.getAttribute("data-theme") === "nord" ? "nord" : "light";
  }

  function toggleTheme() {
    const next = currentTheme() === "nord" ? "light" : "nord";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (_) {}
    applyTheme(next);
  }

  // Restore saved preference (default: light warm-paper Otty theme)
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "nord") applyTheme("nord");
  } catch (_) {}

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(currentTheme());

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", toggleTheme);
    }

    // Optional keyboard support (never interferes with normal browser shortcuts)
    const items = Array.from(document.querySelectorAll(".dir-item"));
    let activeIdx = -1;

    function setActive(idx) {
      items.forEach((el, i) => el.classList.toggle("is-active", i === idx));
      activeIdx = idx;
      if (items[idx]) {
        items[idx].scrollIntoView({ block: "nearest" });
      }
    }

    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "t") {
        toggleTheme();
        return;
      }

      // Esc returns to index on subpages
      if (e.key === "Escape") {
        const back = document.querySelector("[data-home-link]");
        if (back) {
          window.location.href = back.getAttribute("href");
        }
        return;
      }

      // j/k/Enter navigation on directory index
      if (items.length > 0) {
        if (e.key === "j" || e.key === "ArrowDown") {
          e.preventDefault();
          setActive(activeIdx < items.length - 1 ? activeIdx + 1 : 0);
        } else if (e.key === "k" || e.key === "ArrowUp") {
          e.preventDefault();
          setActive(activeIdx > 0 ? activeIdx - 1 : items.length - 1);
        } else if (e.key === "Enter" && activeIdx >= 0) {
          const link = items[activeIdx].querySelector("a");
          if (link) window.location.href = link.getAttribute("href");
        }
      }
    });
  });
})();
