# Oh My Stream (OMS) — Official Product Website

Website resmi pengenalan, dokumentasi, galeri style, dan distribusi rilis untuk **Oh My Stream (OMS)** — *Your Stream, Your Style.*

Website ini sepenuhnya terpisah dari runtime lokal aplikasi OMS (`server.ts`, WebSocket, virtual host, `Start OMS.bat`) dan dirancang untuk dipublikasikan sebagai static site di **Vercel**.

## Struktur Folder

```text
website/
├── index.html                   # Home page
├── features/index.html          # Features page
├── styles/index.html            # Styles Gallery page
├── download/index.html          # Windows Download page
├── docs/index.html              # Documentation (12 sections)
├── changelog/index.html         # Release Changelog
├── about/index.html             # About OMS
├── 404.html                     # Custom 404 page
├── robots.txt
├── sitemap.xml
├── vercel.json                  # cleanUrls & asset caching headers
├── package.json                 # dev, build, preview scripts
├── config/
│   └── site-config.js           # Konfigurasi URL GitHub, versi, demo style, changelog
├── css/
│   └── main.css
├── js/
│   ├── layout.js
│   ├── home.js
│   ├── styles-gallery.js
│   ├── docs.js
│   └── changelog.js
├── assets/
│   ├── favicon.svg
│   └── images/
│       ├── studio-backdrop.jpg
│       └── signal-mesh.jpg
├── downloads/
│   └── gift-celebration.omsstyle
└── scripts/
    ├── build.mjs                # Menghasilkan dist/ & memvalidasi seluruh link/asset
    └── dev-server.mjs           # Server statis lokal
```

## Menjalankan Secara Lokal

Dari folder `website/`:

```bash
npm run dev
```

Atau mem-build dan menguji hasil output produksi (`dist/`):

```bash
npm run build
npm run preview
```

## Konfigurasi Konten & Tautan

Edit `website/config/site-config.js` untuk memperbarui:
- `latestVersion`, `releaseDate`, `downloadUrl`
- `githubRepoUrl`, `githubReleasesUrl`, `githubIssuesUrl`
- `socialLinks` (`discord`, `youtube`, `x`)
- `demoStyles` dan `changelog`

Jika memindahkan domain utama dari `https://ohmystream.vercel.app` ke domain kustom, perbarui juga URL kanonis di `robots.txt`, `sitemap.xml`, dan tag `<link rel="canonical">` / `og:image`.

## Konfigurasi Deployment Vercel

Saat menghubungkan repositori GitHub OMS ke **Vercel**:

- **Root Directory**: `website`
- **Framework Preset**: `Other`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

`website/vercel.json` sudah mengaktifkan `cleanUrls: true` sehingga halaman seperti `/features`, `/styles`, `/download`, `/docs`, `/changelog`, dan `/about` tidak menghasilkan `404` saat dibuka langsung atau direfresh.
