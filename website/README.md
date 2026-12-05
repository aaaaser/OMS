# Oh My Stream (OMS) — Official Product Website

Website resmi pengenalan, dokumentasi, galeri style, dan distribusi rilis untuk **Oh My Stream (OMS)** — *Your Stream, Your Style.*

Website ini sepenuhnya terpisah dari runtime lokal aplikasi OMS (`server.ts`, WebSocket, virtual host, `Start OMS.bat`) dan dirancang untuk dipublikasikan sebagai static site multi-bahasa di **Vercel**.

## Struktur Bahasa & URL (i18n)

Bahasa yang didukung secara resmi:
- **Bahasa Indonesia (`id`)** — Default
- **English (`en`)**

Setiap halaman dibuat secara statis ke `website/dist/` lengkap dengan tag `<html lang>`, `<link rel="canonical">`, `<link rel="alternate" hreflang="...">`, Open Graph (`og:locale`), dan `sitemap.xml` multi-bahasa:

| Halaman | Bahasa Indonesia (`id`) | English (`en`) |
| --- | --- | --- |
| Home | `/id/` | `/en/` |
| Features | `/id/features/` | `/en/features/` |
| Styles Gallery | `/id/styles/` | `/en/styles/` |
| Download | `/id/download/` | `/en/download/` |
| Documentation | `/id/documentation/` | `/en/documentation/` |
| FAQ | `/id/faq/` | `/en/faq/` |
| Changelog | `/id/changelog/` | `/en/changelog/` |
| About | `/id/about/` | `/en/about/` |

- Mengunjungi `/` atau rute lama tanpa awalan bahasa akan memilih bahasa dari preferensi tersimpan (`localStorage` key `oms_website_lang`), lalu fallback ke bahasa browser jika tersedia, dan default ke `/id/`.
- Language Switcher di navbar (desktop & mobile) menyimpan pilihan manual pengunjung dan mengarahkan ke halaman yang sama pada bahasa target.

## Struktur Folder

```text
website/
├── config/
│   └── site-config.js           # Konfigurasi netral bahasa (URL GitHub, versi, sosial)
├── translations/
│   ├── languages.js             # Registry bahasa yang didukung (DEFAULT_LANGUAGE = "id")
│   ├── id.js                    # Dictionary Bahasa Indonesia
│   ├── en.js                    # Dictionary Bahasa Inggris
│   └── index.js                 # Resolver URL, preferensi localStorage, deteksi browser
├── css/
│   └── main.css
├── js/
│   ├── layout.js                # Switcher bahasa navbar/mobile, keyboard nav, bindings
│   ├── home.js                  # Simulator overlay interaktif
│   ├── styles-gallery.js        # Galeri filter & modal pratinjau .omsstyle
│   ├── docs.js                  # Scroll spy dokumentasi & tombol salin perintah
│   ├── changelog.js             # Renderer changelog terlokalisasi
│   └── not-found.js             # Lokalisasi halaman 404.html secara dinamis
├── assets/
├── downloads/
│   └── gift-celebration.omsstyle
├── scripts/
│   ├── render-pages.mjs         # Generator HTML multi-bahasa, 404, sitemap, robots
│   ├── build.mjs                # Build ke dist/, audit kesetaraan key, & validasi link
│   └── dev-server.mjs           # Server statis lokal dengan auto-rebuild
├── vercel.json
└── package.json
```

## Menambah Bahasa Baru

Arsitektur i18n dirancang modular:
1. Tambahkan metadata bahasa baru pada array `SUPPORTED_LANGUAGES` di `website/translations/languages.js`.
2. Salin `website/translations/id.js` menjadi `website/translations/<kode>.js`, terjemahkan seluruh key, lalu daftarkan pada `TRANSLATION_DICTIONARIES` di `website/translations/index.js`.
3. Jalankan `npm run build` — skrip build otomatis memverifikasi kesetaraan seluruh key terjemahan, merender halaman `/<kode>/...`, menambahkan opsi ke Language Switcher, serta memperbarui `sitemap.xml` dan tag `hreflang`.

## Menjalankan Secara Lokal

Dari folder `website/`:

```bash
npm run dev
```

Atau build dan pratinjau hasil output produksi (`dist/`):

```bash
npm run build
npm run preview
```

## Konfigurasi Deployment Vercel

Saat menghubungkan repositori GitHub OMS ke **Vercel**:

- **Root Directory**: `website`
- **Framework Preset**: `Other`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

`website/vercel.json` mengaktifkan `cleanUrls: true` dan `trailingSlash: true` agar seluruh rute `/id/...` dan `/en/...` berfungsi normal saat dibuka langsung atau di-refresh.
