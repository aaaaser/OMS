import { OMS_SITE_CONFIG } from "/config/site-config.js";
import { SUPPORTED_LANGUAGES } from "/translations/languages.js";
import {
  getDictionary,
  getLanguageMeta,
  getLocaleFromPath,
  getLocalizedPath,
  resolvePreferredLanguage,
  saveLanguagePreference,
} from "/translations/index.js";

export function getActiveLocale() {
  return getLocaleFromPath(window.location.pathname) || resolvePreferredLanguage();
}

function applyConfigBindings(locale) {
  const bindings = {
    productName: OMS_SITE_CONFIG.productName,
    tagline: OMS_SITE_CONFIG.tagline,
    latestVersion: OMS_SITE_CONFIG.latestVersion,
    releaseDate: OMS_SITE_CONFIG.releaseDate,
    targetPlatform: OMS_SITE_CONFIG.targetPlatform,
    packageFormat: OMS_SITE_CONFIG.packageFormat,
    packageSizeNote: OMS_SITE_CONFIG.packageSizeNote,
  };

  for (const el of document.querySelectorAll("[data-config-text]")) {
    const key = el.getAttribute("data-config-text");
    if (key && key in bindings) {
      el.textContent = bindings[key];
    }
  }

  const hrefBindings = {
    githubRepoUrl: OMS_SITE_CONFIG.githubRepoUrl,
    githubReleasesUrl: OMS_SITE_CONFIG.githubReleasesUrl,
    githubIssuesUrl: OMS_SITE_CONFIG.githubIssuesUrl,
    downloadUrl: OMS_SITE_CONFIG.downloadUrl,
    docsUrl: getLocalizedPath("/documentation/", locale),
    discordUrl: OMS_SITE_CONFIG.socialLinks.discord,
    youtubeUrl: OMS_SITE_CONFIG.socialLinks.youtube,
    xUrl: OMS_SITE_CONFIG.socialLinks.x,
  };

  for (const el of document.querySelectorAll("[data-config-href]")) {
    const key = el.getAttribute("data-config-href");
    if (key && key in hrefBindings) {
      el.setAttribute("href", hrefBindings[key]);
    }
  }
}

export function switchLanguage(targetLang) {
  saveLanguagePreference(targetLang);
  const nextHref =
    getLocalizedPath(window.location.pathname, targetLang) + window.location.hash;
  window.location.href = nextHref;
}

