const PREVIEW_EVENTS = {
  gift: {
    kicker: "Gift Event · http://oms.local:3000/overlay/gift/gift-8f31a2",
    title: "@aria_stream sent 5x Galaxy Rose!",
    body: "Celebration style · 500 coins · Audio chime enabled",
    borderColor: "rgba(251, 191, 36, 0.65)",
    kickerColor: "#FBBF24",
  },
  follow: {
    kicker: "Follow Event · http://oms.local:3000/overlay/follow/follow-4c92e1",
    title: "Welcome @kai_plays!",
    body: "Neon Follow style · Slide Up entrance · 5s duration",
    borderColor: "rgba(124, 92, 255, 0.7)",
    kickerColor: "#A78BFA",
  },
  comment: {
    kicker: "Comment Feed · http://oms.local:3000/overlay/comment/b45f874b",
    title: "@mika_live: Audio levels sound super clean tonight!",
    body: "Chat Bubble · Keeps 5 or 10 latest comments visible · Optional timestamps",
    borderColor: "rgba(56, 189, 248, 0.7)",
    kickerColor: "#38BDF8",
  },
  subscribe: {
    kicker: "Subscribe Event · http://oms.local:3000/overlay/subscribe/sub-01",
    title: "@devon_studio subscribed to the live stream!",
    body: "Royal Crest style · Synced over ws://oms.local:3000/ws",
    borderColor: "rgba(192, 132, 252, 0.7)",
    kickerColor: "#C084FC",
  },
};

function initHeroSimulator() {
  const buttons = document.querySelectorAll("[data-preview-event]");
  const card = document.getElementById("hero-stage-alert");
  const kickerEl = document.getElementById("hero-alert-kicker");
  const titleEl = document.getElementById("hero-alert-title");
  const bodyEl = document.getElementById("hero-alert-body");
  const urlEl = document.getElementById("hero-stage-url");

  if (!buttons.length || !card || !kickerEl || !titleEl || !bodyEl) return;

  const selectEvent = (key) => {
    const data = PREVIEW_EVENTS[key];
    if (!data) return;

    for (const btn of buttons) {
      const active = btn.getAttribute("data-preview-event") === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    card.classList.add("is-popping");
    window.setTimeout(() => {
      kickerEl.textContent = data.kicker.split(" · ")[0];
      kickerEl.style.color = data.kickerColor;
      titleEl.textContent = data.title;
      bodyEl.textContent = data.body;
      card.style.borderColor = data.borderColor;
      if (urlEl) {
        urlEl.textContent = data.kicker.split(" · ")[1] || "";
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
