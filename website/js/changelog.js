import {
  getDictionary,
  getLocaleFromPath,
  resolvePreferredLanguage,
} from "/translations/index.js";

const locale =
  getLocaleFromPath(window.location.pathname) || resolvePreferredLanguage();
const changelogData = getDictionary(locale).changelog;

const container = document.getElementById("changelog-entries");

if (container) {
  container.innerHTML = "";

  for (const release of changelogData.entries) {
    const article = document.createElement("article");
    article.className = "changelog-entry";
    article.id = release.version;

    const meta = document.createElement("div");
    meta.className = "meta-line";

    const versionStrong = document.createElement("strong");
    versionStrong.style.color = "var(--accent-blue)";
    versionStrong.style.fontFamily = "var(--font-mono)";
    versionStrong.textContent = release.version;

    const sep = document.createElement("span");
    sep.className = "meta-sep";
    sep.setAttribute("aria-hidden", "true");
    sep.textContent = "·";

    const timeEl = document.createElement("time");
    timeEl.className = "tabular-nums";
    timeEl.setAttribute("datetime", release.date);
    timeEl.textContent = release.date;

    meta.append(versionStrong, sep, timeEl);

    const title = document.createElement("h2");
    title.style.fontSize = "1.45rem";
    title.style.marginTop = "0.55rem";
    title.textContent = release.title;

    const summary = document.createElement("p");
    summary.style.marginTop = "0.55rem";
    summary.style.color = "var(--text-secondary)";
    summary.textContent = release.summary;

    const columns = document.createElement("div");
    columns.className = "changelog-columns";

    const groups = [
      { label: changelogData.labels.features, items: release.features },
      { label: changelogData.labels.improvements, items: release.improvements },
      { label: changelogData.labels.fixes, items: release.fixes },
    ];

    for (const grp of groups) {
      const col = document.createElement("div");
      col.className = "changelog-group";
      const h4 = document.createElement("h4");
      h4.textContent = grp.label;
      const ul = document.createElement("ul");
      for (const item of grp.items) {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
      }
      col.append(h4, ul);
      columns.appendChild(col);
    }

    article.append(meta, title, summary, columns);
    container.appendChild(article);
  }
}
