import { OMS_SITE_CONFIG } from "../config/site-config.js";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_CODES,
  SUPPORTED_LANGUAGES,
} from "../translations/languages.js";
import { STORAGE_KEY, TRANSLATION_DICTIONARIES } from "../translations/index.js";

export const PAGE_DEFINITIONS = [
  { key: "home", routeSegment: "", ogImage: "/assets/images/studio-backdrop.jpg" },
  { key: "features", routeSegment: "features", ogImage: "/assets/images/studio-backdrop.jpg" },
  { key: "styles", routeSegment: "styles", ogImage: "/assets/images/signal-mesh.jpg" },
  { key: "download", routeSegment: "download", ogImage: "/assets/images/studio-backdrop.jpg" },
  { key: "documentation", routeSegment: "documentation", ogImage: "/assets/images/studio-backdrop.jpg" },
  { key: "faq", routeSegment: "faq", ogImage: "/assets/images/studio-backdrop.jpg" },
  { key: "changelog", routeSegment: "changelog", ogImage: "/assets/images/studio-backdrop.jpg" },
  { key: "about", routeSegment: "about", ogImage: "/assets/images/studio-backdrop.jpg" },
];

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTechnicalText(text) {
  const escaped = escapeHtml(text);
  const codePattern =
    /(Start OMS\.bat|npm install --omit=dev|npm install|npm run setup:host|https?:\/\/oms\.local:3000\/[^\s),.]*|ws:\/\/oms\.local:3000\/ws|%APPDATA%\\OhMyStream(?:\\styles\\)?|runtime\\node\.exe|logs\\oms\.log|omsstyle\/1\.0|\/overlay\/&lt;type&gt;\/&lt;id&gt;|\/overlays\/instances|\/overlay\/alert|\/overlay\/chat|\/overlay\b|\/preview\b|127\.0\.0\.1:3000|127\.0\.0\.1|oms\.local:3000|oms\.local|OMS-win64|\.omsstyle|\btiklive\b)/g;

  return escaped.replace(codePattern, (token) => `<code>${token}</code>`);
}

function buildRoutePath(locale, routeSegment) {
  return routeSegment ? `/${locale}/${routeSegment}/` : `/${locale}/`;
}

function buildAbsoluteUrl(siteUrl, locale, routeSegment) {
  const cleanBase = siteUrl.replace(/\/+$/, "");
  return `${cleanBase}${buildRoutePath(locale, routeSegment)}`;
}

function renderHead({
  locale,
  langMeta,
  meta,
  routeSegment,
  ogImage,
  jsonLd = null,
  extraMeta = "",
}) {
  const siteUrl = OMS_SITE_CONFIG.siteUrl.replace(/\/+$/, "");
  const canonicalUrl = buildAbsoluteUrl(siteUrl, locale, routeSegment);
  const fullOgImage = `${siteUrl}${ogImage}`;

  const alternateLinks = SUPPORTED_LANGUAGES.map(
    (lang) =>
      `    <link rel="alternate" hreflang="${escapeHtml(lang.hreflang)}" href="${escapeHtml(
        buildAbsoluteUrl(siteUrl, lang.code, routeSegment)
      )}" />`
  ).join("\n");

  const xDefaultLink = `    <link rel="alternate" hreflang="x-default" href="${escapeHtml(
    buildAbsoluteUrl(siteUrl, DEFAULT_LANGUAGE, routeSegment)
  )}" />`;

  const altOgLocales = SUPPORTED_LANGUAGES.filter((l) => l.code !== locale)
    .map(
      (l) =>
        `    <meta property="og:locale:alternate" content="${escapeHtml(l.ogLocale)}" />`
    )
    .join("\n");

  const ldScript = jsonLd
    ? `\n    <script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)
        .split("\n")
        .map((line) => `      ${line}`)
        .join("\n")}\n    </script>`
    : "";

  return `  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <meta name="theme-color" content="#07080D" />
${extraMeta ? `${extraMeta}\n` : ""}    <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${alternateLinks}
${xDefaultLink}

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeHtml(OMS_SITE_CONFIG.productName)}" />
    <meta property="og:locale" content="${escapeHtml(langMeta.ogLocale)}" />
${altOgLocales}
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtml(meta.ogTitle || meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.ogDescription || meta.description)}" />
    <meta property="og:image" content="${escapeHtml(fullOgImage)}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(meta.ogTitle || meta.title)}" />
    <meta name="twitter:description" content="${escapeHtml(meta.ogDescription || meta.description)}" />
    <meta name="twitter:image" content="${escapeHtml(fullOgImage)}" />

    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/css/main.css" />${ldScript}
  </head>`;
}

function renderLanguageSwitcherHtml(locale, dict, activeMeta) {
  const optionsHtml = SUPPORTED_LANGUAGES.map((lang) => {
    const isSelected = lang.code === locale;
    return `<button type="button" class="lang-option" role="option" data-lang="${escapeHtml(
      lang.code
    )}" aria-selected="${isSelected}" lang="${escapeHtml(lang.code)}"><span class="lang-option-main"><span class="lang-flag" aria-hidden="true">${escapeHtml(
      lang.flag
    )}</span><span>${escapeHtml(lang.nativeName)}</span></span>${
      isSelected
        ? `<span class="lang-active-badge">${escapeHtml(
            dict.common.activeLanguageBadge
          )}</span>`
        : ""
    }</button>`;
  }).join("");

  return `<div class="lang-switcher">
            <button
              id="lang-switcher-btn"
              type="button"
              class="lang-trigger"
              aria-haspopup="listbox"
              aria-expanded="false"
              aria-controls="lang-switcher-menu"
              aria-label="${escapeHtml(dict.common.languageSwitcherLabel)}: ${escapeHtml(
    activeMeta.nativeName
  )}"
            >
              <span class="lang-flag" aria-hidden="true">${escapeHtml(activeMeta.flag)}</span>
              <span class="lang-name-full">${escapeHtml(activeMeta.nativeName)}</span>
              <span class="lang-name-short">${escapeHtml(activeMeta.shortCode)}</span>
              <svg class="lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            <div id="lang-switcher-menu" class="lang-menu" role="listbox" aria-label="${escapeHtml(
              dict.common.languageMenuLabel
            )}" hidden>${optionsHtml}</div>
          </div>`;
}

