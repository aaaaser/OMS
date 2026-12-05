/**
 * Bahasa Indonesia (id) — Dictionary Resmi Website Oh My Stream (OMS)
 */
export const ID_TRANSLATIONS = {
  lang: "id",
  common: {
    brandName: "Oh My Stream",
    shortName: "OMS",
    tagline: "Your Stream, Your Style.",
    skipToContent: "Lewati ke konten utama",
    loading: "Memuat konten...",
    errorGeneric: "Terjadi kendala saat memuat konten.",
    copied: "Tersalin",
    copyCommand: "Salin Perintah",
    close: "Tutup",
    latestReleaseLabel: "Rilis Terbaru:",
    openMenuLabel: "Buka menu navigasi",
    closeMenuLabel: "Tutup menu navigasi",
    primaryNavLabel: "Navigasi utama",
    mobileNavLabel: "Navigasi seluler",
    languageSwitcherLabel: "Pilih bahasa",
    languageMenuLabel: "Daftar bahasa tersedia",
    activeLanguageBadge: "Aktif",
  },
  nav: {
    home: "Beranda",
    features: "Fitur",
    styles: "Styles",
    documentation: "Dokumentasi",
    faq: "FAQ",
    changelog: "Changelog",
    about: "Tentang",
    download: "Unduh",
  },
  footer: {
    description:
      "Your Stream, Your Style. Studio overlay streaming dan alert real-time lokal untuk kreator Windows.",
    productTitle: "Produk",
    resourcesTitle: "Sumber Daya",
    communityTitle: "Komunitas & Sumber",
    docsLink: "Dokumentasi",
    tiktokGuideLink: "Panduan TikTok LIVE Studio",
    obsGuideLink: "Panduan OBS Studio",
    faqLink: "Pertanyaan Umum (FAQ)",
    aboutLink: "Tentang OMS",
    githubRepo: "Repositori GitHub",
    githubReleases: "GitHub Releases",
    issueSupport: "Laporan Bug & Dukungan",
    discordCommunity: "Komunitas Discord",
    copyrightNote: "Oh My Stream (OMS) · Website Resmi Produk",
  },
  home: {
    meta: {
      title: "Oh My Stream (OMS) — Your Stream, Your Style.",
      description:
        "Oh My Stream (OMS) adalah studio overlay streaming dan alert real-time lokal untuk Windows yang dirancang bagi kreator TikTok LIVE Studio dan OBS Studio.",
      ogTitle: "Oh My Stream (OMS) — Your Stream, Your Style.",
      ogDescription:
        "Buat alert siaran real-time, teks berjalan, dan tema .omsstyle portabel langsung di Windows untuk TikTok LIVE Studio dan OBS Studio.",
    },
    hero: {
      eyebrow: "Oh My Stream · Studio Siaran Lokal",
      headline: "Your Stream, Your Style.",
      description:
        "Oh My Stream (OMS) berjalan langsung di PC Windows Anda untuk menjalankan alert TikTok LIVE secara real-time, overlay kustom, teks berjalan, serta URL Browser Source terpisah untuk TikTok LIVE Studio dan OBS Studio.",
      primaryCta: "Unduh untuk Windows",
      secondaryCta: "Jelajahi Fitur",
      metaPlatform: "Windows 10 & 11 x64",
      metaHostPrefix: "Berjalan di",
      simulatorAriaLabel: "Simulasi pratinjau overlay Oh My Stream",
      simulatorTitle: "Simulator Overlay OMS · Pratinjau Interaktif",
      simulatorControlsLabel: "Pilih jenis event overlay pratinjau",
      simulatorUrlLabel: "URL Browser Source:",
      tickerText1: "Selamat datang di live stream — yuk follow agar tidak ketinggalan!",
      tickerText2: "Alert kustom tersinkronisasi real-time lewat OMS",
      events: {
        gift: {
          tabLabel: "Alert Gift",
          kicker: "Event Gift",
          title: "@aria_stream mengirim 5x Galaxy Rose!",
          body: "Style Celebration · 500 koin · Efek suara aktif",
          url: "http://oms.local:3000/overlay/gift/gift-8f31a2",
          borderColor: "rgba(251, 191, 36, 0.65)",
          kickerColor: "#FBBF24",
        },
        follow: {
          tabLabel: "Alert Follow",
          kicker: "Event Follow",
          title: "Selamat datang @kai_plays!",
          body: "Style Neon Follow · Animasi Slide Up · Durasi 5 dtk",
          url: "http://oms.local:3000/overlay/follow/follow-4c92e1",
          borderColor: "rgba(124, 92, 255, 0.7)",
          kickerColor: "#A78BFA",
        },
        comment: {
          tabLabel: "Feed Komentar",
          kicker: "Feed Komentar",
          title: "@mika_live: Suara mic malam ini jernih banget!",
          body: "Chat Bubble · Menampilkan 5 atau 10 komentar terbaru · Timestamp opsional",
          url: "http://oms.local:3000/overlay/comment/b45f874b",
          borderColor: "rgba(56, 189, 248, 0.7)",
          kickerColor: "#38BDF8",
        },
        subscribe: {
          tabLabel: "Alert Subscribe",
          kicker: "Event Subscribe",
          title: "@devon_studio berlangganan live stream ini!",
          body: "Style Royal Crest · Tersinkronisasi via ws://oms.local:3000/ws",
          url: "http://oms.local:3000/overlay/subscribe/sub-01",
          borderColor: "rgba(192, 132, 252, 0.7)",
          kickerColor: "#C084FC",
        },
      },
    },
    whatIs: {
      kicker: "Apa itu Oh My Stream?",
      title: "Studio Web Lokal untuk Kreator Live Streaming.",
      description:
        "Oh My Stream adalah aplikasi web lokal mandiri untuk Windows. Tanpa perlu widget cloud jarak jauh atau biaya layanan signing eksternal, Anda cukup membuka OMS lewat satu file Start OMS.bat dan mengatur semuanya langsung dari browser.",
      bullets: [
        "Terhubung ke siaran publik TikTok LIVE melalui username kreator.",
        "Menghasilkan URL Browser Source transparan terpisah untuk tiap alert maupun teks ticker.",
        "Mengirim perubahan font, warna, animasi, dan teks melalui WebSocket lokal secara langsung.",
        "Menyimpan seluruh perubahan workspace secara otomatis di luar folder instalasi aplikasi.",
      ],
      mediaAlt: "Meja siaran kreator bernuansa gelap dengan mikrofon studio dan pencahayaan ungu kebiruan",
      mediaCaption: "Dirancang khusus untuk alur kerja TikTok LIVE Studio dan OBS Studio di Windows 10 dan 11.",
    },
    whyChoose: {
      kicker: "Mengapa Memilih OMS?",
      title: "Kendali Penuh Kreator Tanpa Ketergantungan Cloud.",
      description:
        "Seluruh komponen tata letak siaran berjalan langsung di komputer Anda—menjaga latensi overlay tetap rendah dan file kustomisasi mudah dipindahkan.",
      items: [
        {
          index: "01",
          title: "Berjalan Lokal di Windows",
          description:
            "Klik dua kali Start OMS.bat untuk menyalakan server lokal, memeriksa status kesiapan, lalu membuka http://oms.local:3000/.",
        },
        {
          index: "02",
          title: "Sinkronisasi Konfigurasi Real-time",
          description:
            "Perubahan tipografi, warna, teks, maupun animasi masuk langsung terlihat di OBS dan TikTok LIVE Studio tanpa muat ulang manual.",
        },
        {
          index: "03",
          title: "Tanpa Data Dummy Saat Idle",
          description:
            "Browser Source terbuka dalam kondisi transparan dan bersih sampai ada interaksi penonton asli atau pemicu uji coba dari dashboard.",
        },
        {
          index: "04",
          title: "Auto-Save Persisten",
          description:
            "Pekerjaan editor tersimpan otomatis di luar folder aplikasi lengkap dengan pemulihan draft crash, backup berotasi, dan ekspor JSON.",
        },
      ],
    },
    featured: {
      kicker: "Kemampuan Utama",
      title: "Dibangun Berdasarkan Modul Siaran Nyata.",
      description:
        "Seluruh fitur yang dijelaskan di halaman ini merujuk langsung pada kemampuan yang sudah berjalan di dalam aplikasi lokal Oh My Stream.",
      cta: "Lihat Rincian Lengkap Fitur",
      cards: [
        {
          span2: true,
          title: "URL Overlay Individual & Event Engine",
          description:
            "Kelola channel alert khusus untuk Follow, Comment (dibatasi rapi 5 atau 10 komentar terbaru), Gift, Like, Share, dan Subscribe—plus rute gabungan di /overlay, /overlay/alert, dan /overlay/chat.",
          meta: "6 Jenis Event · URL Terpadu & Per-Instance · Siap OBS & TikTok LIVE Studio",
        },
        {
          span2: false,
          title: "Konektor TikTok LIVE",
          description:
            "Masukkan username kreator TikTok publik untuk menerima gift dan event penonton via tiklive, serta uji tampilan langsung dengan fitur Test Gift.",
        },
        {
          span2: false,
          title: "Running Text & Vertical Carousel",
          description:
            "Atur setiap item ticker berjalan maupun carousel 3D vertikal secara independen lengkap dengan ID unik, gaya font, warna, opacity, dan posisi XY.",
        },
        {
          span2: false,
          title: "Paket Tema .omsstyle Portabel",
          description:
            "Simpan preset kustom atau impor file .omsstyle dari luar dengan validasi lokal ketat agar aman dari skrip berbahaya.",
        },
        {
          span2: false,
          title: "Pratinjau Langsung & Customizer",
          description:
            "Uji alert, sesuaikan transisi masuk/keluar, atur efek suara chime, dan pratinjau perubahan tampilan secara instan.",
        },
      ],
    },
    stylesSpotlight: {
      kicker: "Style Kustom",
      title: "Tema .omsstyle yang Mudah Dibagikan.",
      description:
        "Oh My Stream menyediakan preset bawaan untuk alert Follow, Comment, Gift, Like, Share, dan Subscribe—serta memungkinkan Anda mengekspor maupun mengimpor paket .omsstyle langsung dari halaman Styles.",
      bullets: [
        "Preset bawaan meliputi Neon, Celebration, Chat Bubble, Gaming, dan Minimal.",
        "Validasi paket yang ketat menolak skrip dan jenis file tidak aman saat proses impor.",
        "Style kustom dan hasil impor tersimpan aman di luar folder aplikasi saat pembaruan.",
      ],
      cta: "Jelajahi Galeri Style",
      mediaAlt: "Lapisan kaca gelap abstrak dengan pantulan cahaya ungu kebiruan melambangkan arsitektur overlay OMS",
      mediaCaption: "Lapisan Browser Source transparan yang tersinkronisasi melalui channel WebSocket.",
    },
    workflow: {
      kicker: "Cara Kerja",
      title: "Dari Unduhan hingga Siaran Langsung dalam Empat Langkah.",
      steps: [
        {
          index: "01. Jalankan",
          title: "Buka Start OMS.bat",
          description:
            "Ekstrak paket Windows lalu klik dua kali Start OMS.bat untuk menyalakan server lokal dan membuka dashboard.",
        },
        {
          index: "02. Hubungkan",
          title: "Masukkan Username Kreator",
          description:
            "Sambungkan ke siaran TikTok yang sedang live langsung dari dashboard atau uji coba menggunakan Test Gift.",
        },
        {
          index: "03. Kustomisasi",
          title: "Desain Setiap Overlay",
          description:
            "Ubah teks alert, font, warna, posisi, suara, dan item ticker—semua perubahan otomatis tersimpan selagi Anda mengedit.",
        },
        {
          index: "04. Siarkan",
          title: "Tempel ke OBS / TikTok",
          description:
            "Salin URL Overlay Individual di oms.local:3000 ke Browser Source pada TikTok LIVE Studio atau OBS Studio.",
        },
      ],
    },
    ctaBand: {
      title: "Siap Mengatur Gaya Live Stream Anda Secara Lokal?",
      description:
        "Unduh paket Windows terbaru melalui GitHub Releases atau pelajari panduan pemasangan untuk TikTok LIVE Studio dan OBS Studio.",
      primaryCta: "Unduh untuk Windows",
      secondaryCta: "Baca Dokumentasi",
    },
  },
  features: {
    meta: {
      title: "Fitur — Oh My Stream (OMS)",
      description:
        "Jelajahi fitur Oh My Stream: alert siaran kustom, manajemen URL Browser Source individual, sinkronisasi WebSocket real-time, paket .omsstyle, dan auto-save lokal.",
      ogTitle: "Fitur — Oh My Stream (OMS)",
      ogDescription:
        "Alert real-time, manajemen overlay, pengeditan teks terstruktur, paket tema .omsstyle, dan arsitektur lokal Windows.",
    },
    hero: {
      kicker: "Kemampuan Terimplementasi",
      title: "Dibangun Khusus untuk Kebutuhan Live Broadcast Nyata.",
      description:
        "Setiap modul di halaman ini merupakan fitur yang benar-benar sudah tersedia di dalam Oh My Stream. Rencana pengembangan mendatang diberi label Segera Hadir (Coming Soon).",
    },
    items: [
      {
        index: "01 · Alert",
        title: "Alert Streaming yang Dapat Dikustomisasi",
        description:
          "Atur alert terpisah untuk event Follow, Comment, Gift, Like, Share, dan Subscribe—mulai dari template teks, font, ukuran, warna, transparansi latar, posisi, animasi masuk/keluar, durasi, hingga efek suara.",
      },
      {
        index: "02 · Instance",
        title: "Manajemen Overlay & URL Individual",
        description:
          "Buat, duplikasi, aktifkan, nonaktifkan, dan kelola banyak instance overlay dengan URL terpisah di /overlay/<type>/<id>, atau gabungkan tampilan melalui /overlay, /overlay/alert, dan /overlay/chat.",
      },
      {
        index: "03 · Event Real-time",
        title: "Tampilan Event Real-time",
        description:
          "Terhubung ke ruang live publik TikTok via username kreator menggunakan tiklive, menormalisasi event ke Event Bus OMS, lalu mengirimnya lewat WebSocket—dengan overlay komentar dibatasi 5 atau 10 pesan terbaru.",
      },
      {
        index: "04 · Teks & Visual",
        title: "Pengeditan Teks & Visual Terstruktur",
        description:
          "Tersedia editor khusus untuk Running Text ticker dan Vertical Text Carousel 3D, mendukung ID item unik, pengaturan font, warna, opacity, serta geser posisi XY per item.",
      },
      {
        index: "05 · Preset",
        title: "Manajemen Style",
        description:
          "Telusuri preset bawaan untuk tiap kategori event di Overlay Library dan ganti tampilan hanya dengan satu klik tanpa menghapus teks maupun durasi alert Anda.",
      },
      {
        index: "06 · Portabilitas",
        title: "Impor & Ekspor .omsstyle",
        description:
          "Kemas desain tema overlay menjadi file JSON omsstyle/1.0 beserta aset gambar atau audio aman opsional. Paket impor divalidasi lokal dan disimpan terpisah di luar folder aplikasi.",
      },
      {
        index: "07 · Pratinjau",
        title: "Live Preview & Pemicu Uji Coba",
        description:
          "Pratinjau scene aktif di halaman /preview lalu kirim simulasi alert maupun Test Gift dari dashboard untuk memeriksa animasi, audio, dan tata letak OBS sebelum siaran.",
      },
      {
        index: "08 · Arsitektur",
        title: "Aplikasi Lokal & Auto-Save Persisten",
        description:
          "Berjalan secara lokal pada http://oms.local:3000/ lewat Start OMS.bat. Seluruh perubahan otomatis tersimpan ke %APPDATA%\\OhMyStream lengkap dengan pemulihan draft crash dan backup JSON.",
      },
    ],
    roadmap: {
      kicker: "Peta Pengembangan",
      title: "Penambahan Mendatang (Coming Soon)",
      description:
        "Fitur berikut sedang direncanakan untuk rilis mendatang dan belum termasuk dalam versi Windows saat ini.",
      items: [
        {
          meta: "Coming Soon · Multi-Platform",
          title: "Konektor Platform Streaming Tambahan",
          description:
            "Adaptor event langsung untuk Twitch, YouTube Live, dan Kick mendampingi konektor TikTok LIVE yang sudah ada.",
        },
        {
          meta: "Coming Soon · Komunitas",
          title: "Perpustakaan Paket .omsstyle Komunitas",
          description:
            "Koleksi tema .omsstyle siap unduh untuk mempercepat penataan visual berbagai genre live streaming.",
        },
      ],
    },
  },
  styles: {
    meta: {
      title: "Galeri Style — Oh My Stream (OMS)",
      description:
        "Jelajahi pratinjau style alert dan overlay Oh My Stream. Lihat detail desain demo atau unduh paket .omsstyle portabel untuk diimpor ke OMS.",
      ogTitle: "Galeri Style — Oh My Stream (OMS)",
      ogDescription:
        "Pratinjau tema overlay OMS untuk event Follow, Comment, Gift, Like, Share, dan Subscribe.",
    },
    hero: {
      kicker: "Galeri .omsstyle",
      title: "Style Overlay untuk Siaran Bernuansa Gelap.",
      description:
        "Filter pratinjau style berdasarkan kategori alert OMS. Kartu berlabel Demo Preview menampilkan contoh preset di dalam aplikasi OMS; file .omsstyle yang tersedia dapat langsung diunduh dan diimpor ke halaman Styles lokal Anda.",
    },
    filters: {
      groupLabel: "Filter style berdasarkan kategori event",
      all: "Semua Style",
      gift: "Gift",
      follow: "Follow",
      comment: "Comment",
      like: "Like",
      share: "Share",
      subscribe: "Subscribe",
    },
    labels: {
      demoBadge: "Demo Preview",
      includedBadge: "Paket .omsstyle Tersedia",
      inspectBtn: "Lihat Detail",
      downloadBtn: "Unduh .omsstyle",
      modalDownloadBtn: "Unduh File .omsstyle",
      modalDemoNote:
        "Tersedia sebagai preset interaktif di dalam Overlay Library lokal OMS dan dapat diekspor ke format .omsstyle dari studio Anda.",
      emptyState: "Belum ada style untuk kategori ini.",
    },
    items: [
      {
        id: "gift-celebration",
        name: "Celebration",
        category: "gift",
        categoryLabel: "Alert Gift",
        description:
          "Kartu sorotan emas dan amber meriah yang dirancang khusus untuk notifikasi gift kreator.",
        accentColor: "#FBBF24",
        bgColor: "#1A140B",
        textColor: "#FEF3C7",
        sampleUser: "@aria_stream",
        sampleMessage: "Mengirim 5x Galaxy Rose!",
        animationLabel: "Pop in · Zoom out · 6 dtk",
        isDemo: false,
        downloadUrl: "/downloads/gift-celebration.omsstyle",
        downloadFilename: "gift-celebration.omsstyle",
      },
      {
        id: "follow-neon",
        name: "Neon Follow",
        category: "follow",
        categoryLabel: "Alert Follow",
        description:
          "Bingkai garis ungu elektrik berkalibrasi khusus untuk overlay gelap dengan tipografi tajam.",
        accentColor: "#7C5CFF",
        bgColor: "#101223",
        textColor: "#F3F4F6",
        sampleUser: "@kai_plays",
        sampleMessage: "Baru saja mengikuti channel",
        animationLabel: "Slide Up · Fade · 5 dtk",
        isDemo: true,
      },
      {
        id: "comment-chat-bubble",
        name: "Chat Bubble",
        category: "comment",
        categoryLabel: "Overlay Komentar",
        description:
          "Kartu obrolan bersih yang menampilkan 5 atau 10 komentar terbaru penonton lengkap dengan timestamp opsional.",
        accentColor: "#38BDF8",
        bgColor: "#0F172A",
        textColor: "#E0F2FE",
        sampleUser: "@mika_live",
        sampleMessage: "Kualitas audio stream malam ini mantap!",
        animationLabel: "Feed Berjalan · 5–10 item",
        isDemo: true,
      },
      {
        id: "like-pulse",
        name: "Heart Burst",
        category: "like",
        categoryLabel: "Alert Like",
        description:
          "Kartu ringkas untuk menyorot pencapaian tap layar dan gelombang like dari penonton.",
        accentColor: "#FB7185",
        bgColor: "#1F1118",
        textColor: "#FFE4E6",
        sampleUser: "@nina_irl",
        sampleMessage: "Mengirim 250 likes",
        animationLabel: "Bounce · Fade · 4 dtk",
        isDemo: true,
      },
      {
        id: "share-social",
        name: "Social Signal",
        category: "share",
        categoryLabel: "Alert Share",
        description:
          "Banner sorotan bernuansa indigo yang mengapresiasi penonton saat membagikan siaran live.",
        accentColor: "#818CF8",
        bgColor: "#131524",
        textColor: "#E0E7FF",
        sampleUser: "@rafi_host",
        sampleMessage: "Membagikan siaran langsung",
        animationLabel: "Slide Right · Fade · 4 dtk",
        isDemo: true,
      },
      {
        id: "subscribe-royal",
        name: "Royal Crest",
        category: "subscribe",
        categoryLabel: "Alert Subscribe",
        description:
          "Kartu kontras tinggi bernuansa ungu royal untuk merayakan pelanggan baru channel Anda.",
        accentColor: "#C084FC",
        bgColor: "#161024",
        textColor: "#F5F3FF",
        sampleUser: "@devon_studio",
        sampleMessage: "Berlangganan channel ini",
        animationLabel: "Zoom · Fade · 6 dtk",
        isDemo: true,
      },
      {
        id: "follow-gaming",
        name: "Esports HUD",
        category: "follow",
        categoryLabel: "Alert Follow",
        description:
          "Desain HUD biru elektrik bersudut tegas yang cocok dipadukan dengan tata letak gaming kompetitif.",
        accentColor: "#38BDF8",
        bgColor: "#0B1320",
        textColor: "#F0F9FF",
        sampleUser: "@zenith_gg",
        sampleMessage: "Bergabung ke skuad",
        animationLabel: "Slide Left · Slide Right · 5 dtk",
        isDemo: true,
      },
      {
        id: "gift-neon",
        name: "Neon Spotlight",
        category: "gift",
        categoryLabel: "Alert Gift",
        description:
          "Sorotan gift ungu dan indigo bernuansa modern untuk sesi siaran malam hari.",
        accentColor: "#A855F7",
        bgColor: "#140F24",
        textColor: "#FAF5FF",
        sampleUser: "@sora_creator",
        sampleMessage: "Mengirim 1x Neon Crown",
        animationLabel: "Pop · Fade · 5 dtk",
        isDemo: true,
      },
    ],
  },
  download: {
    meta: {
      title: "Unduh — Oh My Stream (OMS)",
      description:
        "Unduh Oh My Stream untuk Windows 10 dan 11 (x64) melalui GitHub Releases. Lihat kebutuhan sistem, ringkasan rilis, dan panduan instalasi singkat.",
      ogTitle: "Unduh — Oh My Stream (OMS)",
      ogDescription:
        "Dapatkan rilis Windows 10/11 x64 terbaru Oh My Stream melalui GitHub Releases.",
    },
    hero: {
      kicker: "Rilis Windows",
      title: "Unduh Oh My Stream untuk Windows.",
      description:
        "Paket resmi Windows didistribusikan melalui GitHub Releases. Jalankan OMS sebagai aplikasi web lokal mandiri langsung di komputer Anda.",
      primaryBtnPrefix: "Unduh Rilis Terbaru",
      secondaryBtn: "Semua Rilis GitHub",
      sizeNote: "Lihat ukuran file aset pada GitHub Release terbaru",
    },
    specs: {
      title: "Persyaratan Sistem",
      description:
        "Spesifikasi minimum yang disarankan untuk menjalankan studio lokal OMS beserta Browser Source transparan dengan lancar.",
      rows: [
        { label: "Sistem Operasi", value: "Windows 10 / Windows 11 (64-bit)" },
        {
          label: "Runtime",
          value: "Node.js LTS (>= 20) atau runtime\\node.exe bawaan jika disertakan pada paket portabel",
        },
        { label: "Format Paket", value: "Windows Portable ZIP (OMS-win64)" },
        { label: "Port & Host Default", value: "http://oms.local:3000/ (127.0.0.1:3000)" },
        { label: "Aplikasi Siaran", value: "TikTok LIVE Studio atau OBS Studio (Browser Source)" },
        {
          label: "Penyimpanan Data Pengguna",
          value: "%APPDATA%\\OhMyStream (tersimpan aman di luar folder aplikasi)",
        },
      ],
    },
    install: {
      index: "Pemasangan Cepat",
      title: "Panduan Instalasi Singkat",
      steps: [
        "Unduh arsip rilis OMS-win64 terbaru dari GitHub Releases lalu ekstrak ke folder yang memiliki izin tulis (misalnya D:\\Apps\\OhMyStream).",
        "Jika node_modules belum ikut terpaket atau Anda menjalankan dari repositori sumber, jalankan npm install --omit=dev satu kali.",
        "Agar URL http://oms.local:3000/ dikenali TikTok LIVE Studio, buka terminal sebagai Administrator di folder OMS lalu jalankan npm run setup:host sekali.",
        "Klik dua kali Start OMS.bat. Dashboard akan otomatis terbuka di browser default setelah pemeriksaan kesehatan server siap.",
      ],
      releaseNotePrefix: "Catatan Rilis:",
      releaseNoteBodyBefore: "Baca daftar lengkap penambahan dan perbaikan untuk",
      releaseNoteLinkText: "Changelog",
      releaseNoteBodyAfter: ".",
    },
  },
  docs: {
    meta: {
      title: "Dokumentasi — Oh My Stream (OMS)",
      description:
        "Panduan resmi penggunaan Oh My Stream (OMS): instalasi Windows, pengaturan oms.local, edit alert, kelola tema .omsstyle, OBS Studio, dan TikTok LIVE Studio.",
      ogTitle: "Dokumentasi — Oh My Stream (OMS)",
      ogDescription:
        "Panduan langkah demi langkah memasang dan mengatur Oh My Stream di TikTok LIVE Studio maupun OBS Studio.",
    },
    hero: {
      kicker: "Dokumentasi",
      title: "Panduan Pengguna Oh My Stream.",
      description:
        "Panduan teknis dan penggunaan praktis berdasarkan arsitektur aplikasi lokal OMS saat ini. Bagian panduan yang masih dalam pengembangan lanjutan ditandai secara jelas.",
    },
    sidebarTitle: "Daftar Isi",
    sections: [
      {
        id: "getting-started",
        navTitle: "1. Mulai Cepat",
        heading: "1. Memulai dengan Oh My Stream",
        paragraphs: [
          "Oh My Stream menjalankan server lokal Express, WebSocket, serta antarmuka React langsung di PC Windows Anda. Seluruh pengaturan overlay tersinkronisasi melalui ws://oms.local:3000/ws tanpa bergantung pada server eksternal.",
        ],
        note: "Dokumentasi ini mencakup seluruh fitur yang sudah tersedia hingga versi rilis terbaru. Panduan visual bergambar akan dilengkapi pada pembaruan dokumentasi berikutnya.",
      },
      {
        id: "installation",
        navTitle: "2. Instalasi",
        heading: "2. Instalasi di Windows",
        orderedList: [
          "Unduh paket Windows terbaru melalui halaman Unduh.",
          "Ekstrak folder ke direktori dengan akses tulis penuh (contoh: C:\\Tools\\OhMyStream).",
          "Pastikan Node.js LTS (>= 20) sudah terpasang, atau pastikan folder runtime\\node.exe tersedia jika memakai bundel mandiri.",
          "Jika menjalankan dari source code, jalankan npm install satu kali sebelum membuka aplikasi.",
        ],
      },
      {
        id: "first-setup",
        navTitle: "3. Pengaturan Awal",
        heading: "3. Pengaturan Awal & Hostname Lokal",
        paragraphs: [
          "TikTok LIVE Studio memvalidasi alamat Browser Source secara ketat dan memerlukan hostname lokal dengan port eksplisit 3000 (http://oms.local:3000/). Jalankan utilitas setup host satu kali sebagai Administrator untuk memetakan 127.0.0.1 oms.local pada file hosts Windows:",
        ],
        commandId: "cmd-setup-host",
        command: "npm run setup:host",
        afterParagraph:
          "Setelah oms.local terpetakan, klik dua kali Start OMS.bat. Browser default Anda akan membuka http://oms.local:3000/ secara otomatis begitu server siap.",
      },
      {
        id: "dashboard-overview",
        navTitle: "4. Ringkasan Dashboard",
        heading: "4. Ringkasan Dashboard OMS",
        paragraphs: [
          "Dari dashboard utama, Anda dapat menyambungkan username kreator TikTok yang sedang live, mengirim Test Gift, memantau log event masuk, melihat status WebSocket real-time, serta memantau indikator auto-save di bilah atas.",
        ],
        bullets: [
          "Dashboard: Status koneksi TikTok LIVE, log event gift real-time, dan status scene aktif.",
          "Overlay Library & Instances: Mengelola setiap instance alert, running text, dan carousel vertikal.",
          "Styles: Menelusuri preset, menyimpan tema kustom, mengimpor, dan mengekspor file .omsstyle.",
          "Events & Preview: Memeriksa riwayat interaksi serta menguji animasi dan suara overlay.",
          "Settings: Mengatur port server, pembukaan browser otomatis, pengecekan host lokal, dan backup workspace.",
        ],
      },
      {
        id: "creating-an-overlay",
        navTitle: "5. Membuat Overlay",
        heading: "5. Membuat & Mengelola Instance Overlay",
        paragraphs: [
          "Buka halaman Overlay Instances (/overlays/instances) atau pilih jenis overlay dari sidebar untuk membuat instance baru. Setiap instance mendapatkan ID unik seperti gift-8f31a2 dan tautan Browser Source tersendiri.",
          "Jenis overlay yang tersedia meliputi Follow, Comment, Gift, Like, Share, Subscribe, Running Text, dan Vertical Text Carousel.",
        ],
      },
      {
        id: "editing-alerts",
        navTitle: "6. Mengedit Alert",
        heading: "6. Mengedit Teks, Visual, dan Animasi Alert",
        paragraphs: [
          "Pada tiap halaman editor alert, buka panel customizer untuk menyesuaikan template judul, jenis font, ukuran teks, ketebalan, warna, opasitas latar, posisi layar, animasi masuk/keluar, durasi tayang, serta audio chime.",
        ],
        bullets: [
          "Setiap perubahan otomatis dikirim melalui WebSocket ke Browser Source aktif tanpa perlu refresh.",
          "Pada overlay Comment, pilih batas tampilan 5 atau 10 komentar terbaru beserta opsi timestamp.",
          "Pada Running Text dan Vertical Text Carousel, setiap baris teks memiliki ID unik serta pengaturan warna, ukuran font, dan posisi XY masing-masing.",
          "Seluruh perubahan otomatis tersimpan (auto-save) ke direktori data eksternal.",
        ],
      },
      {
        id: "managing-styles",
        navTitle: "7. Mengelola Style",
        heading: "7. Mengelola Tema .omsstyle",
        paragraphs: [
          "Buka menu Styles di dalam OMS untuk memilih preset bawaan, menyimpan konfigurasi alert Anda menjadi file .omsstyle kustom, mengimpor tema kiriman kreator lain, atau mengekspornya ke komputer.",
          "OMS memvalidasi setiap paket .omsstyle saat impor untuk memastikan hanya data visual dan aset gambar/audio aman yang diterima. Paket custom dan imported tersimpan di %APPDATA%\\OhMyStream\\styles\\.",
        ],
      },
      {
        id: "browser-source-setup",
        navTitle: "8. Setup Browser Source",
        heading: "8. Pengaturan Browser Source Transparan",
        paragraphs: [
          "Halaman Browser Source OMS dirancang transparan sepenuhnya dan diam (idle) saat pertama kali dibuka, sehingga tidak menampilkan data palsu ke siaran Anda. Anda dapat menyalin:",
        ],
        bullets: [
          "URL per instance: http://oms.local:3000/overlay/gift/<id>",
          "URL gabungan seluruh overlay: http://oms.local:3000/overlay",
          "URL khusus alert atau chat: http://oms.local:3000/overlay/alert dan http://oms.local:3000/overlay/chat",
        ],
      },
      {
        id: "tiktok-live-studio",
        navTitle: "9. TikTok LIVE Studio",
        heading: "9. Cara Memasang di TikTok LIVE Studio",
        orderedList: [
          "Pastikan npm run setup:host sudah dijalankan sekali sebagai Administrator agar oms.local mengarah ke 127.0.0.1.",
          "Jalankan OMS melalui Start OMS.bat.",
          "Di TikTok LIVE Studio, klik Add Source → Link / Browser Source.",
          "Masukkan URL persis dengan port :3000, misalnya http://oms.local:3000/overlay/comment/b45f874b.",
          "Sesuaikan ukuran kanvas (misalnya 1920 × 1080 untuk layar penuh atau ukuran kotak kustom).",
        ],
      },
      {
        id: "obs-setup",
        navTitle: "10. OBS Studio",
        heading: "10. Cara Memasang di OBS Studio",
        orderedList: [
          "Jalankan OMS melalui Start OMS.bat.",
          "Di OBS Studio, klik ikon + → Browser pada panel Sources.",
          "Tempelkan URL instance overlay OMS seperti http://oms.local:3000/overlay/gift/gift-8f31a2.",
          "Biarkan kolom Custom CSS kosong kecuali Anda menambahkan aturan tambahan; OMS sudah transparan secara bawaan.",
          "Gunakan tombol Test Gift di Dashboard atau halaman Preview untuk memastikan alert tampil dengan benar.",
        ],
      },
      {
        id: "troubleshooting",
        navTitle: "11. Pemecahan Masalah",
        heading: "11. Pemecahan Masalah (Troubleshooting)",
        bullets: [
          "TikTok LIVE Studio menampilkan pesan 'Enter correct URL': Pastikan URL menyertakan port :3000 (contoh http://oms.local:3000/overlay/...) dan pastikan npm run setup:host telah memetakan oms.local.",
          "Server gagal menyala atau port bentrok: Periksa file logs\\oms.log di dalam folder OMS atau ubah port melalui halaman Settings.",
          "Gagal terhubung ke TikTok LIVE: Pastikan akun kreator sedang melakukan siaran langsung secara publik dan koneksi internet stabil. OMS menggunakan konektor publik anonim tanpa memerlukan kata sandi akun TikTok.",
          "Perubahan terpotong saat aplikasi tertutup mendadak: Gunakan banner Pemulihan Draft (Draft Recovery) di bagian atas dashboard atau pulihkan snapshot dari menu Settings → Workspace Storage & Backups.",
        ],
        note: "Panduan troubleshooting lanjutan seperti konfigurasi Windows Firewall dan multi-monitor DPI masih dalam proses perluasan. Silakan laporkan kendala spesifik lewat GitHub Issues.",
      },
      {
        id: "faq",
        navTitle: "12. FAQ Ringkas",
        heading: "12. Pertanyaan Umum (FAQ)",
        paragraphs: [
          "Lihat halaman FAQ lengkap untuk jawaban rinci mengenai akun, penyimpanan eksternal, dan perilaku overlay.",
        ],
        faqLinkText: "Buka Halaman FAQ Lengkap",
      },
    ],
  },
  faq: {
    meta: {
      title: "FAQ — Oh My Stream (OMS)",
      description:
        "Jawaban atas pertanyaan yang sering diajukan tentang Oh My Stream (OMS): instalasi Windows, oms.local, TikTok LIVE Studio, OBS, .omsstyle, dan penyimpanan data lokal.",
      ogTitle: "FAQ — Oh My Stream (OMS)",
      ogDescription:
        "Pertanyaan umum seputar Oh My Stream untuk kreator TikTok LIVE Studio dan OBS Studio.",
    },
    hero: {
      kicker: "Pertanyaan Umum",
      title: "Frequently Asked Questions (FAQ).",
      description:
        "Jawaban singkat dan jujur seputar cara kerja, instalasi, serta penggunaan Oh My Stream di Windows.",
    },
    items: [
      {
        question: "Apakah Oh My Stream membutuhkan akun berbayar atau API key khusus?",
        answer:
          "Tidak. Oh My Stream berjalan penuh di PC Windows Anda dan menggunakan konektor publik anonim tanpa memerlukan login TikTok, session cookie manual, maupun layanan signing berbayar.",
      },
      {
        question: "Mengapa Browser Source terlihat kosong saat pertama kali ditambahkan?",
        answer:
          "Hal itu disengaja. Saat kondisi idle, seluruh overlay OMS tampil transparan tanpa data dummy agar teks uji coba tidak bocor ke siaran langsung Anda. Kirim Test Gift dari dashboard atau hubungkan ke live kreator untuk melihat alert muncul.",
      },
      {
        question: "Mengapa URL overlay harus menggunakan :3000 (http://oms.local:3000/...)?",
        answer:
          "TikTok LIVE Studio menolak alamat virtual host lokal tanpa nomor port eksplisit. Port 3000 telah teruji diterima langsung sebagai Link / Browser Source di TikTok LIVE Studio maupun OBS Studio.",
      },
      {
        question: "Di mana konfigurasi overlay, style kustom, dan teks saya disimpan?",
        answer:
          "Di Windows, seluruh konfigurasi workspace dan paket .omsstyle kustom atau hasil impor disimpan di %APPDATA%\\OhMyStream—terpisah dari folder program OMS—sehingga pembaruan aplikasi tidak menghapus pengaturan Anda.",
      },
      {
        question: "Apakah perubahan di dashboard langsung mengubah tampilan di OBS / TikTok LIVE Studio?",
        answer:
          "Ya. OMS mengirim pembaruan konfigurasi (font, warna, teks, animasi, posisi, dan opasitas) secara real-time melalui jalur WebSocket lokal di ws://oms.local:3000/ws.",
      },
      {
        question: "Apakah tersedia versi macOS atau Linux untuk pengguna akhir?",
        answer:
          "Saat ini paket rilis resmi difokuskan untuk Windows 10 dan Windows 11 (x64) dengan peluncur Start OMS.bat. Dukungan lintas platform tambahan belum dirilis secara resmi.",
      },
    ],
    ctaDocs: "Baca Dokumentasi Lengkap",
  },
  changelog: {
    meta: {
      title: "Changelog — Oh My Stream (OMS)",
      description:
        "Catatan versi dan riwayat pembaruan Oh My Stream (OMS) mencakup fitur baru, peningkatan stabilitas, dan perbaikan bug untuk Windows.",
      ogTitle: "Changelog — Oh My Stream (OMS)",
      ogDescription:
        "Riwayat rilis, fitur baru, serta perbaikan pada Oh My Stream.",
    },
    hero: {
      kicker: "Riwayat Rilis",
      title: "Changelog Oh My Stream.",
      description:
        "Catatan versi terstruktur yang merangkum fitur baru, penyempurnaan sistem, dan perbaikan bug pada setiap rilis OMS.",
    },
    labels: {
      features: "Fitur Baru",
      improvements: "Peningkatan",
      fixes: "Perbaikan Bug",
    },
    entries: [
      {
        version: "v0.2.0",
        date: "2026-12-04",
        title: "Workspace Persisten, Auto-Save & Hidrasi Browser Source",
        summary:
          "Menambahkan penyimpanan disk eksternal otomatis, pemulihan draft crash, backup berotasi, serta pengeditan teks terstruktur per item.",
        features: [
          "Penyimpanan workspace JSON terpisah di luar folder aplikasi (%APPDATA%\\OhMyStream di Windows) berdasarkan domain konfigurasi.",
          "Auto-save dengan debounce di seluruh editor alert, instance overlay, pilihan style, item teks, dan pengaturan dengan indikator status langsung di Topbar.",
          "Banner pemulihan draft (Draft Recovery) serta backup otomatis/manual berotasi lengkap dengan ekspor dan pemulihan JSON di menu Settings.",
          "Elemen teks ber-ID unik pada Running Text dan Vertical Text Carousel lengkap dengan pengaturan font, warna, opacity, dan posisi per item.",
          "Hidrasi konfigurasi langsung melalui HTTP + WebSocket untuk Browser Source OBS dan TikTok LIVE Studio setelah server dinyalakan ulang.",
        ],
        improvements: [
          "Memulihkan instance overlay aktif, tab editor terbuka, status customizer, status play/pause, serta username TikTok terakhir antar sesi.",
          "Memigrasikan paket .omsstyle kustom dan impor ke direktori data pengguna eksternal secara aman.",
        ],
        fixes: [
          "Mencegah penambahan atau pengeditan satu item teks ticker/carousel mengubah konfigurasi item lainnya.",
          "Menambahkan penulisan atomik dengan cadangan .bak otomatis untuk mencegah korupsi file konfigurasi.",
        ],
      },
      {
        version: "v0.1.0",
        date: "2026-11-18",
        title: "Arsitektur Web App Lokal, Konektor TikTok LIVE & Studio .omsstyle",
        summary:
          "Rilis awal aplikasi web lokal Windows untuk integrasi langsung dengan TikTok LIVE Studio dan OBS Studio Browser Source.",
        features: [
          "Peluncur Windows sekali klik (Start OMS.bat) dengan pengecekan kesehatan server, fallback port otomatis, dan pembukaan browser ke http://oms.local:3000/.",
          "Koneksi kreator TikTok LIVE publik anonim melalui tiklive, normalisasi event real-time, serta simulator Test Gift.",
          "URL Browser Source transparan individual untuk Follow, Comment (5–10 pesan terbaru), Gift, Like, Share, Subscribe, Running Text, dan Vertical Text Carousel.",
          "Sinkronisasi konfigurasi WebSocket langsung (/ws) untuk perubahan font, warna, posisi, latar belakang, dan animasi.",
          "Manajer paket .omsstyle lokal lengkap dengan validasi skema, batas ukuran aset media, impor, simpan kustom, dan ekspor.",
        ],
        improvements: [
          "Status awal overlay Browser Source benar-benar transparan tanpa menampilkan data dummy otomatis.",
          "Skrip setup host lokal (npm run setup:host) untuk memetakan oms.local ke 127.0.0.1 demi kompatibilitas TikTok LIVE Studio.",
        ],
        fixes: [
          "Menangani proses bootstrap ttwid dan stabilitas reconnect untuk room publik TikTok LIVE.",
        ],
      },
    ],
  },
  about: {
    meta: {
      title: "Tentang — Oh My Stream (OMS)",
      description:
        "Mengenal visi di balik Oh My Stream (OMS): menghadirkan studio overlay streaming lokal yang memberi kreator kebebasan penuh atas tampilan siaran mereka.",
      ogTitle: "Tentang — Oh My Stream (OMS)",
      ogDescription:
        "Dibangun dengan prinsip sederhana: kontrol penuh atas overlay dan data siaran tetap berada di komputer Anda.",
    },
    hero: {
      kicker: "Visi Proyek",
      title: "Your Stream, Your Style.",
      description:
        "Oh My Stream dibangun untuk memberi streamer, host live, dan kreator konten kendali lokal penuh atas pengalaman visual siaran tanpa ketergantungan layanan cloud.",
    },
    vision: {
      title: "Mengapa Pendekatan Lokal-Pertama Penting Bagi Kreator",
      lead:
        "Banyak perangkat alert mewajibkan pengaturan desain, pemicu event, dan file tema berada di server pihak ketiga. Ketika layanan eksternal lambat atau membatasi fitur, kualitas visual siaran ikut terdampak.",
      body:
        "OMS berjalan langsung di komputer Windows Anda sebagai server web lokal ringan. Anda mendesain alert lewat browser, melihat Browser Source di OBS Studio maupun TikTok LIVE Studio merespons lewat WebSocket lokal, serta menyimpan seluruh tema dan backup JSON langsung di perangkat Anda sendiri.",
    },
    principles: {
      title: "Prinsip Pengembangan",
      items: [
        {
          label: "Kepemilikan Kreator:",
          text: "Konfigurasi workspace, backup, dan paket tema .omsstyle tersimpan sebagai JSON terbuka di komputer Anda.",
        },
        {
          label: "Output Siaran Bersih:",
          text: "Browser Source selalu dalam kondisi transparan dan tenang hingga ada interaksi asli dari penonton.",
        },
        {
          label: "Alur Kerja Praktis:",
          text: "Dirancang khusus mengikuti aturan URL Browser Source pada oms.local:3000 untuk OBS dan TikTok LIVE Studio.",
        },
        {
          label: "Pengembangan Terbuka:",
          text: "Rilis aplikasi, catatan pembaruan, dan pelaporan kendala dikelola secara transparan melalui GitHub.",
        },
      ],
      githubBtn: "Lihat Proyek GitHub",
      supportBtn: "Dukungan & Issues",
    },
  },
  notFound: {
    meta: {
      title: "Halaman Tidak Ditemukan — Oh My Stream (OMS)",
      description:
        "Halaman website Oh My Stream yang Anda cari tidak tersedia. Kembali ke beranda, unduh OMS untuk Windows, atau buka dokumentasi.",
    },
    kicker: "Error 404",
    title: "Rute Halaman Ini Tidak Ditemukan.",
    description:
      "Halaman yang Anda buka tidak tersedia pada website Oh My Stream atau alamatnya telah berpindah. Gunakan tautan di bawah untuk kembali.",
    homeBtn: "Kembali ke Beranda",
    downloadBtn: "Unduh OMS",
    docsBtn: "Buka Dokumentasi",
  },
};
