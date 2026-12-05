import {
  getDictionary,
  getLocaleFromPath,
  getLocalizedPath,
  resolvePreferredLanguage,
} from "/translations/index.js";

function localize404Page() {
  const locale =
    getLocaleFromPath(window.location.pathname) || resolvePreferredLanguage();
  const dict = getDictionary(locale);

  document.documentElement.lang = locale;
  document.title = dict.notFound.meta.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute("content", dict.notFound.meta.description);
  }

  const routeMap = {
    home: getLocalizedPath("/", locale),
    features: getLocalizedPath("/features/", locale),
    styles: getLocalizedPath("/styles/", locale),
    download: getLocalizedPath("/download/", locale),
    documentation: getLocalizedPath("/documentation/", locale),
    faq: getLocalizedPath("/faq/", locale),
    changelog: getLocalizedPath("/changelog/", locale),
    about: getLocalizedPath("/about/", locale),
  };

  for (const el of document.querySelectorAll("[data-route-key]")) {
    const routeKey = el.getAttribute("data-route-key");
    if (routeKey && routeKey in routeMap) {
      el.setAttribute("href", routeMap[routeKey]);
    }
  }

  const resolveKey = (obj, dotted) =>
    dotted.split(".").reduce((acc, part) => (acc && part in acc ? acc[part] : undefined), obj);

  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    const val = key ? resolveKey(dict, key) : undefined;
    if (typeof val === "string") {
      el.textContent = val;
    }
  }
}

localize404Page();
