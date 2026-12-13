# Song Request System — Oh My Stream (OMS)

Fitur **Song Request** memungkinkan host mengelola playlist lagu pribadi berbasis URL YouTube dan menerima permintaan lagu secara real-time dari komentar penonton TikTok LIVE, lengkap dengan YouTube IFrame Player terintegrasi dan tiga Browser Source overlay transparan untuk TikTok LIVE Studio / OBS.

---

## 1. Alur Penggunaan untuk Host

### A. Mengisi Song Library
1. Buka halaman **Song Request** di dashboard OMS (`/song-request`) lalu pilih tab **Song Library**.
2. Tempel URL YouTube yang valid (`youtube.com/watch?v=...`, `youtu.be/...`, atau `youtube.com/shorts/...`).
3. Klik **Preview** (opsional) atau langsung klik **Tambah ke Library**:
   - Saat online, OMS mengambil judul dan nama channel resmi via YouTube oEmbed.
   - Saat offline atau metadata gagal diambil, Anda tetap dapat mengisi/mengedit judul lagu secara manual sebelum atau sesudah ditambahkan.
4. Anda dapat mengubah urutan lagu, mengedit judul secara inline, mencari lagu, menambahkan lagu manual ke antrean (**+ Antre**), atau menghapus lagu dari library.

### B. Menerima Permintaan Penonton dari TikTok LIVE
1. Hubungkan TikTok LIVE dari Dashboard / Settings OMS.
2. Penonton cukup mengetik komentar sesuai prefix perintah (default: `!sr <judul lagu>`), misalnya:
   - `!sr lofi beats`
   - `!sr https://youtu.be/...` (jika di playlist ada lagu dengan video ID tersebut)
3. Komentar perintah `!sr ...` otomatis dicegat oleh sistem Song Request sehingga **tidak muncul** di overlay Comment Alert.
4. Jika judul cocok dengan lagu di **Song Library**, permintaan masuk ke **Antrean Lagu** (atau menunggu persetujuan host bila mode moderasi aktif).
5. Jika judul tidak ditemukan di library, permintaan tercatat di daftar **Permintaan Tidak Ditemukan** dan **Riwayat Permintaan** agar host dapat memantau atau langsung menambahkannya ke Song Library.

### C. Mengelola Antrean & Persistent Music Player
- Buka tab **Request Queue** untuk melakukan **Putar Berikutnya**, **Setujui**, **Lewati (Skip)**, **Tolak (Reject)**, ubah urutan antrean, atau **Kosongkan Antrean**.
- Pemutar musik menggunakan satu instance **YouTube IFrame Player** global (`MusicPlayerProvider` di root dashboard) sehingga **musik tetap berjalan tanpa terputus** saat Anda berpindah ke Dashboard, Overlays, TikTok Events, Settings, maupun antar-tab di Song Request.
- **Global Mini Player** selalu tersedia di bagian bawah layout dashboard untuk mengontrol Play/Pause, Next, Previous, Seek progress bar, Volume/Mute, **Shuffle**, **Repeat (`Off` / `All` / `One`)**, melihat status jujur (`Playing`, `Paused`, `Memuat...`, `Autoplay Diblokir`, `Playback Bermasalah`), serta tombol cepat **Buka Player** (`/song-request?tab=player`).
- Setelah refresh halaman penuh, lagu aktif, antrean, volume, mute, shuffle, dan repeat dipulihkan dengan status `Paused` siap diputar ulang tanpa mengklaim audio tetap berjalan saat reload.
- Browser Source (`/overlay/...`) terisolasi penuh dan tidak pernah membuat instance pemutar YouTube terpisah.

### D. Browser Source Overlay (OBS / TikTok LIVE Studio)
1. Buka tab **Overlays** atau **Settings** di halaman **Song Request**.
2. Salin tiga URL terpisah sesuai kebutuhan:
   - **Now Playing Overlay**: `http://oms.local:3000/overlay/song-now-playing`
   - **Request Queue Overlay**: `http://oms.local:3000/overlay/song-queue`
   - **Playlist Running Text Overlay**: `http://oms.local:3000/overlay/song-request/playlist/<id>` (daftar vertikal berjalan dari seluruh Song Library)
3. Tambahkan sebagai **Link / Browser Source** di TikTok LIVE Studio atau OBS.
4. Ketiga overlay berlatar transparan secara default, tersinkron real-time melalui WebSocket `/ws` saat playlist/antrean berubah, dan **tidak menampilkan dummy data** saat kosong (kecuali opsi *Tampilkan pesan saat kosong* diaktifkan).

---