function renderHeader(locale, dict, activeMeta, activeSegment, is404 = false) {
  const navItems = [
    { key: "features", segment: "features", label: dict.nav.features },
    { key: "styles", segment: "styles", label: dict.nav.styles },
    { key: "documentation", segment: "documentation", label: dict.nav.documentation },
    { key: "faq", segment: "faq", label: dict.nav.faq },
    { key: "changelog", segment: "changelog", label: dict.nav.changelog },
    { key: "about", segment: "about", label: dict.nav.about },
  ];

  const desktopLinks = navItems
    .map((item) => {
      const href = buildRoutePath(locale, item.segment);
      const currentAttr = !is404 && item.segment === activeSegment ? ' aria-current="page"' : "";
      const extraAttrs = is404
        ? ` data-route-key="${item.key}" data-i18n="nav.${item.key}"`
        : "";
      return `<a href="${href}"${currentAttr}${extraAttrs}>${escapeHtml(item.label)}</a>`;
    })
    .join("\n          ");

  const mobileItems = [
    { key: "home", segment: "", label: dict.nav.home },
    { key: "features", segment: "features", label: dict.nav.features },
    { key: "styles", segment: "styles", label: dict.nav.styles },
    { key: "download", segment: "download", label: dict.nav.download },
    { key: "documentation", segment: "documentation", label: dict.nav.documentation },
    { key: "faq", segment: "faq", label: dict.nav.faq },
    { key: "changelog", segment: "changelog", label: dict.nav.changelog },
    { key: "about", segment: "about", label: dict.nav.about },
  ];

  const mobileLinks = mobileItems
    .map((item) => {
      const href = buildRoutePath(locale, item.segment);
      const currentAttr = !is404 && item.segment === activeSegment ? ' aria-current="page"' : "";
      const extraAttrs = is404
        ? ` data-route-key="${item.key}" data-i18n="nav.${item.key}"`
        : "";
      return `<a href="${href}"${currentAttr}${extraAttrs}>${escapeHtml(item.label)}</a>`;
    })
    .join("\n          ");

  const mobileLangBtns = SUPPORTED_LANGUAGES.map((lang) => {
    const pressed = lang.code === locale;
    return `<button type="button" class="mobile-lang-btn" data-lang="${escapeHtml(
      lang.code
    )}" aria-pressed="${pressed}" lang="${escapeHtml(lang.code)}"><span aria-hidden="true">${escapeHtml(
      lang.flag
    )}</span><span>${escapeHtml(lang.nativeName)}</span></button>`;
  }).join("");

  return `    <a href="#main-content" class="skip-link"${
    is404 ? ' data-i18n="common.skipToContent"' : ""
  }>${escapeHtml(dict.common.skipToContent)}</a>

    <header class="site-header">
      <div class="container header-inner">
        <a href="${buildRoutePath(locale, "")}" class="brand-link"${
    is404 ? ' data-route-key="home"' : ""
  }>
          <img src="/assets/favicon.svg" alt="" width="30" height="30" class="brand-mark" aria-hidden="true" />
          <span>${escapeHtml(dict.common.brandName)}</span>
        </a>

        <nav class="nav-links" aria-label="${escapeHtml(dict.common.primaryNavLabel)}">
          ${desktopLinks}
        </nav>

        <div class="header-actions">
          ${renderLanguageSwitcherHtml(locale, dict, activeMeta)}
          <a href="${buildRoutePath(locale, "download")}" class="btn btn-primary btn-sm header-download-btn"${
    is404 ? ' id="header-download-cta" data-route-key="download" data-i18n="nav.download"' : ""
  }>${escapeHtml(dict.nav.download)}</a>
          <button
            id="mobile-menu-toggle"
            type="button"
            class="mobile-menu-btn"
            aria-expanded="false"
            aria-controls="mobile-nav-drawer"
            aria-label="${escapeHtml(dict.common.openMenuLabel)}"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7"></line>
              <line x1="4" y1="12" x2="20" y2="12"></line>
              <line x1="4" y1="17" x2="20" y2="17"></line>
            </svg>
          </button>
        </div>
      </div>

      <nav id="mobile-nav-drawer" class="mobile-drawer" aria-label="${escapeHtml(
        dict.common.mobileNavLabel
      )}" hidden>
        <div class="mobile-drawer-links">
          ${mobileLinks}
        </div>
        <div class="mobile-lang-section">
          <span class="mobile-lang-label"${
            is404 ? ' data-i18n="common.languageSwitcherLabel"' : ""
          }>${escapeHtml(dict.common.languageSwitcherLabel)}</span>
          <div id="mobile-lang-options" class="mobile-lang-buttons">${mobileLangBtns}</div>
        </div>
      </nav>
    </header>`;
}

