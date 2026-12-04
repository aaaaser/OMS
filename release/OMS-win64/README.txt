# Oh My Stream (Windows Local Web App)

## Cara Menjalankan
1. Pastikan Node.js LTS (>= 20) terpasang di Windows, atau letakkan `node.exe` ke folder `runtime\node.exe`.
2. Jalankan `npm install --omit=dev` sekali di folder ini (jika `node_modules` belum disertakan), lalu jalankan `npm run setup:host` sebagai Administrator sekali bila `oms.local` belum dipetakan.
3. Klik dua kali `Start OMS.bat`.
4. Browser default Windows akan terbuka otomatis ke `http://oms.local:3000/`.
5. URL Browser Source TikTok LIVE Studio: `http://oms.local:3000/overlay` atau `http://oms.local:3000/overlay/<type>/<id>`.

## Konfigurasi & Log
- Port & auto-open browser: `config\oms.config.json`
- File log error & aktivitas: `logs\oms.log`
