# Portfolio Novreza Ridwansyah

Website portfolio tanpa Framer: HTML/CSS/JS murni, online di **GitHub Pages**, dan diedit lewat **Portfolio Studio**, CMS buatan sendiri yang menampilkan preview langsung.

- Website: https://novrezaridwan.github.io/novrezaridwansyah.github.io/
- Studio (CMS): https://novrezaridwan.github.io/novrezaridwansyah.github.io/admin/

```
content/site.json            ← teks Home, link, logo, footer, panel Contact, dll.
content/projects/<slug>.json ← satu file per project (nama file = alamat URL)
assets/img, assets/video     ← gambar & video
assets/css, assets/js        ← tampilan & animasi website
src/render.js                ← "mesin" pembuat halaman (dipakai build & preview Studio)
build.mjs                    ← membangun website ke _site/ (otomatis di GitHub)
admin/                       ← Portfolio Studio
.pages.yml                   ← konfigurasi Pages CMS (alternatif/cadangan)
.github/workflows/deploy.yml ← build & online-kan otomatis setiap ada perubahan
```

---

## Portfolio Studio (cara utama mengedit)

### Login pertama kali (sekali per browser)
1. Buka **/admin/** di website kamu.
2. Klik link **GitHub → New fine-grained token**, lalu isi:
   - **Token name:** `Portfolio Studio`
   - **Expiration:** pilih sesuai kebutuhan (misalnya 1 tahun)
   - **Repository access:** *Only select repositories* → `novrezaridwansyah.github.io`
   - **Permissions → Repository permissions:**
     - **Contents:** *Read and write*
     - **Actions:** *Read-only* (untuk status deploy)
3. Klik **Generate token**, salin, lalu tempel di Studio → **Sign in**.

Token hanya disimpan di browser itu. Kalau token kedaluwarsa, Studio akan meminta token baru. Token juga bisa dicabut kapan saja di GitHub → Settings → Developer settings → Fine-grained tokens.

### Tampilan Studio
- **Kiri:** Home & site, Work page, dan daftar project. **Drag** untuk mengubah urutan, klik ikon **mata** untuk menyembunyikan atau menampilkan project.
- **Tengah:** form edit.
- **Kanan:** preview halaman asli, langsung berubah saat kamu mengetik. Ada mode Desktop, Tablet, dan Mobile. Klik link di preview untuk pindah halaman.
- **Atas:** jumlah perubahan, **Discard**, dan **Publish** (bisa juga dengan `Cmd/Ctrl + S`).

### Menambah project baru
1. **Projects → + New**, isi judul kartu dan alamat halaman.
2. Project baru dimulai dalam keadaan **tersembunyi**. Lengkapi dulu kartu, header, dan isi halamannya.
3. Di **Page content**, klik **Add block**:
   - **Text:** heading, paragraf, list, bold, dan link
   - **Image:** gambar selebar konten
   - **Two images:** dua gambar berdampingan
   - **Video:** upload MP4 (otomatis tanpa suara dan berulang seperti gambar) atau tempel link YouTube/Vimeo/Loom
   Blok bisa di-drag untuk diurutkan, diduplikat, atau dihapus.
4. Klik ikon mata untuk menampilkan project, lalu **Publish**.

### Upload
- **Gambar:** drag-and-drop ke kotak gambar atau klik ikon upload. Gambar otomatis dikecilkan (maksimal lebar 2400px) dan diubah ke WebP. Ikon grid membuka **library** berisi semua gambar yang sudah ada.
- **Video:** MP4 sebaiknya 10–20 detik dan di bawah ±10 MB. Batas maksimal 95 MB. Untuk video panjang, pakai link YouTube/Vimeo.

### Publish
**Publish** menyimpan semua perubahan sebagai satu commit di GitHub, lalu website otomatis diperbarui dalam ±1–2 menit. Status **Deploying… → Live** muncul di bagian atas.

---

## Pages CMS (alternatif)
Konten yang sama juga bisa diedit di **https://app.pagescms.org** (login dengan GitHub, lalu pilih repository ini). Tampilannya berupa form biasa tanpa preview.

## Form Contact
Secara default tombol **Send Message** membuka aplikasi email pengunjung. Supaya pesan langsung masuk ke email kamu, daftar gratis di **formspree.io**, buat form, lalu tempel ID-nya di **Studio → Home & site → Contact panel → Formspree form ID**.

## Mencoba di komputer sendiri (opsional)
```
node build.mjs
npx serve _site
```

## Catatan
- Alamat lama dari Framer (`/projects/glowmify-copy`, dll.) tetap diarahkan ke halaman yang benar.
- Untuk memakai domain sendiri: Settings → Pages → Custom domain.