function renderFooter(locale, dict, is404 = false) {
  return `    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="${buildRoutePath(locale, "")}" class="brand-link"${
    is404 ? ' data-route-key="home"' : ""
  }>
              <img src="/assets/favicon.svg" alt="" width="26" height="26" class="brand-mark" aria-hidden="true" />
              <span>${escapeHtml(dict.common.brandName)}</span>
            </a>
            <p style="margin-top:0.75rem;max-width:34ch;"${
              is404 ? ' data-i18n="footer.description"' : ""
            }>
              ${escapeHtml(dict.footer.description)}
            </p>
          </div>

          <div class="footer-col">
            <h4${is404 ? ' data-i18n="footer.productTitle"' : ""}>${escapeHtml(
    dict.footer.productTitle
  )}</h4>
            <ul>
              <li><a href="${buildRoutePath(locale, "features")}"${
    is404 ? ' data-route-key="features" data-i18n="nav.features"' : ""
  }>${escapeHtml(dict.nav.features)}</a></li>
              <li><a href="${buildRoutePath(locale, "styles")}"${
    is404 ? ' data-route-key="styles" data-i18n="nav.styles"' : ""
  }>${escapeHtml(dict.nav.styles)}</a></li>
              <li><a href="${buildRoutePath(locale, "download")}"${
    is404 ? ' data-route-key="download" data-i18n="nav.download"' : ""
  }>${escapeHtml(dict.nav.download)}</a></li>
              <li><a href="${buildRoutePath(locale, "changelog")}"${
    is404 ? ' data-route-key="changelog" data-i18n="nav.changelog"' : ""
  }>${escapeHtml(dict.nav.changelog)}</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4${is404 ? ' data-i18n="footer.resourcesTitle"' : ""}>${escapeHtml(
    dict.footer.resourcesTitle
  )}</h4>
            <ul>
              <li><a href="${buildRoutePath(locale, "documentation")}"${
    is404 ? ' data-route-key="documentation" data-i18n="footer.docsLink"' : ""
  }>${escapeHtml(dict.footer.docsLink)}</a></li>
              <li><a href="${buildRoutePath(locale, "documentation")}#tiktok-live-studio"${
    is404 ? ' data-i18n="footer.tiktokGuideLink"' : ""
  }>${escapeHtml(dict.footer.tiktokGuideLink)}</a></li>
              <li><a href="${buildRoutePath(locale, "documentation")}#obs-setup"${
    is404 ? ' data-i18n="footer.obsGuideLink"' : ""
  }>${escapeHtml(dict.footer.obsGuideLink)}</a></li>
              <li><a href="${buildRoutePath(locale, "faq")}"${
    is404 ? ' data-route-key="faq" data-i18n="footer.faqLink"' : ""
  }>${escapeHtml(dict.footer.faqLink)}</a></li>
              <li><a href="${buildRoutePath(locale, "about")}"${
    is404 ? ' data-route-key="about" data-i18n="footer.aboutLink"' : ""
  }>${escapeHtml(dict.footer.aboutLink)}</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4${is404 ? ' data-i18n="footer.communityTitle"' : ""}>${escapeHtml(
    dict.footer.communityTitle
  )}</h4>
            <ul>
              <li><a href="${escapeHtml(OMS_SITE_CONFIG.githubRepoUrl)}" data-config-href="githubRepoUrl" rel="noopener noreferrer"${
    is404 ? ' data-i18n="footer.githubRepo"' : ""
  }>${escapeHtml(dict.footer.githubRepo)}</a></li>
              <li><a href="${escapeHtml(OMS_SITE_CONFIG.githubReleasesUrl)}" data-config-href="githubReleasesUrl" rel="noopener noreferrer"${
    is404 ? ' data-i18n="footer.githubReleases"' : ""
  }>${escapeHtml(dict.footer.githubReleases)}</a></li>
              <li><a href="${escapeHtml(OMS_SITE_CONFIG.githubIssuesUrl)}" data-config-href="githubIssuesUrl" rel="noopener noreferrer"${
    is404 ? ' data-i18n="footer.issueSupport"' : ""
  }>${escapeHtml(dict.footer.issueSupport)}</a></li>
              <li><a href="${escapeHtml(OMS_SITE_CONFIG.socialLinks.discord)}" data-config-href="discordUrl" rel="noopener noreferrer"${
    is404 ? ' data-i18n="footer.discordCommunity"' : ""
  }>${escapeHtml(dict.footer.discordCommunity)}</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span${is404 ? ' data-i18n="footer.copyrightNote"' : ""}>${escapeHtml(
    dict.footer.copyrightNote
  )}</span>
          <span class="tabular-nums"><span${
            is404 ? ' data-i18n="common.latestReleaseLabel"' : ""
          }>${escapeHtml(dict.common.latestReleaseLabel)}</span> <span data-config-text="latestVersion">${escapeHtml(
    OMS_SITE_CONFIG.latestVersion
  )}</span></span>
        </div>
      </div>
    </footer>`;
}

