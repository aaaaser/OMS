# Oh My Stream (OMS) — Static Showcase Website

Folder `website/` adalah situs statis terpisah untuk publikasi dokumentasi, landing page, dan informasi rilis **Oh My Stream** di **GitHub Pages** (atau custom domain di masa depan).

Situs ini **tidak bergantung** pada server lokal OMS, Node.js, maupun backend apa pun.

## Struktur
- `index.html` — Halaman showcase utama (Hero, Features, Local Architecture, Quick Start, `.omsstyle`, Changelog, Download CTA).
- `styles.css` — Stylesheet statis mandiri tanpa bundler.

## Cara Deploy ke GitHub Pages
1. Buka repository GitHub Anda → **Settings** → **Pages**.
2. Pada bagian **Build and deployment**, pilih **Deploy from a branch** (atau gunakan GitHub Actions untuk mengunggah isi folder `website/`).
3. Pastikan seluruh path aset menggunakan path relatif (`./styles.css`, `./`), sehingga langsung kompatibel dengan URL subpath `https://USERNAME.github.io/REPOSITORY/` maupun custom domain (`CNAME`).