## 2. Pengaturan yang Tersedia
- **Aktifkan / Nonaktifkan Song Request (`enabled`)**: Menghentikan sementara penerimaan command `!sr` tanpa menghapus playlist atau antrean.
- **Prefix Perintah Komentar (`prefix`)**: Default `!sr` (dapat diubah misalnya `!request`).
- **Maksimal Lagu di Antrean (`maxQueueSize`)**: Membatasi panjang antrean menunggu (`1–100`).
- **Maksimal Request per Penonton (`maxRequestsPerUser`)**: Membatasi jumlah antrean aktif per username (`1–10`).
- **Cooldown per Penonton (`cooldownSeconds`)**: Jeda minimal dalam detik antar permintaan dari penonton yang sama (`0–3600`).
- **Izinkan Lagu Duplikat di Antrean (`allowDuplicateSongs`)**: Mengizinkan atau menolak lagu yang sama saat sedang diputar atau masih menunggu.
- **Batasi ke Playlist Host (`playlistOnly`)**: Memastikan permintaan penonton harus cocok dengan lagu di Song Library host.
- **Mode Moderasi (`moderationMode`)**: Permintaan baru dari penonton masuk status *Menunggu Persetujuan* (`AwaitingApproval`) sebelum muncul di overlay antrean publik.
- **Kosongkan Antrean Saat Live Berakhir (`clearQueueOnStreamEnd`)**: Membersihkan antrean menunggu ketika status koneksi TikTok kembali `Offline`.
- **Simpan Riwayat Permintaan (`saveHistory`)**: Mencatat lagu selesai, dilewati, atau ditolak ke `history.json`.

---

## 3. Arsitektur & Penyimpanan JSON Lokal

OMS **tidak menggunakan database SQL maupun NoSQL**. Seluruh data Song Request disimpan dalam file JSON terpisah di direktori data pengguna eksternal (aman saat aplikasi ditutup atau diperbarui):

- **Windows**: `%APPDATA%\OhMyStream\data\song-request\`
- **Linux**: `~/.local/share/OhMyStream/data/song-request/`
- **macOS**: `~/Library/Application Support/OhMyStream/data/song-request/`
- *(Dapat di-override via environment variable `OMS_DATA_DIR` untuk pengujian/portabel).*

### File JSON yang Dikelola `OmsSongRequestStore`
1. `playlist.json` — Daftar lagu Song Library host.
2. `queue.json` — Lagu yang sedang aktif (`currentSong`) dan antrean (`items`).
3. `settings.json` — Pengaturan Song Request + konfigurasi visual `nowPlaying`, `queue`, dan `playlist` overlay.
4. `history.json` — Riwayat permintaan lagu (`Completed`, `Skipped`, `Rejected`).
5. `backups/` — Cadangan `.bak` dan karantina file JSON korup (`*.corrupt-<timestamp>.json`) jika file rusak.

Setiap penulisan dilakukan secara **atomik** (`.tmp` → rename) dengan cadangan `.bak` sebelum menimpa file utama.

---

## 4. Ringkasan Endpoint API & WebSocket

- **REST API (`/api/song-request/*`)**:
  - `GET /api/song-request` — Mengambil snapshot state lengkap.
  - `POST /api/song-request/playlist/resolve` & `POST /api/song-request/playlist` — Validasi URL YouTube, fetch oEmbed, dan tambah lagu.
  - `PATCH /api/song-request/playlist/:id`, `DELETE /api/song-request/playlist/:id`, `PUT /api/song-request/playlist/reorder` — Edit, hapus, dan urutkan library.
  - `POST /api/song-request/queue/enqueue`, `POST /api/song-request/queue/next`, `POST /api/song-request/queue/clear`, `PUT /api/song-request/queue/reorder` — Kontrol antrean.
  - `POST /api/song-request/queue/:requestId/{approve,skip,reject}` & `DELETE /api/song-request/queue/:requestId` — Moderasi & kelola item antrean.
  - `DELETE /api/song-request/history` — Bersihkan riwayat.
  - `PUT /api/song-request/settings` & `PUT /api/song-request/overlays` — Simpan pengaturan & tampilan overlay.
  - `POST /api/song-request/player/{state,ended,previous}` — Sinkronisasi status pemutaran & riwayat lagu sebelumnya.
  - `GET /api/song-request/overlay-state` — Snapshot khusus Browser Source overlay.
- **WebSocket (`/ws`)**:
  - Dashboard (`/song-request`) berlangganan `song-request-state`.
  - Overlay (`/overlay/song-now-playing`, `/overlay/song-queue`, dan `/overlay/song-request/playlist/:id`) berlangganan `song-request-overlay-update`.