function renderHomeMain(locale, dict) {
  const h = dict.home;
  const gift = h.hero.events.gift;

  return `    <main id="main-content">
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="hero-tagline">${escapeHtml(h.hero.eyebrow)}</span>
            <h1>${escapeHtml(h.hero.headline)}</h1>
            <p class="hero-description">${escapeHtml(h.hero.description)}</p>
            <div class="hero-actions">
              <a href="${buildRoutePath(locale, "download")}" class="btn btn-primary">${escapeHtml(
    h.hero.primaryCta
  )}</a>
              <a href="${buildRoutePath(locale, "features")}" class="btn btn-secondary">${escapeHtml(
    h.hero.secondaryCta
  )}</a>
            </div>
            <div class="meta-line hero-meta">
              <span>${escapeHtml(h.hero.metaPlatform)}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span class="tabular-nums" data-config-text="latestVersion">${escapeHtml(
                OMS_SITE_CONFIG.latestVersion
              )}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span>${escapeHtml(h.hero.metaHostPrefix)} <code>http://oms.local:3000/</code></span>
            </div>
          </div>

          <div class="stage-shell" aria-label="${escapeHtml(h.hero.simulatorAriaLabel)}">
            <div class="stage-toolbar">
              <span class="stage-title">${escapeHtml(h.hero.simulatorTitle)}</span>
              <span class="meta-line">ws://oms.local:3000/ws</span>
            </div>

            <div class="stage-controls" role="group" aria-label="${escapeHtml(
              h.hero.simulatorControlsLabel
            )}">
              <button type="button" class="seg-btn is-active" data-preview-event="gift" aria-pressed="true">${escapeHtml(
                h.hero.events.gift.tabLabel
              )}</button>
              <button type="button" class="seg-btn" data-preview-event="follow" aria-pressed="false">${escapeHtml(
                h.hero.events.follow.tabLabel
              )}</button>
              <button type="button" class="seg-btn" data-preview-event="comment" aria-pressed="false">${escapeHtml(
                h.hero.events.comment.tabLabel
              )}</button>
              <button type="button" class="seg-btn" data-preview-event="subscribe" aria-pressed="false">${escapeHtml(
                h.hero.events.subscribe.tabLabel
              )}</button>
            </div>

            <div class="stage-viewport">
              <img
                src="/assets/images/signal-mesh.jpg"
                alt=""
                width="1280"
                height="720"
                decoding="async"
                referrerpolicy="no-referrer"
                class="stage-bg-media"
                aria-hidden="true"
              />

              <div id="hero-stage-alert" class="stage-layer-alert" style="border-color: ${escapeHtml(
                gift.borderColor
              )};">
                <div id="hero-alert-kicker" class="stage-alert-kicker" style="color: ${escapeHtml(
                  gift.kickerColor
                )};">${escapeHtml(gift.kicker)}</div>
                <div id="hero-alert-title" class="stage-alert-title">${escapeHtml(gift.title)}</div>
                <div id="hero-alert-body" class="stage-alert-body">${escapeHtml(gift.body)}</div>
              </div>

              <div class="stage-ticker-wrap">
                <div class="stage-ticker-track">
                  <span>${escapeHtml(h.hero.tickerText1)}</span>
                  <span aria-hidden="true">★</span>
                  <span>${escapeHtml(h.hero.tickerText2)}</span>
                  <span aria-hidden="true">★</span>
                  <span>${escapeHtml(h.hero.tickerText1)}</span>
                  <span aria-hidden="true">★</span>
                  <span>${escapeHtml(h.hero.tickerText2)}</span>
                </div>
              </div>
            </div>

            <div class="stage-footer-bar">
              <span>${escapeHtml(h.hero.simulatorUrlLabel)}</span>
              <span id="hero-stage-url" class="tabular-nums">${escapeHtml(gift.url)}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container grid-2">
          <div style="display:flex;flex-direction:column;justify-content:center;">
            <span class="kicker">${escapeHtml(h.whatIs.kicker)}</span>
            <h2>${escapeHtml(h.whatIs.title)}</h2>
            <p class="section-lead">${formatTechnicalText(h.whatIs.description)}</p>
            <ul class="feature-list">
              ${h.whatIs.bullets
                .map((b) => `<li>${formatTechnicalText(b)}</li>`)
                .join("\n              ")}
            </ul>
          </div>

          <div class="media-frame">
            <img
              src="/assets/images/studio-backdrop.jpg"
              alt="${escapeHtml(h.whatIs.mediaAlt)}"
              width="1280"
              height="720"
              loading="lazy"
              decoding="async"
              referrerpolicy="no-referrer"
            />
            <div class="media-caption">${escapeHtml(h.whatIs.mediaCaption)}</div>
          </div>
        </div>
      </section>

      <section class="section section-surface">
        <div class="container">
          <div class="section-header">
            <span class="kicker">${escapeHtml(h.whyChoose.kicker)}</span>
            <h2>${escapeHtml(h.whyChoose.title)}</h2>
            <p class="section-lead">${escapeHtml(h.whyChoose.description)}</p>
          </div>

          <div class="grid-4">
            ${h.whyChoose.items
              .map(
                (item) => `<article class="surface-card">
              <div>
                <span class="editorial-index">${escapeHtml(item.index)}</span>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${formatTechnicalText(item.description)}</p>
              </div>
            </article>`
              )
              .join("\n            ")}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="kicker">${escapeHtml(h.featured.kicker)}</span>
            <h2>${escapeHtml(h.featured.title)}</h2>
            <p class="section-lead">${escapeHtml(h.featured.description)}</p>
          </div>

          <div class="bento-grid">
            ${h.featured.cards
              .map((card) => {
                const cls = card.span2 ? "surface-card bento-span-2" : "surface-card";
                const metaHtml = card.meta
                  ? `\n              <div class="meta-line" style="margin-top:1.25rem;">${card.meta
                      .split(" · ")
                      .map((part) => `<span>${escapeHtml(part)}</span>`)
                      .join('<span class="meta-sep" aria-hidden="true">·</span>')}</div>`
                  : "";
                return `<article class="${cls}">
              <div>
                <h3>${formatTechnicalText(card.title)}</h3>
                <p>${formatTechnicalText(card.description)}</p>
              </div>${metaHtml}
            </article>`;
              })
              .join("\n            ")}
          </div>

          <div style="margin-top:2rem;">
            <a href="${buildRoutePath(locale, "features")}" class="btn btn-secondary">${escapeHtml(
    h.featured.cta
  )}</a>
          </div>
        </div>
      </section>

      <section class="section section-surface">
        <div class="container grid-2">
          <div class="surface-card" style="justify-content:space-between;">
            <div>
              <span class="kicker">${escapeHtml(h.stylesSpotlight.kicker)}</span>
              <h2>${formatTechnicalText(h.stylesSpotlight.title)}</h2>
              <p>${formatTechnicalText(h.stylesSpotlight.description)}</p>
              <ul class="feature-list">
                ${h.stylesSpotlight.bullets
                  .map((b) => `<li>${formatTechnicalText(b)}</li>`)
                  .join("\n                ")}
              </ul>
            </div>
            <div style="margin-top:1.75rem;">
              <a href="${buildRoutePath(locale, "styles")}" class="btn btn-primary">${escapeHtml(
    h.stylesSpotlight.cta
  )}</a>
            </div>
          </div>

          <div class="media-frame">
            <img
              src="/assets/images/signal-mesh.jpg"
              alt="${escapeHtml(h.stylesSpotlight.mediaAlt)}"
              width="1280"
              height="720"
              loading="lazy"
              decoding="async"
              referrerpolicy="no-referrer"
            />
            <div class="media-caption">${escapeHtml(h.stylesSpotlight.mediaCaption)}</div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="kicker">${escapeHtml(h.workflow.kicker)}</span>
            <h2>${escapeHtml(h.workflow.title)}</h2>
          </div>

          <div class="grid-4">
            ${h.workflow.steps
              .map(
                (step) => `<article class="surface-card">
              <div>
                <span class="editorial-index">${escapeHtml(step.index)}</span>
                <h3>${formatTechnicalText(step.title)}</h3>
                <p>${formatTechnicalText(step.description)}</p>
              </div>
            </article>`
              )
              .join("\n            ")}
          </div>
        </div>
      </section>

      <section class="section section-tight">
        <div class="container">
          <div class="cta-band">
            <div>
              <h2>${escapeHtml(h.ctaBand.title)}</h2>
              <p class="section-lead" style="margin-top:0.55rem;">${escapeHtml(
                h.ctaBand.description
              )}</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;flex-shrink:0;">
              <a href="${buildRoutePath(locale, "download")}" class="btn btn-primary">${escapeHtml(
    h.ctaBand.primaryCta
  )}</a>
              <a href="${buildRoutePath(
                locale,
                "documentation"
              )}" class="btn btn-secondary">${escapeHtml(h.ctaBand.secondaryCta)}</a>
            </div>
          </div>
        </div>
      </section>
    </main>`;
}

