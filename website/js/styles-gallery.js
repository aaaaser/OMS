import {
  getDictionary,
  getLocaleFromPath,
  resolvePreferredLanguage,
} from "/translations/index.js";

const locale =
  getLocaleFromPath(window.location.pathname) || resolvePreferredLanguage();
const stylesConfig = getDictionary(locale).styles;
const labels = stylesConfig.labels;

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
let lastTriggerBtn = null;

function createStyleSampleElement(style, isModal = false) {
  const sample = document.createElement("div");
  sample.className = "style-alert-sample";
  sample.style.background = style.bgColor;
  sample.style.color = style.accentColor;
  sample.style.borderColor = style.accentColor;

  const meta = document.createElement("div");
  meta.style.fontSize = isModal ? "0.78rem" : "0.75rem";
  meta.style.fontWeight = "600";
  meta.style.color = style.accentColor;
  meta.textContent = style.categoryLabel;

  const user = document.createElement("div");
  user.style.fontFamily = "var(--font-display)";
  user.style.fontWeight = "700";
  user.style.fontSize = isModal ? "1.25rem" : "1.02rem";
  user.style.marginTop = isModal ? "0.25rem" : "0.2rem";
  user.style.color = style.textColor;
  user.textContent = style.sampleUser;

  const msg = document.createElement("div");
  msg.style.fontSize = isModal ? "0.92rem" : "0.84rem";
  msg.style.color = style.textColor;
  msg.style.opacity = isModal ? "0.88" : "0.86";
  if (isModal) msg.style.marginTop = "0.2rem";
  msg.textContent = style.sampleMessage;

  sample.append(meta, user, msg);
  return sample;
}

function createStyleCard(style) {
  const card = document.createElement("article");
  card.className = "style-card";
  card.dataset.category = style.category;

  const previewBox = document.createElement("div");
  previewBox.className = "style-preview-box";
  previewBox.appendChild(createStyleSampleElement(style, false));

  const body = document.createElement("div");
  body.className = "style-card-body";

  const copyWrap = document.createElement("div");
  const metaLine = document.createElement("div");
  metaLine.className = "meta-line";

  const catSpan = document.createElement("span");
  catSpan.textContent = style.categoryLabel;
  const sepSpan = document.createElement("span");
  sepSpan.className = "meta-sep";
  sepSpan.setAttribute("aria-hidden", "true");
  sepSpan.textContent = "·";
  const badgeSpan = document.createElement("span");
  badgeSpan.textContent = style.isDemo ? labels.demoBadge : labels.includedBadge;
  metaLine.append(catSpan, sepSpan, badgeSpan);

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
  inspectBtn.textContent = labels.inspectBtn;
  inspectBtn.addEventListener("click", () => {
    lastTriggerBtn = inspectBtn;
    openStyleModal(style);
  });
  actions.appendChild(inspectBtn);

  if (style.downloadUrl) {
    const dlLink = document.createElement("a");
    dlLink.href = style.downloadUrl;
    dlLink.download = style.downloadFilename || `${style.id}.omsstyle`;
    dlLink.className = "btn btn-primary btn-sm";
    dlLink.textContent = labels.downloadBtn;
    actions.appendChild(dlLink);
  }

  body.append(copyWrap, actions);
  card.append(previewBox, body);
  return card;
}

function renderGallery() {
  if (!grid) return;
  grid.innerHTML = "";
  const items = stylesConfig.items.filter(
    (s) => currentCategory === "all" || s.category === currentCategory
  );

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.style.color = "var(--text-secondary)";
    empty.textContent = labels.emptyState;
    grid.appendChild(empty);
    return;
  }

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
    style.isDemo ? labels.demoBadge : labels.includedBadge
  }`;
  modalDesc.textContent = style.description;

  modalPreviewBox.innerHTML = "";
  modalPreviewBox.appendChild(createStyleSampleElement(style, true));

  modalActions.innerHTML = "";
  if (style.downloadUrl) {
    const dl = document.createElement("a");
    dl.href = style.downloadUrl;
    dl.download = style.downloadFilename || `${style.id}.omsstyle`;
    dl.className = "btn btn-primary btn-sm";
    dl.textContent = labels.modalDownloadBtn;
    modalActions.appendChild(dl);
  } else {
    const note = document.createElement("span");
    note.style.fontSize = "0.86rem";
    note.style.color = "var(--text-secondary)";
    note.textContent = labels.modalDemoNote;
    modalActions.appendChild(note);
  }

  modal.hidden = false;
  modalClose?.focus();
}

function closeStyleModal() {
  if (!modal) return;
  modal.hidden = true;
  if (lastTriggerBtn && typeof lastTriggerBtn.focus === "function") {
    lastTriggerBtn.focus();
  }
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
