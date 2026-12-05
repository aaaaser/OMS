import { OMS_SITE_CONFIG } from "/config/site-config.js";

const container = document.getElementById("changelog-entries");

if (container) {
  container.innerHTML = "";

  for (const release of OMS_SITE_CONFIG.changelog) {
    const article = document.createElement("article");
    article.className = "changelog-entry";
    article.id = release.version;

    const meta = document.createElement("div");
    meta.className = "meta-line";
    meta.innerHTML = `<strong style="color:var(--accent-blue);font-family:var(--font-mono)">${release.version}</strong><span class="meta-sep" aria-hidden="true">·</span><time class="tabular-nums" datetime="${release.date}">${release.date}</time>`;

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
      { label: "New Features", items: release.features },
      { label: "Improvements", items: release.improvements },
      { label: "Bug Fixes", items: release.fixes },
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