function renderFeaturesMain(dict) {
  const f = dict.features;
  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${escapeHtml(f.hero.kicker)}</span>
          <h1>${escapeHtml(f.hero.title)}</h1>
          <p>${escapeHtml(f.hero.description)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container bento-grid">
          ${f.items
            .map(
              (item) => `<article class="surface-card">
            <div>
              <span class="editorial-index">${escapeHtml(item.index)}</span>
              <h2>${formatTechnicalText(item.title)}</h2>
              <p>${formatTechnicalText(item.description)}</p>
            </div>
          </article>`
            )
            .join("\n          ")}
        </div>
      </section>

      <section class="section section-surface">
        <div class="container">
          <div class="section-header">
            <span class="kicker">${escapeHtml(f.roadmap.kicker)}</span>
            <h2>${escapeHtml(f.roadmap.title)}</h2>
            <p class="section-lead">${escapeHtml(f.roadmap.description)}</p>
          </div>

          <div class="grid-2">
            ${f.roadmap.items
              .map(
                (item) => `<article class="surface-card">
              <div>
                <div class="meta-line">
                  ${item.meta
                    .split(" · ")
                    .map((p) => `<span>${escapeHtml(p)}</span>`)
                    .join('<span class="meta-sep" aria-hidden="true">·</span>')}
                </div>
                <h3 style="margin-top:0.5rem;">${formatTechnicalText(item.title)}</h3>
                <p>${formatTechnicalText(item.description)}</p>
              </div>
            </article>`
              )
              .join("\n            ")}
          </div>
        </div>
      </section>
    </main>`;
}

function renderStylesMain(dict) {
  const s = dict.styles;
  const filterOrder = [
    ["all", s.filters.all],
    ["gift", s.filters.gift],
    ["follow", s.filters.follow],
    ["comment", s.filters.comment],
    ["like", s.filters.like],
    ["share", s.filters.share],
    ["subscribe", s.filters.subscribe],
  ];

  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${formatTechnicalText(s.hero.kicker)}</span>
          <h1>${escapeHtml(s.hero.title)}</h1>
          <p>${formatTechnicalText(s.hero.description)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="filter-bar" role="group" aria-label="${escapeHtml(s.filters.groupLabel)}">
            ${filterOrder
              .map(
                ([cat, label], idx) =>
                  `<button type="button" class="seg-btn${idx === 0 ? " is-active" : ""}" data-style-filter="${cat}" aria-pressed="${
                    idx === 0
                  }">${escapeHtml(label)}</button>`
              )
              .join("\n            ")}
          </div>

          <div id="styles-gallery-grid" class="style-grid" aria-live="polite"></div>
        </div>
      </section>
    </main>

    <div id="style-preview-modal" class="oms-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="style-modal-title" hidden>
      <div class="oms-modal">
        <div class="oms-modal-head">
          <div>
            <h2 id="style-modal-title" style="font-size:1.25rem;">Style</h2>
            <p id="style-modal-meta" class="meta-line" style="margin-top:0.2rem;"></p>
          </div>
          <button id="style-modal-close" type="button" class="btn btn-ghost btn-sm" aria-label="${escapeHtml(
            dict.common.close
          )}">${escapeHtml(dict.common.close)}</button>
        </div>
        <div class="oms-modal-body">
          <div id="style-modal-preview" class="style-preview-box" style="border-radius:var(--radius-md);border:1px solid var(--border);margin-bottom:1rem;"></div>
          <p id="style-modal-desc" style="color:var(--text-secondary);font-size:0.94rem;"></p>
          <div id="style-modal-actions" style="margin-top:1.25rem;display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;"></div>
        </div>
      </div>
    </div>`;
}

function renderDownloadMain(locale, dict) {
  const d = dict.download;
  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${escapeHtml(d.hero.kicker)}</span>
          <h1>${escapeHtml(d.hero.title)}</h1>
          <p>${escapeHtml(d.hero.description)}</p>
          <div class="hero-actions" style="margin-top:1.75rem;">
            <a
              href="${escapeHtml(OMS_SITE_CONFIG.downloadUrl)}"
              data-config-href="downloadUrl"
              class="btn btn-primary"
              rel="noopener noreferrer"
            >
              ${escapeHtml(d.hero.primaryBtnPrefix)} (<span data-config-text="latestVersion">${escapeHtml(
    OMS_SITE_CONFIG.latestVersion
  )}</span>)
            </a>
            <a
              href="${escapeHtml(OMS_SITE_CONFIG.githubReleasesUrl)}"
              data-config-href="githubReleasesUrl"
              class="btn btn-secondary"
              rel="noopener noreferrer"
            >
              ${escapeHtml(d.hero.secondaryBtn)}
            </a>
          </div>
          <div class="meta-line" style="margin-top:1rem;">
            <span data-config-text="targetPlatform">${escapeHtml(
              OMS_SITE_CONFIG.targetPlatform
            )}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="tabular-nums" data-config-text="releaseDate">${escapeHtml(
              OMS_SITE_CONFIG.releaseDate
            )}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>${escapeHtml(d.hero.sizeNote)}</span>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container grid-2">
          <div>
            <h2>${escapeHtml(d.specs.title)}</h2>
            <p class="section-lead" style="margin-bottom:1.25rem;">${escapeHtml(
              d.specs.description
            )}</p>
            <div class="spec-table-wrap">
              <table class="spec-table">
                <tbody>
                  ${d.specs.rows
                    .map(
                      (row) => `<tr>
                    <th scope="row">${escapeHtml(row.label)}</th>
                    <td>${formatTechnicalText(row.value)}</td>
                  </tr>`
                    )
                    .join("\n                  ")}
                </tbody>
              </table>
            </div>
          </div>

          <div class="surface-card">
            <div>
              <span class="editorial-index">${escapeHtml(d.install.index)}</span>
              <h2>${escapeHtml(d.install.title)}</h2>
              <ol class="feature-list" style="margin-top:1rem;">
                ${d.install.steps
                  .map((step) => `<li>${formatTechnicalText(step)}</li>`)
                  .join("\n                ")}
              </ol>

              <div class="docs-note" style="margin-top:1.35rem;">
                <strong>${escapeHtml(d.install.releaseNotePrefix)}</strong> ${escapeHtml(
    d.install.releaseNoteBodyBefore
  )}
                <span data-config-text="latestVersion">${escapeHtml(
                  OMS_SITE_CONFIG.latestVersion
                )}</span> —
                <a href="${buildRoutePath(
                  locale,
                  "changelog"
                )}" style="color:var(--accent-blue);text-decoration:underline;">${escapeHtml(
    d.install.releaseNoteLinkText
  )}</a>${escapeHtml(d.install.releaseNoteBodyAfter)}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>`;
}

