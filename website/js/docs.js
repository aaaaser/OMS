import {
  getDictionary,
  getLocaleFromPath,
  resolvePreferredLanguage,
} from "/translations/index.js";

const locale =
  getLocaleFromPath(window.location.pathname) || resolvePreferredLanguage();
const dict = getDictionary(locale);

const navLinks = Array.from(document.querySelectorAll(".docs-nav a"));
const sections = navLinks
  .map((link) => {
    const id = (link.getAttribute("href") || "").replace(/^#/, "");
    return id ? document.getElementById(id) : null;
  })
  .filter(Boolean);

if (sections.length && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.id;
        for (const link of navLinks) {
          link.classList.toggle(
            "is-current",
            link.getAttribute("href") === `#${id}`
          );
        }
      }
    },
    { rootMargin: "-20% 0px -65% 0px" }
  );

  for (const section of sections) {
    observer.observe(section);
  }
}

for (const btn of document.querySelectorAll("[data-copy-target]")) {
  btn.addEventListener("click", async () => {
    const targetId = btn.getAttribute("data-copy-target");
    const target = targetId ? document.getElementById(targetId) : null;
    if (!target) return;
    const text = target.textContent?.trim() || "";
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = dict.common.copied;
      window.setTimeout(() => {
        btn.textContent = prev;
      }, 1500);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  });
}
