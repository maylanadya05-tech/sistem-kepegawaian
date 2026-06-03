# Panduan Hosting Gratis — Sistem Kepegawaian HSB

Aplikasi ini terdiri dari **dua bagian** yang harus di-hosting terpisah, keduanya punya paket gratis:

1. **Aplikasi Next.js** → di-hosting di **Vercel** (gratis, pembuat Next.js).
2. **Database MySQL** → di-hosting di **Aiven** atau **TiDB Cloud** (gratis, selamanya).

> Catatan: database MySQL lokal (XAMPP `localhost`) **tidak bisa** diakses dari internet, jadi datanya perlu dipindah ke MySQL cloud gratis.

---

## Bagian 1 — Siapkan Database MySQL Gratis (Aiven)

1. Daftar di https://aiven.io/free-mysql-database (tanpa kartu kredit).
2. Buat service **MySQL** paket **Free**. Tunggu status menjadi *Running*.
3. Buka tab **Overview**, catat kredensial koneksi:
   - Host (mis. `mysql-xxx.aivencloud.com`)
   - Port (mis. `12345`)
   - User (mis. `avnadmin`)
   - Password
   - Database name (mis. `defaultdb`)
4. **Import skema**: buka tab **Query Editor** di Aiven (atau pakai DBeaver / MySQL Workbench),
   lalu jalankan isi file `schema.sql` di proyek ini untuk membuat semua tabel + data awal.

> Aiven mewajibkan **SSL**, makanya di Vercel nanti `DB_SSL=true`.

### Alternatif: TiDB Cloud
https://tidbcloud.com → buat cluster **Serverless** (gratis). Kompatibel MySQL, juga butuh `DB_SSL=true`.

---

## Bagian 2 — Upload Kode ke GitHub

1. Buat repository baru di https://github.com (boleh private).
2. Dari folder proyek, jalankan:
   ```
   git init
   git add .
   git commit -m "Sistem kepegawaian HSB"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
   File `.env.local` otomatis **tidak** ikut ter-upload (sudah diatur di `.gitignore`), jadi password aman.

---

## Bagian 3 — Deploy ke Vercel

1. Daftar/masuk di https://vercel.com pakai akun GitHub.
2. Klik **Add New → Project**, pilih repository tadi, klik **Import**.
3. Vercel otomatis mengenali Next.js. **Jangan klik Deploy dulu** — buka **Environment Variables**
   dan isi nilai berikut (ambil dari kredensial Aiven):

   | Name | Value (contoh) |
   |------|----------------|
   | `DB_HOST` | `mysql-xxx.aivencloud.com` |
   | `DB_PORT` | `12345` |
   | `DB_USER` | `avnadmin` |
   | `DB_PASSWORD` | *(password dari Aiven)* |
   | `DB_NAME` | `defaultdb` |
   | `DB_SSL` | `true` |
   | `DB_CONNECTION_LIMIT` | `5` |
   | `JWT_SECRET` | *(string acak panjang & rahasia)* |

4. Klik **Deploy**. Tunggu beberapa menit.
5. Selesai — aplikasi bisa diakses di alamat `https://nama-proyek.vercel.app`.

---

## Bagian 4 — Akses sebagai Aplikasi Mobile (PWA)

Karena URL Vercel sudah **HTTPS**, fitur PWA langsung aktif:

- **Android (Chrome):** buka URL → muncul kartu "Pasang Aplikasi HSB", atau menu ⋮ → **Install app**.
- **iPhone (Safari):** buka URL → tombol **Share** → **Add to Home Screen**.

Ikon "HSB Pegawai" akan muncul di layar utama dan terbuka layar penuh seperti aplikasi biasa.

---

## Update Aplikasi di Kemudian Hari

Cukup `git push` lagi ke GitHub — Vercel otomatis build & deploy ulang.

```
git add .
git commit -m "perubahan terbaru"
git push
```

---

## Troubleshooting

- **Login gagal / error 500**: cek Environment Variables di Vercel (terutama `DB_SSL=true` untuk Aiven),
  lalu lihat log di Vercel → tab **Logs**.
- **Tabel tidak ditemukan**: pastikan `schema.sql` sudah dijalankan di database cloud.
- **Tombol "Pasang" tidak muncul**: pastikan diakses lewat HTTPS (domain `.vercel.app` sudah HTTPS),
  coba hapus cache atau buka di mode penyamaran.