function renderDocumentationMain(locale, dict) {
  const docs = dict.docs;
  const sidebarLinks = docs.sections
    .map(
      (sec, idx) =>
        `<a href="#${escapeHtml(sec.id)}"${idx === 0 ? ' class="is-current"' : ""}>${escapeHtml(
          sec.navTitle
        )}</a>`
    )
    .join("\n              ");

  const sectionsHtml = docs.sections
    .map((sec) => {
      const blocks = [`<h2>${escapeHtml(sec.heading)}</h2>`];

      if (sec.paragraphs) {
        for (const p of sec.paragraphs) {
          blocks.push(`<p>${formatTechnicalText(p)}</p>`);
        }
      }

      if (sec.orderedList) {
        blocks.push(
          `<ol>\n${sec.orderedList
            .map((li) => `                <li>${formatTechnicalText(li)}</li>`)
            .join("\n")}\n              </ol>`
        );
      }

      if (sec.bullets) {
        blocks.push(
          `<ul>\n${sec.bullets
            .map((li) => `                <li>${formatTechnicalText(li)}</li>`)
            .join("\n")}\n              </ul>`
        );
      }

      if (sec.command && sec.commandId) {
        blocks.push(`<div style="margin-top:1rem;">
                <pre><code id="${escapeHtml(sec.commandId)}">${escapeHtml(
          sec.command
        )}</code></pre>
                <button type="button" class="btn btn-secondary btn-sm" style="margin-top:0.65rem;" data-copy-target="${escapeHtml(
                  sec.commandId
                )}">${escapeHtml(dict.common.copyCommand)}</button>
              </div>`);
      }

      if (sec.afterParagraph) {
        blocks.push(`<p>${formatTechnicalText(sec.afterParagraph)}</p>`);
      }

      if (sec.note) {
        blocks.push(`<div class="docs-note">${formatTechnicalText(sec.note)}</div>`);
      }

      if (sec.faqLinkText) {
        blocks.push(
          `<div style="margin-top:1rem;"><a href="${buildRoutePath(
            locale,
            "faq"
          )}" class="btn btn-secondary btn-sm">${escapeHtml(sec.faqLinkText)}</a></div>`
        );
      }

      return `            <section id="${escapeHtml(sec.id)}" class="docs-section">
              ${blocks.join("\n              ")}
            </section>`;
    })
    .join("\n\n");

  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${escapeHtml(docs.hero.kicker)}</span>
          <h1>${escapeHtml(docs.hero.title)}</h1>
          <p>${escapeHtml(docs.hero.description)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container docs-layout">
          <aside class="docs-sidebar" aria-label="${escapeHtml(docs.sidebarTitle)}">
            <h2 style="font-size:0.95rem;">${escapeHtml(docs.sidebarTitle)}</h2>
            <nav class="docs-nav">
              ${sidebarLinks}
            </nav>
          </aside>

          <article class="docs-article">
${sectionsHtml}
          </article>
        </div>
      </section>
    </main>`;
}

function renderFaqMain(locale, dict) {
  const faq = dict.faq;
  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${escapeHtml(faq.hero.kicker)}</span>
          <h1>${escapeHtml(faq.hero.title)}</h1>
          <p>${escapeHtml(faq.hero.description)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="grid-2">
            ${faq.items
              .map(
                (item, idx) => `<article class="surface-card">
              <div>
                <span class="editorial-index">${String(idx + 1).padStart(2, "0")}</span>
                <h2 style="font-size:1.15rem;">${formatTechnicalText(item.question)}</h2>
                <p>${formatTechnicalText(item.answer)}</p>
              </div>
            </article>`
              )
              .join("\n            ")}
          </div>

          <div style="margin-top:2.25rem;">
            <a href="${buildRoutePath(locale, "documentation")}" class="btn btn-secondary">${escapeHtml(
    faq.ctaDocs
  )}</a>
          </div>
        </div>
      </section>
    </main>`;
}

function renderChangelogMain(dict) {
  const ch = dict.changelog;
  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${escapeHtml(ch.hero.kicker)}</span>
          <h1>${escapeHtml(ch.hero.title)}</h1>
          <p>${escapeHtml(ch.hero.description)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div id="changelog-entries" class="changelog-list" aria-live="polite"></div>
        </div>
      </section>
    </main>`;
}

function renderAboutMain(dict) {
  const ab = dict.about;
  return `    <main id="main-content">
      <section class="page-hero">
        <div class="container">
          <span class="kicker">${escapeHtml(ab.hero.kicker)}</span>
          <h1>${escapeHtml(ab.hero.title)}</h1>
          <p>${escapeHtml(ab.hero.description)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container grid-2">
          <div>
            <h2>${escapeHtml(ab.vision.title)}</h2>
            <p class="section-lead">${escapeHtml(ab.vision.lead)}</p>
            <p style="margin-top:1rem;color:var(--text-secondary);">${escapeHtml(ab.vision.body)}</p>
          </div>

          <div class="surface-card">
            <div>
              <h3>${escapeHtml(ab.principles.title)}</h3>
              <ul class="feature-list" style="margin-top:1rem;">
                ${ab.principles.items
                  .map(
                    (p) =>
                      `<li><strong>${escapeHtml(p.label)}</strong> ${formatTechnicalText(
                        p.text
                      )}</li>`
                  )
                  .join("\n                ")}
              </ul>
            </div>
            <div style="margin-top:1.75rem;display:flex;flex-wrap:wrap;gap:0.75rem;">
              <a href="${escapeHtml(
                OMS_SITE_CONFIG.githubRepoUrl
              )}" data-config-href="githubRepoUrl" class="btn btn-primary btn-sm" rel="noopener noreferrer">${escapeHtml(
    ab.principles.githubBtn
  )}</a>
              <a href="${escapeHtml(
                OMS_SITE_CONFIG.githubIssuesUrl
              )}" data-config-href="githubIssuesUrl" class="btn btn-secondary btn-sm" rel="noopener noreferrer">${escapeHtml(
    ab.principles.supportBtn
  )}</a>
            </div>
          </div>
        </div>
      </section>
    </main>`;
}

export function renderLocalizedPage({ locale, pageKey, routeSegment, ogImage }) {
  const dict = TRANSLATION_DICTIONARIES[locale];
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === locale) || SUPPORTED_LANGUAGES[0];

  const metaByKey = {
    home: dict.home.meta,
    features: dict.features.meta,
    styles: dict.styles.meta,
    download: dict.download.meta,
    documentation: dict.docs.meta,
    faq: dict.faq.meta,
    changelog: dict.changelog.meta,
    about: dict.about.meta,
  };

  let jsonLd = null;
  if (pageKey === "home") {
    jsonLd = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: OMS_SITE_CONFIG.productName,
      alternateName: OMS_SITE_CONFIG.shortName,
      inLanguage: locale,
      operatingSystem: "Windows 10, Windows 11",
      applicationCategory: "MultimediaApplication",
      description: dict.home.meta.description,
      softwareVersion: OMS_SITE_CONFIG.latestVersion,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    };
  } else if (pageKey === "faq") {
    jsonLd = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: locale,
      mainEntity: dict.faq.items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    };
  }

  let mainHtml = "";
  let extraScripts = "";
  if (pageKey === "home") {
    mainHtml = renderHomeMain(locale, dict);
    extraScripts = `\n    <script type="module" src="/js/home.js"></script>`;
  } else if (pageKey === "features") {
    mainHtml = renderFeaturesMain(dict);
  } else if (pageKey === "styles") {
    mainHtml = renderStylesMain(dict);
    extraScripts = `\n    <script type="module" src="/js/styles-gallery.js"></script>`;
  } else if (pageKey === "download") {
    mainHtml = renderDownloadMain(locale, dict);
  } else if (pageKey === "documentation") {
    mainHtml = renderDocumentationMain(locale, dict);
    extraScripts = `\n    <script type="module" src="/js/docs.js"></script>`;
  } else if (pageKey === "faq") {
    mainHtml = renderFaqMain(locale, dict);
  } else if (pageKey === "changelog") {
    mainHtml = renderChangelogMain(dict);
    extraScripts = `\n    <script type="module" src="/js/changelog.js"></script>`;
  } else if (pageKey === "about") {
    mainHtml = renderAboutMain(dict);
  }

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
${renderHead({
  locale,
  langMeta,
  meta: metaByKey[pageKey],
  routeSegment,
  ogImage,
  jsonLd,
})}
  <body>
${renderHeader(locale, dict, langMeta, routeSegment, false)}

${mainHtml}

${renderFooter(locale, dict, false)}

    <script type="module" src="/js/layout.js"></script>${extraScripts}
  </body>
</html>
`;
}

