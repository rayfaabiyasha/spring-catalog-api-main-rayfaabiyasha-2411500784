# Submission Lab Week 12 — JWT Authentication & Protected API

## 1. Struktur JWT (Header, Payload, Signature)

JSON Web Token (JWT) merupakan standar token yang digunakan untuk mengirimkan informasi secara aman antara client dan server. JWT terdiri dari tiga bagian utama yang dipisahkan oleh tanda titik (`Header.Payload.Signature`).

- **Header:** Berisi informasi mengenai tipe token (`JWT`) dan algoritma kriptografi yang digunakan untuk membuat tanda tangan digital, misalnya `HS256` (HMAC SHA-256).

- **Payload:** Berisi *claims* atau informasi mengenai pengguna serta metadata tambahan. Contohnya adalah `sub` (subject atau username), `iat` (issued at atau waktu token dibuat), dan `exp` (expiration atau waktu kedaluwarsa). Payload hanya di-encode menggunakan Base64Url, bukan dienkripsi. Oleh karena itu, informasi sensitif seperti password tidak boleh disimpan di dalam payload.

- **Signature:** Merupakan tanda tangan digital yang dibuat berdasarkan Header dan Payload menggunakan kunci rahasia server (`JWT_SECRET`). Signature berfungsi untuk memastikan keaslian dan integritas token sehingga perubahan data oleh pihak yang tidak berwenang dapat terdeteksi.

## 2. Perbedaan Session-Based Authentication dan Token-Based (JWT) Authentication

Terdapat dua metode autentikasi yang umum digunakan dalam aplikasi web, yaitu:

### A. Session-Based Authentication (Stateful)

Pada metode ini, server menyimpan informasi sesi pengguna di dalam memori atau database setelah pengguna berhasil login. Server kemudian memberikan `Session ID` kepada browser melalui cookie.

Setiap kali client mengirimkan request, browser akan mengirimkan cookie yang berisi Session ID. Selanjutnya, server mencari dan memvalidasi Session ID tersebut untuk memastikan identitas pengguna.

### B. Token-Based Authentication (JWT) (Stateless)

Pada metode ini, server tidak perlu menyimpan data sesi pengguna. Setelah pengguna berhasil login, server membuat dan memberikan JWT kepada client.

Client menyimpan token, misalnya menggunakan `localStorage`, kemudian mengirimkan token tersebut pada setiap request melalui header:

`Authorization: Bearer <token>`

Server akan memverifikasi tanda tangan digital dan masa berlaku token menggunakan `JWT_SECRET` tanpa perlu mencari data sesi di penyimpanan server.

**Kesimpulan:** Session-Based Authentication bergantung pada penyimpanan sesi di server, sedangkan JWT menggunakan token yang membawa informasi autentikasi sehingga lebih praktis untuk komunikasi antara frontend dan backend melalui API.

## 3. Alur Kerja Filter Keamanan (JwtAuthenticationFilter) pada Spring Security

`JwtAuthenticationFilter` merupakan filter keamanan yang bertugas memeriksa dan memvalidasi JWT pada setiap HTTP request yang membutuhkan autentikasi.

Berikut adalah alur kerjanya:

1. Setiap HTTP request yang masuk akan melewati `JwtAuthenticationFilter` sebelum mencapai Controller.

2. Filter memeriksa header `Authorization` untuk memastikan apakah terdapat token dengan awalan `Bearer `.

3. Jika token ditemukan, filter akan mengambil nilai token dan melakukan validasi menggunakan `JwtUtils`.

4. Proses validasi meliputi pemeriksaan tanda tangan digital (signature) dan masa berlaku token (`exp`).

5. Jika token valid, filter mengambil username dari token, kemudian membuat objek autentikasi `UsernamePasswordAuthenticationToken`.

6. Informasi autentikasi tersebut disimpan ke dalam `SecurityContextHolder` agar Spring Security mengenali bahwa pengguna telah terautentikasi.

7. Jika token tidak tersedia atau tidak valid pada endpoint yang membutuhkan autentikasi, request akan ditolak dengan status HTTP `401 Unauthorized`.

### Mengapa JwtAuthenticationFilter Diletakkan Sebelum UsernamePasswordAuthenticationFilter?

`JwtAuthenticationFilter` ditempatkan sebelum `UsernamePasswordAuthenticationFilter` agar pemeriksaan JWT dilakukan lebih awal dalam rantai filter Spring Security.