function setupLanguageSwitcher(locale) {
  const dict = getDictionary(locale);
  const activeMeta = getLanguageMeta(locale);

  const btn = document.getElementById("lang-switcher-btn");
  const menu = document.getElementById("lang-switcher-menu");
  const mobileContainer = document.getElementById("mobile-lang-options");

  if (btn && menu) {
    btn.setAttribute("aria-label", `${dict.common.languageSwitcherLabel}: ${activeMeta.nativeName}`);
    btn.setAttribute("aria-expanded", "false");

    const flagEl = btn.querySelector(".lang-flag");
    const fullEl = btn.querySelector(".lang-name-full");
    const shortEl = btn.querySelector(".lang-name-short");
    if (flagEl) flagEl.textContent = activeMeta.flag;
    if (fullEl) fullEl.textContent = activeMeta.nativeName;
    if (shortEl) shortEl.textContent = activeMeta.shortCode;

    menu.setAttribute("aria-label", dict.common.languageMenuLabel);
    menu.innerHTML = "";

    const optionButtons = [];
    for (const lang of SUPPORTED_LANGUAGES) {
      const isSelected = lang.code === locale;
      const opt = document.createElement("button");
      opt.type = "button";
      opt.className = "lang-option";
      opt.setAttribute("role", "option");
      opt.setAttribute("data-lang", lang.code);
      opt.setAttribute("aria-selected", String(isSelected));
      opt.setAttribute("lang", lang.code);

      const mainSpan = document.createElement("span");
      mainSpan.className = "lang-option-main";

      const flagSpan = document.createElement("span");
      flagSpan.className = "lang-flag";
      flagSpan.setAttribute("aria-hidden", "true");
      flagSpan.textContent = lang.flag;

      const nameSpan = document.createElement("span");
      nameSpan.textContent = lang.nativeName;

      mainSpan.append(flagSpan, nameSpan);
      opt.appendChild(mainSpan);

      if (isSelected) {
        const badge = document.createElement("span");
        badge.className = "lang-active-badge";
        badge.textContent = dict.common.activeLanguageBadge;
        opt.appendChild(badge);
      }

      opt.addEventListener("click", () => {
        closeMenu();
        if (lang.code !== locale) {
          switchLanguage(lang.code);
        } else {
          saveLanguagePreference(lang.code);
        }
      });

      menu.appendChild(opt);
      optionButtons.push(opt);
    }

    const openMenu = (focusTargetIndex = -1) => {
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      if (focusTargetIndex >= 0 && optionButtons[focusTargetIndex]) {
        optionButtons[focusTargetIndex].focus();
      } else {
        const activeIdx = Math.max(
          0,
          optionButtons.findIndex((o) => o.getAttribute("aria-selected") === "true")
        );
        optionButtons[activeIdx]?.focus();
      }
    };

    const closeMenu = (restoreFocus = false) => {
      if (menu.hidden) return;
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (restoreFocus) btn.focus();
    };

    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (menu.hidden) {
        openMenu();
      } else {
        closeMenu(false);
      }
    });

    btn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMenu(event.key === "ArrowDown" ? 0 : -1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        openMenu(optionButtons.length - 1);
      } else if (event.key === "Escape") {
        closeMenu(true);
      }
    });

    menu.addEventListener("keydown", (event) => {
      const idx = optionButtons.indexOf(document.activeElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const next = (idx + 1) % optionButtons.length;
        optionButtons[next]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        const prev = (idx - 1 + optionButtons.length) % optionButtons.length;
        optionButtons[prev]?.focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        optionButtons[0]?.focus();
      } else if (event.key === "End") {
        event.preventDefault();
        optionButtons[optionButtons.length - 1]?.focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      } else if (event.key === "Tab") {
        closeMenu(false);
      }
    });

    document.addEventListener("click", (event) => {
      if (!menu.hidden && !menu.contains(event.target) && !btn.contains(event.target)) {
        closeMenu(false);
      }
    });
  }

  if (mobileContainer) {
    mobileContainer.innerHTML = "";
    for (const lang of SUPPORTED_LANGUAGES) {
      const isSelected = lang.code === locale;
      const mBtn = document.createElement("button");
      mBtn.type = "button";
      mBtn.className = "mobile-lang-btn";
      mBtn.setAttribute("data-lang", lang.code);
      mBtn.setAttribute("aria-pressed", String(isSelected));
      mBtn.setAttribute("lang", lang.code);

      const flagSpan = document.createElement("span");
      flagSpan.setAttribute("aria-hidden", "true");
      flagSpan.textContent = lang.flag;

      const labelSpan = document.createElement("span");
      labelSpan.textContent = lang.nativeName;

      mBtn.append(flagSpan, labelSpan);
      mBtn.addEventListener("click", () => {
        if (lang.code !== locale) {
          switchLanguage(lang.code);
        } else {
          saveLanguagePreference(lang.code);
        }
      });
      mobileContainer.appendChild(mBtn);
    }
  }
}

function setupMobileDrawer(locale) {
  const dict = getDictionary(locale);
  const btn = document.getElementById("mobile-menu-toggle");
  const drawer = document.getElementById("mobile-nav-drawer");
  if (!btn || !drawer) return;

  const setExpanded = (expanded) => {
    btn.setAttribute("aria-expanded", String(expanded));
    btn.setAttribute(
      "aria-label",
      expanded ? dict.common.closeMenuLabel : dict.common.openMenuLabel
    );
    drawer.hidden = !expanded;
  };

  btn.addEventListener("click", () => {
    const isExpanded = btn.getAttribute("aria-expanded") === "true";
    setExpanded(!isExpanded);
  });

  for (const link of drawer.querySelectorAll("a")) {
    link.addEventListener("click", () => {
      setExpanded(false);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) {
      setExpanded(false);
      btn.focus();
    }
  });
}

function markActiveNavLink() {
  const current = window.location.pathname.replace(/\/+$/, "") || "/";
  for (const link of document.querySelectorAll("header nav a, #mobile-nav-drawer a")) {
    const href = (link.getAttribute("href") || "").replace(/\/+$/, "") || "/";
    if (href === current) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

export function initLayout() {
  const locale = getActiveLocale();
  applyConfigBindings(locale);
  setupLanguageSwitcher(locale);
  setupMobileDrawer(locale);
  markActiveNavLink();
}

initLayout();