export function renderRootRedirectPage() {
  const defaultMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === DEFAULT_LANGUAGE) || SUPPORTED_LANGUAGES[0];
  const supportedJson = JSON.stringify(LANGUAGE_CODES);

  const prePaintScript = `    <script>
      (function () {
        var supported = ${supportedJson};
        var saved = null;
        try {
          saved = window.localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
        } catch (e) {}
        var target = supported.indexOf(saved) !== -1 ? saved : null;
        if (!target && typeof navigator !== "undefined") {
          var langs = Array.isArray(navigator.languages) && navigator.languages.length
            ? navigator.languages
            : [navigator.language];
          for (var i = 0; i < langs.length; i++) {
            var code = String(langs[i] || "").toLowerCase().split("-")[0];
            if (supported.indexOf(code) !== -1) {
              target = code;
              break;
            }
          }
        }
        target = target || ${JSON.stringify(DEFAULT_LANGUAGE)};
        window.location.replace("/" + target + "/" + window.location.search + window.location.hash);
      })();
    </script>`;

  const baseHtml = renderLocalizedPage({
    locale: DEFAULT_LANGUAGE,
    pageKey: "home",
    routeSegment: "",
    ogImage: "/assets/images/studio-backdrop.jpg",
  });

  // Inject pre-paint redirect script and noscript refresh inside <head> while keeping full Indonesian SSR fallback
  return baseHtml.replace(
    '    <link rel="stylesheet" href="/css/main.css" />',
    `    <link rel="stylesheet" href="/css/main.css" />\n${prePaintScript}\n    <noscript><meta http-equiv="refresh" content="0;url=/${defaultMeta.code}/" /></noscript>`
  );
}