Dengan urutan tersebut, jika JWT valid, informasi autentikasi dapat dimasukkan ke dalam `SecurityContextHolder` sebelum proses filter keamanan berikutnya berjalan. Hal ini memungkinkan Spring Security mengenali pengguna yang telah terautentikasi melalui JWT.

### Mengapa Endpoint /api/auth/** Publik dan /api/products/** Dilindungi?

- **`/api/auth/**` (Public):** Endpoint autentikasi dibuat publik menggunakan `permitAll()` agar pengguna dapat melakukan login dan memperoleh JWT tanpa harus memiliki token terlebih dahulu.

- **`/api/products/**` (Protected):** Endpoint produk dilindungi menggunakan aturan `authenticated()` agar hanya pengguna yang telah terautentikasi dengan token JWT valid yang dapat mengakses data produk.

Pemisahan tersebut diperlukan agar proses login dapat dilakukan secara bebas, sementara akses terhadap data produk tetap terlindungi.

## 4. Mengapa JWT_SECRET Tidak Boleh di-Hardcode di dalam Kode Sumber?

`JWT_SECRET` merupakan kunci rahasia yang digunakan untuk membuat dan memvalidasi tanda tangan digital JWT. Kunci ini harus dijaga kerahasiaannya karena pihak yang mengetahui kunci tersebut berpotensi membuat token palsu yang dapat dianggap valid oleh server.

Menyimpan nilai `JWT_SECRET` secara langsung (*hardcode*) di dalam kode Java atau file konfigurasi yang ikut diunggah ke repository publik seperti GitHub sangat berisiko.

Jika kunci rahasia diketahui pihak lain, keamanan autentikasi aplikasi dapat terganggu karena penyerang berpotensi memalsukan token JWT.

Oleh karena itu, nilai rahasia sebaiknya disimpan menggunakan **environment variable**, misalnya:

`JWT_SECRET=your_secret_key`

Kemudian aplikasi dapat mengambil nilainya melalui konfigurasi:

`${JWT_SECRET}`

Dengan cara ini, nilai rahasia dipisahkan dari kode sumber sehingga risiko kebocoran ketika project diunggah ke GitHub dapat dikurangi.

## 5. Cara Frontend (app.js) Mengelola Token dan Menangani Status 401 Unauthorized

Frontend bertugas menyimpan JWT setelah proses login berhasil, mengirimkan token ketika mengakses API, serta menangani kondisi ketika autentikasi gagal.

### A. Penyimpanan Token Setelah Login

Ketika pengguna berhasil melakukan login melalui endpoint `POST /api/auth/login`, backend mengirimkan response yang berisi JWT.

Frontend kemudian menyimpan token tersebut menggunakan:

`localStorage.setItem('jwt_token', data.token)`

Dengan penyimpanan tersebut, token dapat digunakan kembali ketika pengguna membuka halaman katalog produk.

### B. Pengiriman Token ke Backend

Pada halaman katalog produk, file `app.js` mengambil token dari `localStorage` menggunakan:

`localStorage.getItem('jwt_token')`

Token kemudian disertakan pada setiap request API melalui header:

`Authorization: Bearer <token>`

Dengan demikian, backend dapat memvalidasi identitas pengguna sebelum memberikan akses terhadap data produk.

### C. Penanganan Status 401 Unauthorized

Jika token tidak ditemukan, sudah kedaluwarsa, atau tidak valid, backend dapat mengembalikan status HTTP `401 Unauthorized`.

Frontend kemudian menangani kondisi tersebut dengan menghapus token dari `localStorage` dan mengarahkan pengguna kembali ke halaman login.

Contoh penghapusan token:

`localStorage.removeItem('jwt_token')`

### D. Mengapa Token Masih Valid Setelah Frontend Logout?

Ketika pengguna menekan tombol Logout, frontend hanya menghapus token yang tersimpan di browser menggunakan `localStorage.removeItem('jwt_token')`.

Tindakan tersebut tidak secara otomatis membatalkan token pada server karena JWT menggunakan mekanisme stateless. Server tidak menyimpan daftar sesi aktif yang dapat langsung dihapus ketika pengguna logout.

Oleh karena itu, jika token sebelumnya telah disalin oleh pihak lain, token tersebut masih dapat digunakan sampai masa berlakunya (`exp`) habis, selama signature-nya masih valid dan tidak ada mekanisme pencabutan token (*token revocation*).

**Kesimpulan:** Logout pada frontend hanya menghapus token dari penyimpanan browser, bukan otomatis membatalkan token yang sudah diterbitkan oleh server.