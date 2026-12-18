# Portfolio Novreza Ridwansyah

Website portfolio tanpa Framer: HTML/CSS/JS murni. Konten diedit lewat **Pages CMS**, disimpan di **GitHub**, dan online di **GitHub Pages**. Semuanya gratis.

```
content/site.json            ← teks Home, link, logo, footer, panel Contact, dll.
content/projects/<slug>.json ← satu file per project (nama file = alamat URL)
assets/img/                  ← semua gambar
assets/css, assets/js        ← tampilan & animasi (tidak perlu disentuh untuk edit konten)
build.py                     ← mengubah konten jadi halaman website (otomatis di GitHub)
.pages.yml                   ← pengaturan form di Pages CMS
.github/workflows/deploy.yml ← build & online-kan otomatis setiap ada perubahan
```

---

## Setup pertama kali (sekali saja)

1. **Buat repository** di GitHub, misalnya `novrezaridwansyah.github.io` (alamat websitenya jadi `https://novrezaridwansyah.github.io`). Nama lain juga bisa, alamatnya jadi `https://novrezaridwansyah.github.io/<nama-repo>/`.
2. **Upload semua file di folder ini** ke repository itu, termasuk folder `.github` dan file `.pages.yml`.
   macOS menyembunyikan file yang diawali titik. Tekan `Cmd + Shift + .` di Finder untuk menampilkannya, atau pakai GitHub Desktop.
3. Di repository, buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Buka tab **Actions**. Workflow **Deploy** akan berjalan sendiri (1–2 menit), dan setelah hijau websitenya online.
   Kalau belum jalan, klik **Deploy → Run workflow**.
5. **Domain sendiri (opsional):** di Settings → Pages isi **Custom domain**, lalu atur DNS di penyedia domainmu sesuai petunjuk GitHub.

## Menyambungkan CMS (sekali saja)

1. Buka **https://app.pagescms.org** dan login dengan akun GitHub.
2. Izinkan akses ke repository portfolio ini, lalu pilih repository-nya.
3. Akan muncul menu **Projects** dan **Home & site settings**.

---

## Mengedit sehari-hari

Semua lewat **app.pagescms.org**. Setiap klik **Save** menyimpan ke GitHub, lalu website otomatis diperbarui dalam ±1–2 menit.

### Menambah project baru
1. **Projects → Add an entry.**
2. Isi **Card title**, **Card subtitle**, dan upload **Card image** (rasio 4:3, misalnya 1600×1200).
3. Isi **Order** (angka kecil tampil lebih dulu). Untuk menaruhnya di posisi pertama, beri angka lebih kecil dari project lain, misalnya `0`.
4. Isi **Page title**, **Client**, **Year**, **Intro**, **Scope of work**, dan **Live site link** kalau ada.
5. Di **Page content**, tambahkan blok sesuai urutan:
   - **Text** → judul (pakai Heading) dan paragraf/list
   - **Image (full width)** → gambar lebar (rasio bebas, 16:9 atau 4:3)
   - **Two images side by side** → dua gambar berdampingan (paling bagus persegi)
6. **Save.**

Nama file (dan alamat URL) project baru dibuat dari Card title. Nama file bisa diganti lewat menu file di Pages CMS.

### Mengedit project lama
Projects → pilih project → ubah → **Save**. Untuk menyembunyikan tanpa menghapus, centang **Hide this project (draft)**.

### Mengganti 4 project di Home
Home & site settings → **Latest Projects** → isi 4 nama file project (misalnya `kalg`, `houp`, `tiptip`, `umma`).

### Teks lain
Hero, logo klien, layanan, design stack, About & riwayat kerja, footer, panel Contact, dan halaman 404 ada di **Home & site settings**.

### Form Contact
Secara default tombol **Send Message** membuka aplikasi email pengunjung. Supaya pesan langsung masuk ke email kamu:
1. Daftar gratis di **formspree.io**, buat form baru, lalu salin ID-nya (bagian akhir URL form, misalnya `xyzabcd`).
2. Tempel di **Home & site settings → Contact panel → Formspree form ID** → Save.

---

## Tips gambar
- Pakai **WebP** atau **JPG** dengan lebar sekitar 2000px supaya tajam di layar retina tapi tetap ringan.
- Thumbnail kartu: **4:3**. Gambar dua kolom: **persegi**. Gambar lebar: **16:9** atau **4:3**.

## Mencoba di komputer sendiri (opsional)
```
python3 build.py
```
Lalu buka `_site/index.html` di browser.

## Yang otomatis
- Pointer kustom, animasi teks, kartu yang "terbang" dari hero ke grid, hover kartu, ticker logo, navbar, pil "Speak to me", dan panel Contact otomatis berlaku untuk konten baru.
- Halaman **Work**, **More Projects** (sebelum/sesudah), dan halaman 404 dibuat ulang otomatis.
- Alamat lama dari Framer (`/projects/glowmify-copy`, dll.) tetap diarahkan ke halaman yang benar.