export function renderLegacyRouteRedirect(routeSegment) {
  const cleanSegment = routeSegment.replace(/^\/+|\/+$/g, "");
  const defaultTarget = `/${DEFAULT_LANGUAGE}/${cleanSegment}/`;
  const canonicalUrl = `${OMS_SITE_CONFIG.siteUrl.replace(/\/+$/, "")}${defaultTarget}`;
  const supportedJson = JSON.stringify(LANGUAGE_CODES);

  return `<!DOCTYPE html>
<html lang="${escapeHtml(DEFAULT_LANGUAGE)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting — Oh My Stream (OMS)</title>
    <meta name="description" content="Mengarahkan ke versi bahasa pilihan Anda pada website Oh My Stream." />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <script>
      (function () {
        var supported = ${supportedJson};
        var saved = null;
        try {
          saved = window.localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
        } catch (e) {}
        var target = supported.indexOf(saved) !== -1 ? saved : null;
        if (!target && typeof navigator !== "undefined") {
          var langs = Array.isArray(navigator.languages) && navigator.languages.length
            ? navigator.languages
            : [navigator.language];
          for (var i = 0; i < langs.length; i++) {
            var code = String(langs[i] || "").toLowerCase().split("-")[0];
            if (supported.indexOf(code) !== -1) {
              target = code;
              break;
            }
          }
        }
        target = target || ${JSON.stringify(DEFAULT_LANGUAGE)};
        window.location.replace("/" + target + "/${cleanSegment}/" + window.location.search + window.location.hash);
      })();
    </script>
    <noscript><meta http-equiv="refresh" content="0;url=${escapeHtml(defaultTarget)}" /></noscript>
  </head>
  <body style="background:#07080d;color:#f3f4f6;font-family:system-ui,sans-serif;padding:2rem;">
    <p>Redirecting to <a href="${escapeHtml(defaultTarget)}" style="color:#38bdf8;">${escapeHtml(defaultTarget)}</a>...</p>
  </body>
</html>
`;
}

export function renderLocaleAliasRedirect(locale, targetSegment) {
  const cleanTarget = `/${locale}/${targetSegment.replace(/^\/+|\/+$/g, "")}/`;
  const canonicalUrl = `${OMS_SITE_CONFIG.siteUrl.replace(/\/+$/, "")}${cleanTarget}`;
  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting — Oh My Stream (OMS)</title>
    <meta name="description" content="Mengalihkan ke halaman dokumentasi resmi Oh My Stream." />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta http-equiv="refresh" content="0;url=${escapeHtml(cleanTarget)}" />
    <script>
      window.location.replace(${JSON.stringify(cleanTarget)} + window.location.hash);
    </script>
  </head>
  <body style="background:#07080d;color:#f3f4f6;font-family:system-ui,sans-serif;padding:2rem;">
    <p>Redirecting to <a href="${escapeHtml(cleanTarget)}" style="color:#38bdf8;">${escapeHtml(cleanTarget)}</a>...</p>
  </body>
</html>
`;
}

export function render404Page() {
  const locale = DEFAULT_LANGUAGE;
  const dict = TRANSLATION_DICTIONARIES[locale];
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === locale) || SUPPORTED_LANGUAGES[0];

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(dict.notFound.meta.title)}</title>
    <meta name="description" content="${escapeHtml(dict.notFound.meta.description)}" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#07080D" />
    <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/css/main.css" />
  </head>
  <body data-page="404">
${renderHeader(locale, dict, langMeta, "", true)}

    <main id="main-content">
      <section class="section">
        <div class="container">
          <div class="surface-card" style="max-width:42rem;padding:2.5rem;">
            <span id="not-found-kicker" class="kicker" data-i18n="notFound.kicker">${escapeHtml(
              dict.notFound.kicker
            )}</span>
            <h1 id="not-found-title" style="font-size:clamp(2rem,4vw,2.75rem);" data-i18n="notFound.title">${escapeHtml(
              dict.notFound.title
            )}</h1>
            <p id="not-found-description" style="margin-top:1rem;color:var(--text-secondary);" data-i18n="notFound.description">${escapeHtml(
              dict.notFound.description
            )}</p>
            <div class="hero-actions" style="margin-top:1.75rem;">
              <a id="not-found-home" href="/${locale}/" data-route-key="home" data-i18n="notFound.homeBtn" class="btn btn-primary">${escapeHtml(
    dict.notFound.homeBtn
  )}</a>
              <a id="not-found-download" href="/${locale}/download/" data-route-key="download" data-i18n="notFound.downloadBtn" class="btn btn-secondary">${escapeHtml(
    dict.notFound.downloadBtn
  )}</a>
              <a id="not-found-docs" href="/${locale}/documentation/" data-route-key="documentation" data-i18n="notFound.docsBtn" class="btn btn-ghost">${escapeHtml(
    dict.notFound.docsBtn
  )}</a>
            </div>
          </div>
        </div>
      </section>
    </main>

${renderFooter(locale, dict, true)}

    <script type="module" src="/js/not-found.js"></script>
    <script type="module" src="/js/layout.js"></script>
  </body>
</html>
`;
}

export function renderMultilingualSitemap() {
  const siteUrl = OMS_SITE_CONFIG.siteUrl.replace(/\/+$/, "");
  const lastmod = OMS_SITE_CONFIG.releaseDate;

  const urlEntries = [];
  for (const page of PAGE_DEFINITIONS) {
    const alternatesXml = SUPPORTED_LANGUAGES.map(
      (alt) =>
        `    <xhtml:link rel="alternate" hreflang="${escapeHtml(
          alt.hreflang
        )}" href="${escapeHtml(buildAbsoluteUrl(siteUrl, alt.code, page.routeSegment))}" />`
    )
      .concat(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(
          buildAbsoluteUrl(siteUrl, DEFAULT_LANGUAGE, page.routeSegment)
        )}" />`
      )
      .join("\n");

    for (const lang of SUPPORTED_LANGUAGES) {
      const loc = buildAbsoluteUrl(siteUrl, lang.code, page.routeSegment);
      const priority = page.routeSegment === "" ? "1.0" : "0.8";
      urlEntries.push(`  <url>
    <loc>${escapeHtml(loc)}</loc>
    <lastmod>${escapeHtml(lastmod)}</lastmod>
    <priority>${priority}</priority>
${alternatesXml}
  </url>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
>
${urlEntries.join("\n")}
</urlset>
`;
}

export function renderRobotsTxt() {
  const siteUrl = OMS_SITE_CONFIG.siteUrl.replace(/\/+$/, "");
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}
