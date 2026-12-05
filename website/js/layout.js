import { OMS_SITE_CONFIG } from "/config/site-config.js";

function applyConfigBindings() {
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
    docsUrl: OMS_SITE_CONFIG.docsUrl,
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

function setupMobileDrawer() {
  const btn = document.getElementById("mobile-menu-toggle");
  const drawer = document.getElementById("mobile-nav-drawer");
  if (!btn || !drawer) return;

  btn.addEventListener("click", () => {
    const isExpanded = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!isExpanded));
    drawer.hidden = isExpanded;
  });

  for (const link of drawer.querySelectorAll("a")) {
    link.addEventListener("click", () => {
      btn.setAttribute("aria-expanded", "false");
      drawer.hidden = true;
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) {
      btn.setAttribute("aria-expanded", "false");
      drawer.hidden = true;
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

applyConfigBindings();
setupMobileDrawer();
markActiveNavLink();
