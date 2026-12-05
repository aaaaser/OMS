import {
  getDictionary,
  getLocaleFromPath,
  resolvePreferredLanguage,
} from "/translations/index.js";

function initHeroSimulator() {
  const locale =
    getLocaleFromPath(window.location.pathname) || resolvePreferredLanguage();
  const dict = getDictionary(locale);
  const previewEvents = dict.home.hero.events;

  const buttons = document.querySelectorAll("[data-preview-event]");
  const card = document.getElementById("hero-stage-alert");
  const kickerEl = document.getElementById("hero-alert-kicker");
  const titleEl = document.getElementById("hero-alert-title");
  const bodyEl = document.getElementById("hero-alert-body");
  const urlEl = document.getElementById("hero-stage-url");

  if (!buttons.length || !card || !kickerEl || !titleEl || !bodyEl) return;

  const selectEvent = (key) => {
    const data = previewEvents[key];
    if (!data) return;

    for (const btn of buttons) {
      const active = btn.getAttribute("data-preview-event") === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    card.classList.add("is-popping");
    window.setTimeout(() => {
      kickerEl.textContent = data.kicker;
      kickerEl.style.color = data.kickerColor;
      titleEl.textContent = data.title;
      bodyEl.textContent = data.body;
      card.style.borderColor = data.borderColor;
      if (urlEl) {
        urlEl.textContent = data.url || "";
      }
      card.classList.remove("is-popping");
    }, 110);
  };

  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-preview-event");
      if (key) selectEvent(key);
    });
  }
}

initHeroSimulator();
