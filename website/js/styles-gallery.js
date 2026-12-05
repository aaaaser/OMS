import { OMS_SITE_CONFIG } from "/config/site-config.js";

const grid = document.getElementById("styles-gallery-grid");
const filterButtons = document.querySelectorAll("[data-style-filter]");
const modal = document.getElementById("style-preview-modal");
const modalClose = document.getElementById("style-modal-close");
const modalTitle = document.getElementById("style-modal-title");
const modalMeta = document.getElementById("style-modal-meta");
const modalPreviewBox = document.getElementById("style-modal-preview");
const modalDesc = document.getElementById("style-modal-desc");
const modalActions = document.getElementById("style-modal-actions");

let currentCategory = "all";

function createStyleCard(style) {
  const card = document.createElement("article");
  card.className = "style-card";
  card.dataset.category = style.category;

  const previewBox = document.createElement("div");
  previewBox.className = "style-preview-box";

  const alertSample = document.createElement("div");
  alertSample.className = "style-alert-sample";
  alertSample.style.background = style.bgColor;
  alertSample.style.color = style.accentColor;
  alertSample.style.borderColor = style.accentColor;

  const sampleMeta = document.createElement("div");
  sampleMeta.style.fontSize = "0.75rem";
  sampleMeta.style.fontWeight = "600";
  sampleMeta.style.color = style.accentColor;
  sampleMeta.textContent = style.categoryLabel;

  const sampleTitle = document.createElement("div");
  sampleTitle.style.fontFamily = "var(--font-display)";
  sampleTitle.style.fontWeight = "700";
  sampleTitle.style.fontSize = "1.02rem";
  sampleTitle.style.marginTop = "0.2rem";
  sampleTitle.style.color = style.textColor;
  sampleTitle.textContent = style.sampleUser;

  const sampleSub = document.createElement("div");
  sampleSub.style.fontSize = "0.84rem";
  sampleSub.style.color = style.textColor;
  sampleSub.style.opacity = "0.86";
  sampleSub.textContent = style.sampleMessage;

  alertSample.append(sampleMeta, sampleTitle, sampleSub);
  previewBox.appendChild(alertSample);

  const body = document.createElement("div");
  body.className = "style-card-body";

  const copyWrap = document.createElement("div");
  const metaLine = document.createElement("div");
  metaLine.className = "meta-line";
  metaLine.innerHTML = `<span>${style.categoryLabel}</span><span class="meta-sep" aria-hidden="true">·</span><span>${style.isDemo ? "Demo Preview" : "Included .omsstyle"}</span>`;

  const heading = document.createElement("h3");
  heading.style.marginTop = "0.45rem";
  heading.textContent = style.name;

  const desc = document.createElement("p");
  desc.style.marginTop = "0.4rem";
  desc.style.fontSize = "0.9rem";
  desc.style.color = "var(--text-secondary)";
  desc.textContent = style.description;

  copyWrap.append(metaLine, heading, desc);

  const actions = document.createElement("div");
  actions.className = "style-card-actions";

  const inspectBtn = document.createElement("button");
  inspectBtn.type = "button";
  inspectBtn.className = "btn btn-secondary btn-sm";
  inspectBtn.textContent = "Inspect Details";
  inspectBtn.addEventListener("click", () => openStyleModal(style));
  actions.appendChild(inspectBtn);

  if (style.downloadUrl) {
    const dlLink = document.createElement("a");
    dlLink.href = style.downloadUrl;
    dlLink.download = style.downloadFilename || `${style.id}.omsstyle`;
    dlLink.className = "btn btn-primary btn-sm";
    dlLink.textContent = "Download .omsstyle";
    actions.appendChild(dlLink);
  }

  body.append(copyWrap, actions);
  card.append(previewBox, body);
  return card;
}

function renderGallery() {
  if (!grid) return;
  grid.innerHTML = "";
  const items = OMS_SITE_CONFIG.demoStyles.filter(
    (s) => currentCategory === "all" || s.category === currentCategory
  );

  for (const style of items) {
    grid.appendChild(createStyleCard(style));
  }
}

function openStyleModal(style) {
  if (!modal || !modalTitle || !modalMeta || !modalPreviewBox || !modalDesc || !modalActions) {
    return;
  }

  modalTitle.textContent = style.name;
  modalMeta.textContent = `${style.categoryLabel} · ${style.animationLabel} · ${
    style.isDemo ? "Demo Preset (Editable inside OMS App)" : "Built-in .omsstyle Package"
  }`;
  modalDesc.textContent = style.description;

  modalPreviewBox.innerHTML = "";
  const sample = document.createElement("div");
  sample.className = "style-alert-sample";
  sample.style.background = style.bgColor;
  sample.style.borderColor = style.accentColor;
  sample.innerHTML = `
    <div style="font-size:0.78rem;font-weight:600;color:${style.accentColor}">${style.categoryLabel}</div>
    <div style="font-family:var(--font-display);font-size:1.25rem;font-weight:700;color:${style.textColor};margin-top:0.25rem">${style.sampleUser}</div>
    <div style="font-size:0.92rem;color:${style.textColor};opacity:0.88;margin-top:0.2rem">${style.sampleMessage}</div>
  `;
  modalPreviewBox.appendChild(sample);

  modalActions.innerHTML = "";
  if (style.downloadUrl) {
    const dl = document.createElement("a");
    dl.href = style.downloadUrl;
    dl.download = style.downloadFilename || `${style.id}.omsstyle`;
    dl.className = "btn btn-primary btn-sm";
    dl.textContent = "Download .omsstyle File";
    modalActions.appendChild(dl);
  } else {
    const note = document.createElement("span");
    note.style.fontSize = "0.86rem";
    note.style.color = "var(--text-secondary)";
    note.textContent =
      "Available as an interactive preset inside the local OMS Overlay Library and exportable to .omsstyle from your studio.";
    modalActions.appendChild(note);
  }

  modal.hidden = false;
  modalClose?.focus();
}

function closeStyleModal() {
  if (!modal) return;
  modal.hidden = true;
}

for (const btn of filterButtons) {
  btn.addEventListener("click", () => {
    const cat = btn.getAttribute("data-style-filter") || "all";
    currentCategory = cat;
    for (const other of filterButtons) {
      const isMatch = other === btn;
      other.classList.toggle("is-active", isMatch);
      other.setAttribute("aria-pressed", String(isMatch));
    }
    renderGallery();
  });
}

modalClose?.addEventListener("click", closeStyleModal);
modal?.addEventListener("click", (event) => {
  if (event.target === modal) closeStyleModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal && !modal.hidden) {
    closeStyleModal();
  }
});

renderGallery();
