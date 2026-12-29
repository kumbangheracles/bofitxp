# PROGRESS.md

Status terakhir dicatat berdasarkan audit source code dan verifikasi terfokus pada 2026-10-20.

## Fitur yang sudah ada dan terverifikasi dari source code

### 1. Basic auth & user flow

- registrasi akun
- login dengan validasi password dan token JWT
- verifikasi akun via activation code
- pengiriman ulang activation code
- logout flow di frontend via AuthContext
- update profil / BMI melalui user update flow
- middleware autentikasi untuk protected route

Bukti utama:

- `bofitxp-be/src/services/auth.service.ts`
- `bofitxp-be/src/controllers/auth.controller.ts`
- `bofitxp-be/src/routes/api.ts`
- `bofitxp-be/src/middlewares/auth.middleware.ts`
- `bofitxp-fe/src/context/AuthContext.tsx`
- `bofitxp-fe/src/app/public/register.tsx`
- `bofitxp-fe/src/app/public/login.tsx`
- `bofitxp-fe/src/app/private/(tabs)/account.tsx`

### 2. Core quest system

- generate quest AI berdasarkan kategori `daily`, `weekly`, dan `special`
- quest dibuat dengan model `Quests` dan relasi `UserQuest`
- quest dapat ditandai selesai / checked quest
- reward XP berdasarkan difficulty quest
- level naik dihitung dari total XP user
- quest completion menyimpan `finishedAt` dan menilai event quest

Bukti utama:

- `bofitxp-be/src/services/userQuest.service.ts`
- `bofitxp-be/prisma/schema.prisma`
- `bofitxp-fe/src/services/userQuests.service.ts`
- `bofitxp-fe/src/hooks/use-user-quests.ts`
- `bofitxp-fe/src/hooks/use-finished-quest.ts`
- `bofitxp-fe/src/components/Home/ListTodayQuests.tsx`
- `bofitxp-fe/src/components/QuestCard.tsx`

### 3. Streak & challenge logic

Komponen ini sudah terimplementasi di backend dan dihubungkan ke frontend:

- combo streak x2 setelah 3 quest daily berturut-turut dalam 24 jam
- challenge boost x3 saat quest lebih sulit dari kemampuan user
- event reward dikembalikan dalam payload `event` lalu dipakai untuk toast
- `finishedQuest()` menambah XP dan menyesuaikan `streak` user

Bukti utama:

- `bofitxp-be/src/services/userQuest.service.ts`
- `bofitxp-be/src/tests/quest.test.ts`
- `bofitxp-fe/src/hooks/use-finished-quest.ts`
- `bofitxp-fe/src/components/CustomToastManager.tsx`

### 4. Frontend toast infrastructure

- `CustomToastProvider` sudah dipakai untuk toast global
- `custom-animated-toast.tsx` sudah ada untuk visual toast animasi
- manager global sudah terpasang di root layout
- toast sekarang dipakai untuk event streak/challenge completion

Bukti utama:

- `bofitxp-fe/src/context/CostumToastProvider.tsx`
- `bofitxp-fe/src/components/custom-animated-toast.tsx`
- `bofitxp-fe/src/components/CustomToastManager.tsx`
- `bofitxp-fe/src/app/_layout.tsx`

## Fitur yang sudah selesai dan terverifikasi (source + test terfokus)

- basic auth: implemented
- logout: implemented in frontend flow
- logout on expired JWT: fixed and verified in frontend session logic
- register + verification email: implemented
- BMI edit: implemented
- profile edit flow for user fields including gender/age/target final: implemented in FE and wired to backend update-user API
- daily/weekly/special quest generation: implemented
- checked quest completion: implemented
- XP/level progression: implemented
- custom toast infrastructure: implemented
- streak business logic: implemented
- challenge event logic: implemented
- dark/light mode toggle via home header and account menu: implemented

## Perkembangan terbaru: theme system + home control

Tanggal: 2026-10-21

### Update UI yang sudah diverifikasi

- tema app sudah konsisten menggunakan token `darkTheme` / `lightTheme` di `bofitxp-fe/src/constants/theme.ts`
- pengaturan mode sekarang bisa di-trigger dari screen account dan dari home header agar user tidak perlu masuk ke settings
- tombol mode di header home ditempatkan di sisi kiri ikon bell dan menggunakan ikon `weather-sunny`/`weather-night` sesuai mode aktif
- `Appearance.setColorScheme(...)` dipakai untuk memicu perubahan tema global realtime

### Bukti utama

- `bofitxp-fe/src/constants/theme.ts`
- `bofitxp-fe/src/components/Account/index.tsx`
- `bofitxp-fe/src/app/private/(tabs)/home.tsx`

Status:

- theme toggle functional pada aplikasi frontend sudah terintegrasi
- validasi TypeScript akhir pada frontend juga telah berjalan tanpa error

## Perubahan terbaru yang sudah diverifikasi

### Core issue: null-safe API response + async mutation guard di AI Coach

Tanggal: 2026-11-09

Masalah yang ditemukan:

- frontend AI Coach menganggap `sessions` dan `messages` selalu ada dan non-null
- beberapa response API bisa mengembalikan `data: null` saat session tidak valid atau token expired
- async mutation `sendCoachMessage` dipanggil tanpa `try/catch`, sehingga rejection bisa men-trigger crash runtime atau unhandled promise
- beberapa `useQuery` di hook AI Coach tidak menormalisasi array, sehingga UI bisa crash saat backend mengirim data kosong atau error struktur

Perbaikan yang sudah dibuat:

- `bofitxp-fe/src/services/aiCoach.service.ts` normalizes semua response API ke `[]` saat `data` tidak valid
- `bofitxp-fe/src/hooks/use-ai-coach.ts` menambahkan guard untuk query session/messages agar tetap aman saat `null` atau `undefined`
- `bofitxp-fe/src/app/private/ai-coach.tsx` menangkap error saat mengirim pesan dan tidak membiarkan async rejection tidak tertangani
- validasi TypeScript dijalankan untuk memastikan patch tidak menambah error kompilasi baru

Status:

- bug ini sudah ditangani di runtime UI AI Coach
- issue ini harus diperlakukan sebagai core issue dan dihindari pada feature lain: semua API response harus dianggap bisa null/empty, dan semua async flow harus punya error boundary yang jelas

### AI Coach input layout + markdown rendering polish

Tanggal: 2026-11-09

Masalah yang ditemukan:

- keyboard terbuka menutupi input pada screen AI Coach dan membuat pengalaman chat terasa tidak stabil
- format pesan AI yang muncul sering mengandung noise markdown seperti `*`, `_`, `|`, dan list marker yang tidak dibaca sebagai format
- paragraf dari output AI kadang terlihat acak karena data dibersihkan secara parsial namun belum dirender sebagai markup visual

Perbaikan yang sudah dibuat:

- `bofitxp-fe/src/app/private/ai-coach.tsx` memakai `KeyboardAvoidingView` dengan konfigurasi platform-aware sehingga input tetap terlihat saat keyboard aktif
- fungsi `sanitizeAiMessageText()` memfilter noise markdown dan spasi berlebih agar output AI lebih rapi sebelum masuk ke renderer
- renderer markdown lokal di komponen sekarang menangani bold, italic, inline code, list, dan pemisahan paragraf supaya pesan AI tampil seperti teks terstruktur, bukan raw string literal
- patch ini tetap menjaga guard null-safe dan `try/catch` pada async send flow agar tidak memicu force-close maupun unhandled promise

Status:

- layout keyboard dan render AI Coach sudah diperbaiki pada codebase frontend
- validasi TypeScript terakhir pada frontend berjalan tanpa error (`npx tsc --noEmit --pretty false` exit 0)
- hasil UI perlu divalidasi manual di simulator/device untuk memastikan keindahan paragraph dan markdown final sesuai ekspektasi human

### Exercise tab: catalog exercise + AI reward + custom routine

Tanggal: 2026-11-09

Masalah yang ditemukan:

- tab `Exercise` sudah ada di navigasi, tetapi screen-nya belum dibuat di frontend
- user perlu melihat daftar latihan yang terorganisir berdasarkan kategori alat/non-alat dan target otot
- reward XP harus dihitung otomatis dengan logika AI-like sederhana untuk tiap exercise
- user juga perlu membuat custom routine pribadi tanpa harus menunggu backend CRUD

Perbaikan yang sudah dibuat:

- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx` dibuat dan dipasang sebagai screen aktif tab Exercise
- daftar exercise dibagi berdasarkan kategori `Dengan alat` dan `Tanpa alat`
- sub-kategori target otot mencakup otot kaki, punggung, dada, perut, tangan, bahu, glutes, core, dan lainnya
- logika `getAiReward()` menghitung reward otomatis berdasarkan kategori, target otot, dan tingkat kesulitan latihan
- user dapat menambah exercise ke custom routine dan menyimpan routine lokal di state screen

Status:

- screen Exercise sekarang tersedia dan sudah terintegrasi ke tab bar aplikasi
- validasi TypeScript frontend selesai tanpa error (`npx tsc --noEmit --pretty false` exit 0)
- pengujian UI manual di device/simulator masih disarankan untuk melihat flow final di layar riil
- custom routine saat ini masih bersifat lokal di UI dan belum tersimpan ke backend/database

### Custom routine: fix tombol selesai, sinkronisasi XP ke backend, hapus routine, dan toggle daily quest

Tanggal: 2026-11-25

Masalah yang ditemukan:
- Tombol "Selesaikan custom routine" di halaman Home tidak muncul / tidak bekerja karena kondisi `pathname.match("home")` di `ListTodayQuests.tsx` menghasilkan `null` saat pathname home tidak mengandung string "home", sehingga seluruh kartu + tombol tidak dirender.
- XP yang ditambahkan saat menyelesaikan custom routine hanya disimpan di memori (`setAuthUser`) dan hilang setelah aplikasi di-reload; tidak tersinkronkan ke backend/database.
- Tidak ada validasi apakah semua latihan dalam routine sudah dicentang sebelum tombol selesai diklik.
- State `routineExerciseChecks` tidak direset sepenuhnya saat ganti routine aktif, sehingga `allExercisesChecked` bisa tidak akurat.
- Tidak ada fitur untuk menghapus custom routine yang sudah dibuat di layar Exercise.
- Routine yang sudah selesai masih bisa di-toggle sebagai daily quest di layar Exercise.

Perbaikan yang sudah dibuat:
- `bofitxp-fe/src/components/Home/ListTodayQuests.tsx`:
  - Menghapus `usePathname` dan kondisi `pathname.match("home")` agar kartu custom routine dan tombol selesai selalu dirender ketika ada `activeRoutine`.
  - Menambahkan `UserService` + `login` untuk sinkronisasi XP ke backend via `PATCH /user-update` saat `handleCompleteCustomRoutine` dipanggil. Response `updatedUser` digunakan untuk memperbarui `authUser` (xp dan level), dan token baru (jika ada) disimpan via `login(nextToken)`.
  - Menambahkan guard `allExercisesChecked`: tombol selesai disabled dan menampilkan toast error `"Semua latihan harus dicentang sebelum menyelesaikan routine."` jika belum semua latihan dicentang.
  - Menambahkan state `isCompleting` agar tombol menampilkan "Memproses..." dan disabled selama request berjalan (mencegah double-tap).
  - Memperbaiki efek inisialisasi `routineExerciseChecks` agar secara penuh mereset semua exercise ke `false` setiap kali `activeRoutine` berubah (tidak hanya menambah yang belum ada).
  - Tombol selesai disabled jika routine sudah `completedAt`, masih berisi proses, atau belum semua latihan dicentang.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`:
  - Menambahkan import `Alert` dari `react-native` dan `showError` dari `@/utils/toast`.
  - `handleToggleDailyRoutine` sekarang mengecek `routine?.completedAt`; jika routine sudah selesai, muncul toast error `"Custom routine sudah selesai"` dan routine tidak dapat di-toggle.
  - Tombol toggle di routine card sekarang `disabled` saat `routine.completedAt`, menampilkan teks `"Custom routine sudah selesai"`, dan menggunakan style `secondaryButtonDisabled` (opacity 0.5).
  - Klik routine yang sudah aktif sebagai daily quest sekarang akan menonaktifkannya (`setActiveRoutineId(null)`) bukan tetap aktif.
  - Fitur baru `handleDeleteCustomRoutine(routineId)` dengan dialog konfirmasi `Alert.alert`. Routine difilter dari state (otomatis tersimpan ke SecureStore). Jika routine yang dihapus sedang aktif, `activeRoutineId` di-reset ke `null`.
  - Ikon trash (`MaterialCommunityIcons name="delete"`) ditambahkan di header setiap kartu routine di section "Routine tersimpan", dengan `e.stopPropagation()` agar tidak memicu tombol toggle di bawahnya.
  - Style baru `secondaryButtonDisabled` ditambahkan ke `createStyles`.
- `bofitxp-fe/src/utils/validation/user.validation.ts`:
  - Menambahkan field `xp` (number, integer, min 0, optional) ke `updateUserSchema` agar type `TUpdateUser` mengakui pengiriman XP ke backend.
- `bofitxp-fe/src/locales/id/index.ts` dan `bofitxp-fe/src/locales/en/index.ts`:
  - Section `quests`: menambahkan `customNotAllExercises` dan `customSyncError`.
  - Section `exercise`: menambahkan `delete`, `deleteConfirm`, dan `deleteConfirmMessage`.

Bukti utama:
- `bofitxp-fe/src/components/Home/ListTodayQuests.tsx`
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`
- `bofitxp-fe/src/utils/validation/user.validation.ts`
- `bofitxp-fe/src/locales/id/index.ts`
- `bofitxp-fe/src/locales/en/index.ts`
- `bofitxp-fe/src/utils/custom-routine.ts` (tidak diubah, tetap menyimpan routine secara lokal via SecureStore)

Status:
- `npx tsc --noEmit` exit code 0, tidak ada error TypeScript.
- Fitur custom routine sekarang: tampil tombol selesai, validasi semua latihan dicentang, sinkronisasi XP ke backend, tombol loading saat proses, tidak bisa toggle routine yang sudah selesai, dan fitur hapus routine dengan konfirmasi.
- Verifikasi runtime pada device/simulator masih perlu dilakukan.

### Rate limit generate quest AI untuk role MEMBER (5x per hari)

Tanggal: 2026-11-25

Masalah yang ditemukan:
- User dengan role MEMBER dapat generate quest AI tanpa batas, sehingga bisa menyalahgunakan fitur AI quest generation.

Perbaikan yang sudah dibuat:
- `bofitxp-be/prisma/schema.prisma`:
  - Menambahkan field `aiQuestGenerateCount` (Int, default 0) dan `aiQuestGenerateLastDate` (DateTime?) di model `Users` untuk tracking jumlah generate quest per hari.
- `bofitxp-be/src/controllers/userQuest.controller.ts`:
  - Menambahkan import `prisma` dari `../utils/prisma`.
  - Di `generateQuests`, sebelum generate quest, cek role user dari JWT (`req.user?.role`).
  - Jika role === "MEMBER": hitung generate count hari ini berdasarkan `aiQuestGenerateCount` dan `aiQuestGenerateLastDate`. Jika hari baru, reset count ke 0. Jika count >= 5, return HTTP 429 dengan message limit tercapai.
  - Setelah generate berhasil, increment `aiQuestGenerateCount` dan update `aiQuestGenerateLastDate` ke hari ini.
- `bofitxp-fe/src/hooks/use-generate-user-quests.ts`:
  - Menangani error HTTP 429 dengan toast message spesifik `"Batas generate quest tercapai"` + hint `"Anda sudah generate quest AI sebanyak 5x hari ini. Coba lagi besok."`
  - Error lain tetap menampilkan toast `generateError` generic.
- `bofitxp-fe/src/locales/id/index.ts` dan `bofitxp-fe/src/locales/en/index.ts`:
  - Section `quests`: menambahkan `generateLimitExceeded` dan `generateLimitExceededHint`.

Bukti utama:
- `bofitxp-be/prisma/schema.prisma`
- `bofitxp-be/src/controllers/userQuest.controller.ts`
- `bofitxp-fe/src/hooks/use-generate-user-quests.ts`
- `bofitxp-fe/src/locales/id/index.ts`
- `bofitxp-fe/src/locales/en/index.ts`

Status:
- `npx tsc --noEmit` exit code 0 (frontend dan backend), tidak ada error TypeScript.
- `prisma generate` berhasil dijalankan untuk backend.
- Role ADMIN tidak dibatasi (bisa generate tanpa limit).
- Rate limit hanya berlaku untuk role MEMBER, maksimal 5x generate quest per hari.
- Counter reset otomatis setiap hari baru.
- Verifikasi runtime pada device/simulator masih perlu dilakukan.

### OTP abuse guard with Redis and fail-closed semantics

Masalah yang ditemukan:

- endpoint pengiriman kode OTP belum memiliki pembatasan rate limit yang konsisten di level IP dan email
- tidak ada mekanisme fail-closed saat Redis tidak tersedia
- request email publik bisa menembus spam/perulangan tanpa pembatasan distribusi serverless

Perbaikan yang sudah dibuat:

- dibuat utilitas pusat `otpGuard.ts` untuk normalisasi email, hashing email dengan HMAC-SHA256, IP extraction aman, dan konfigurasi limit OTP
- dibuat middleware `otpRateLimit.middleware.ts` untuk membatasi IP pada `5 request / 15 menit` dan mengembalikan `429` serta `Retry-After`
- dibuat reservation email dengan cooldown 60 detik dan quota rolling 24 jam sebanyak 10 request per email, menggunakan script Redis atomik
- service `UserService.sendOtpConfirmationCode()` memanggil reservation email sebelum mencari user dan sebelum mengirim email
- error `AppRateLimitError` dan `AppDependencyError` diarahkan ke response HTTP `429` dan `503` sesuai pola fail-closed
- semua secret dan OTP tidak di-log; key Redis hanya memakai hash email + namespace

Bukti utama:

- `bofitxp-be/src/utils/otpGuard.ts`
- `bofitxp-be/src/middlewares/otpRateLimit.middleware.ts`
- `bofitxp-be/src/services/user.service.ts`
- `bofitxp-be/src/routes/api.ts`
- `bofitxp-be/src/tests/otp-guard.test.ts`

Status:

- guard OTP dasar sudah masuk ke codebase dan sesuai with project requirement
- verifikasi automated testing fokus : utilitas guard OTP lulus
- build normal repo masih memunculkan issue lingkungan/Prisma (izin rename generated file) dan bukan sekadar bug patch OTP

### User profile edit integration via modal row action

Masalah yang ditemukan:

- screen edit informasi masih placeholder static
- field profil seperti gender, age, target final belum masuk ke flow update user
- backend update endpoint sudah ada, tetapi FE belum terhubung ke field dinamis per-row

Perbaikan yang sudah dibuat:

- list informasi pada screen edit dibuat dengan card style yang konsisten dengan menu akun
- tiap row bisa dibuka ke modal `AppModal`
- modal menampilkan form yang disesuaikan berdasarkan field yang dipilih
- field `gender`, `age`, `target_final` ditambahkan ke validasi dan tipe frontend
- hasil update disimpan ke `authUser` dan dikirim ke API `PATCH /user-update`

Bukti utama:

- `bofitxp-fe/src/components/Account/EditInformations/index.tsx`
- `bofitxp-fe/src/hooks/use-update-user.ts`
- `bofitxp-fe/src/utils/validation/user.validation.ts`
- `bofitxp-be/src/routes/api.ts`

Status:

- profile edit modal flow untuk row data user sudah masuk ke source code
- verifikasi runtime real-device manual masih belum dilakukan

### Expired JWT / automatic logout fix

Masalah yang ditemukan:

- frontend mengecek `expiresIn` padahal JWT standard punya `exp`
- storage cleanup memakai `localStorage` padahal project memakai `expo-secure-store`
- auth state tidak dibersihkan sepenuhnya saat token invalid/expired

Perbaikan yang sudah dibuat:

- validasi expiry memakai klaim JWT yang benar di `jwtDecode<JWTDecode>(token).exp`
- expired token diproses sebagai sesi tidak valid dan otomatis logout
- `SecureStore.deleteItemAsync("user_token")` dipakai untuk membersihkan session
- `authUser` di-reset ke `null` saat token expired atau tidak valid

Bukti utama:

- `bofitxp-fe/src/context/AuthContext.tsx`

Status:

- masalah login/expired-token yang teridentifikasi sudah diperbaiki
- file auth context tidak menunjukkan error pada pemeriksaan file yang relevan

## Perubahan terbaru yang sudah diverifikasi (2026-11-04): CI/CD workflow cleanup dan root cause runtime Vercel

Masalah yang ditemukan:

- workflow GitHub Actions dibuat duplikat di subfolder backend dan di root repository, sehingga struktur repo menjadi membingungkan
- GitHub hanya akan membaca workflow yang ada di root `.github/workflows`, bukan di folder aplikasi
- project backend dan frontend dipisah secara deployment, tetapi repository masih tetap satu source of truth untuk development dan CI/CD
- log runtime Vercel menunjukkan crash pada module Groq karena `GROQ_API_KEY` tidak tersedia di environment produksi

Perbaikan yang sudah dibuat:

- workflow aktif dipastikan berada di root repo: `.github/workflows/backend-ci-cd.yml`
- file workflow duplikat di `bofitxp-be/.github/workflow/` dibersihkan agar tidak ada konflik konfigurasi
- konfigurasi Jest dibuat eksplisit agar tidak memuat konfigurasi ganda serial `.js` dan `.ts`
- dokumentasi CI/CD dibuat di `docs/ai-context/CI-CD.md` agar alur test dan deploy dijelaskan secara eksplisit untuk sesi berikutnya
- inisialisasi Groq dibuat lazy agar server tidak crash saat key belum ada; error sekarang muncul hanya saat AI quest generation dipanggil dan key belum dikonfigurasi

Status:

- struktur workflow sudah konsisten dan hanya tersisa satu workflow utama yang valid
- validasi backend terhadap test suite dan build masih perlu dibedakan antara environment lokal Windows dan runner Ubuntu GitHub Actions

## Perubahan terbaru yang sudah diverifikasi (2026-11-07): AI Coach UI + routing + persistence flow

Fitur yang sudah ditambahkan dan diverifikasi dari source code:

- backend AI Coach sudah memiliki model `AiCoachSession`, `AiCoachMessage`, dan `AiCoachReminder` di `bofitxp-be/prisma/schema.prisma`
- flow chat dan reminder sudah dipisahkan dari business logic quest, dengan service layer yang fokus pada AI coaching dan reminder deduplication
- endpoint backend untuk session, message, dan reminder proses sudah terdaftar di `bofitxp-be/src/routes/api.ts`
- frontend memiliki hook `use-ai-coach.ts` dan service `aiCoach.service.ts` untuk mengakses session dan message dari API
- home screen menambahkan tombol `Open AI Coach` yang mengarah ke route `/private/ai-coach`
- screen chat AI Coach sudah dibuat dengan premium styling: gradient hero, avatar AI, tab sesi, bubble chat, input composer, dan indikator typing

Bukti utama:

- `bofitxp-be/src/services/aiCoach.service.ts`
- `bofitxp-be/src/controllers/aiCoach.controller.ts`
- `bofitxp-be/src/jobs/aiCoachReminder.job.ts`
- `bofitxp-fe/src/hooks/use-ai-coach.ts`
- `bofitxp-fe/src/services/aiCoach.service.ts`
- `bofitxp-fe/src/app/private/ai-coach.tsx`
- `bofitxp-fe/src/app/private/(tabs)/home.tsx`

Status:

- AI coach flow dari backend sampai frontend sudah masuk ke codebase dan terhubung
- validasi TypeScript frontend terbaru berhasil dijalankan tanpa error
- uji runtime actual di device/simulator masih perlu dilakukan untuk memastikan session creation, message send, dan reminder delivery berjalan di kondisi nyata
- pengiriman reminder push/notification production masih belum menjadi bagian dari scope saat ini dan perlu dipertimbangkan pada fase selanjutnya
- masalah aktif di Vercel adalah konfigurasi environment produksi, bukan pipeline CI/CD itu sendiri

## Perubahan terbaru yang sudah diverifikasi (2026-10-28): Swagger docs sectioning per domain

Masalah yang ditemukan:

- dokumentasi Swagger masih tersebar tanpa pemisahan domain yang jelas
- endpoint auth, user, dan user quests belum konsisten dalam label section di UI Swagger
- perubahan endpoint baru berisiko tidak tercatat saat pengembangan lanjutan

Perbaikan yang sudah dibuat:

- label Swagger dibagi per section: `Auth`, `User`, dan `User Quests`
- route yang relevan ditandai dengan `#swagger.tags` agar tampil sebagai kelompok terpisah di Swagger UI
- dokumentasi endpoint diperbarui dan di-generate ulang ke `bofitxp-be/src/docs/swagger_output.json`
- test coverage tambahan dibuat agar semua endpoint wajib ada di docs agar tidak regress ke belakang

Bukti utama:

- `bofitxp-be/src/routes/api.ts`
- `bofitxp-be/src/docs/swagger.ts`
- `bofitxp-be/src/docs/swagger_output.json`
- `bofitxp-be/src/tests/swagger-docs.test.ts`

Status:

- pola dokumentasi per domain sekarang sudah konsisten untuk auth, user, dan user quests
- langkah berikutnya adalah menjaga pola yang sama untuk endpoint baru agar dokumentasi tetap sinkron dengan source code

## Perubahan terbaru yang sudah diverifikasi (2026-10-28): Swagger grouping fix verified on localhost

Masalah yang ditemukan:

- hasil generate Swagger sebelumnya masih menempatkan semua endpoint ke section `default` karena tag tidak diterapkan secara konsisten pada output JSON
- endpoint yang memiliki prefix `/auth`, `/user`, dan `/user-quests` belum dibagi ke section yang benar di UI Swagger

Perbaikan yang sudah dibuat:

- generator Swagger di `bofitxp-be/src/docs/swagger.ts` diperbarui dengan `tags` global dan override `operation.tags` per route berdasarkan prefix endpoint
- output JSON dire-generate ke `bofitxp-be/src/docs/swagger_output.json` agar UI menampilkan section terpisah: Auth, User, dan User Quests
- dilakukan validasi langsung terhadap file JSON untuk memastikan route `/auth/register`, `/user/send-otp-confirmation-code`, dan `/user-quests` masuk ke tag yang sesuai
- test coverage endpoint Swagger dijalankan dan lulus untuk memastikan dokumentasi tetap memuat semua path yang ada

Bukti utama:

- `bofitxp-be/src/docs/swagger.ts`
- `bofitxp-be/src/docs/swagger_output.json`
- `bofitxp-be/src/tests/swagger-docs.test.ts`

Status:

- grouping section Swagger di localhost berhasil diperbaiki dan sudah diverifikasi
- dokumentasi backend sekarang konsisten untuk pembagian domain Auth, User, dan User Quests

## Perubahan terbaru yang sudah diverifikasi (2026-10-27): secure account update via OTP

Masalah yang ditemukan:

- alur edit email/password masih memakai pattern generic profile update, padahal kebutuhan bisnis menuntut validasi keamanan dan OTP khusus
- form edit email masih bisa lolos input tidak valid
- OTP untuk email baru tidak benar-benar dikirim karena flow hanya menyimpan kode di DB tanpa trigger email
- setelah konfirmasi email berhasil, UI masih menampilkan email lama karena auth state belum di-refresh

Perbaikan yang sudah dibuat:

- dibuat route dan controller terpisah untuk `requestEmailChange`, `confirmEmailChange`, dan `changePassword` di backend
- validasi email dilakukan di frontend sebelum masuk ke OTP: format email, cek apakah email kosong, cek duplikasi, cek apakah email sama dengan current email
- validasi password ditambahkan di modal: current password wajib, password minimal 8 karakter, confirm password wajib dan harus cocok
- OTP verify email memakai UX mirip activation screen dengan pola input 6 digit dan tombol resend
- backend `requestEmailChange()` sekarang memanggil `renderMailHtml` dan `sendMail` untuk mengirim OTP ke email baru
- backend `confirmEmailChange()` menghasilkan token baru dan mengembalikan payload user terbaru agar frontend langsung update `authUser`
- frontend `SendOtpIndex` memanggil `login(nextToken)` dan `setAuthUser(...)` setelah konfirmasi berhasil, sehingga screen edit informasi langsung menampilkan email baru
- back button pada OTP screen sekarang membersihkan state pending dan kembali ke layar sebelumnya

Bukti utama:

- `bofitxp-be/src/controllers/user.controller.ts`
- `bofitxp-be/src/services/user.service.ts`
- `bofitxp-be/src/routes/api.ts`
- `bofitxp-fe/src/components/Account/EditInformations/index.tsx`
- `bofitxp-fe/src/components/Account/SendOtp/index.tsx`
- `bofitxp-fe/src/context/GlobalStateContext.tsx`
- `bofitxp-fe/src/components/app-input.tsx`

Status:

- alur update email dan password dengan OTP telah berjalan sesuai kebutuhan bisnis dan telah diverifikasi melalui regression di backend
- validasi front-end dan back-end untuk email/password sudah masuk ke source code
- smoke test UI real device masih direkomendasikan untuk pengecekan visual akhir dan pengalaman pengguna di perangkat mobile

Bukti testing yang ada:

- `npm test -- --runInBand src/tests/user.test.ts`
- hasil: `Test Suites: 1 passed, 1 total` dan `Tests: 5 passed, 5 total`

## Fitur yang masih perlu diverifikasi manual / black-box

- runtime UI tiap screen di mobile app
- flow end-to-end antar layar dan API real
- edge-case produk seperti streak reset, repeated completion, quest duplication, threshold challenge yang dirasa terlalu agresif/terlalu longgar
- cover fitur tunggal per domain pada device nyata

## Bukti testing yang ada

File test yang diketahui:

- `bofitxp-be/src/tests/auth.test.ts`
- `bofitxp-be/src/tests/quest.test.ts`

Test yang sudah dibuktikan via `npm test -- --runInBand src/tests/quest.test.ts`:

- combo streak x2 aktif setelah 3 daily quest berturut-turut
- challenge boost x3 aktif untuk quest yang melebihi kemampuan user

Catatan:

- test auth dan test quest dipisah per domain fitur agar coverage lebih jelas
- runtime manual FE / device testing masih menjadi tugas black-box pengguna

## Status umum

Status paling akurat saat ini:

- basic auth: implemented
- logout: implemented
- register + verification: implemented
- user profile/BMI: implemented
- daily/weekly/special quest generation: implemented
- checked quest completion: implemented
- XP/level progression: implemented
- toast infrastructure: implemented
- streak/challenge logic: implemented
- full product verification on device: belum selesai, ditugaskan ke testing manual user

## Perubahan terbaru yang sudah diverifikasi (2026-11-11): Refactor AI Coach Screen

### Masalah yang ditemukan

- Animasi typing menampilkan markdown mentah (`**bold**` kelihatan dulu, lalu "loncat" setelah selesai) karena renderer melewati markdown renderer selama reveal.
- Animasi typing tidak stabil: `clearInterval` jalan di tengah animasi, `isAiTyping` bisa nyangkut, dan interval bocor saat unmount karena effect depend ke `animatingMessageId` dan `safeMessages` tanpa cleanup yang benar.
- Pesan AI terakhir dari riwayat lama ikut dianimasikan setiap screen dibuka; riwayat harus langsung tampil penuh, animasi hanya untuk pesan AI yang baru.
- `optimisticUserMessage` hanya di-reset di `catch`; harus dibersihkan di `finally`, dan saat gagal teks dikembalikan ke `draft`.
- Ada dua typing indicator sekaligus (bubble teks yang sedang diketik + bubble titik tiga).
- `sanitizeAiMessageText` menghapus bullet, nomor, dan `|`, dan regex `\s{2,}` ikut menghapus `\n\n`.
- Tidak ada auto-scroll; FlatList harus scroll ke bawah saat ada pesan baru dan saat teks sedang diketik.
- Crash runtime `TypeError: undefined is not a function` di `createStyles(theme)` karena `createStyles` tersisipkan di dalam `AiCoachScreen` setelah statement `return` dan `AiCoachScreen` tidak pernah ditutup, membuat `createStyles` tidak terdefinisi saat render.

### Perbaikan yang sudah dibuat

- `bofitxp-fe/src/app/private/ai-coach.tsx` direfactor lengkap:
  - Pisahkan komponen tersendiri: `InlineText` (bold/italic/code), `MarkdownText` (paragraf, bullet, numbered list dengan hanging indent via `flexDirection: "row"`), `useTypewriter(fullText, enabled, speed)` (reveal per kata, cleanup di return effect, `enabled=false` langsung teks penuh), `AiBubbleContent`, `TypingDots` (animated pulse via Reanimated `withDelay`/`withRepeat`/`withTiming`), `TypingFooter`.
  - `renderMarkdownText` tidak lagi didefinisikan di dalam komponen screen; duplikasi blok render yang ditulis 2x dihilangkan.
  - Typewriter selama animasi tetap melewati renderer markdown, jadi tidak ada markdown mentah yang kelihatan.
  - `useTypewriter` punya interval ref dengan cleanup yang benar di `return` effect; tidak ada interval bocor.
  - `historyLoadedRef` + `lastHistoryAiMessageIdRef` mencegah riwayat lama di-animate; hanya pesan AI baru setelah screen terbuka yang di-animate.
  - `handleSend` menggunakan `try/catch/finally`: `finally` selalu membersihkan `optimisticUserMessage`, `catch` mengembalikan teks ke `draft`.
  - Hanya satu typing indicator: `TypingFooter` sebagai `ListFooterComponent` FlatList, hanya muncul saat `isSendingMessage`.
  - `sanitizeAiMessageText` diganti dengan sanitizer ringan yang hanya membuang header (`#`), garis pemisah, blockquote, dan link markdown (sisakan teksnya), dengan `\n\n` tetap terjaga.
  - Auto-scroll via `flatListRef` + `scrollToEnd({ animated: true })` saat `displayMessages.length` atau `typewriterText` berubah.
  - `SafeAreaView` dari `react-native-safe-area-context` + `useSafeAreaInsets` mengganti `marginTop: 52` hardcoded.
  - `import type { AppTheme }` karena hanya dipakai sebagai tipe.
  - `bottom: 0` dihapus dari `inputRow`.
  - Hapus `as any` dan `item: any`; pakai tipe `CoachMessage = AiCoachMessage`.
  - Tutup `AiCoachScreen` dengan `}` sebelum `createStyles`, dan pindahkan `createStyles` ke module level agar tidak undefined saat render.

### Bukti utama

- `bofitxp-fe/src/app/private/ai-coach.tsx`
- `bofitxp-fe/src/hooks/use-ai-coach.ts` (tidak diubah, API tetap preserved)
- `bofitxp-fe/src/types/aiCoach.type.ts` (tidak diubah, tipe `AiCoachMessage` dipakai langsung)
- `bofitxp-fe/src/services/aiCoach.service.ts` (tidak diubah)

### Status

- `npx tsc --noEmit` exit code 0, tidak ada error TypeScript.
- Crash `TypeError: undefined is not a function` saat membuka AI Coach telah diperbaiki.
- Verifikasi runtime pada device/simulator masih perlu dilakukan untuk memastikan session creation, message send, optimistic UI, dan typing animation berjalan di kondisi nyata.

### Custom Routine Exercise: model backend dengan relasi 1 user : 1 custom routine exercise

Tanggal: 2026-11-27

Masalah yang ditemukan:
- Fitur custom routine hanya tersimpan lokal di frontend (`SecureStore`) dan belum ada model backend, sehingga belum ada jaminan relasi kepemilikan per user.
- Risiko custom routine exercise bisa dianggap shared/global (dimiliki semua user) karena tidak ada `userId` yang mengaitkannya ke user tertentu.

Perbaikan yang sudah dibuat:
- `bofitxp-be/prisma/schema.prisma`:
  - Menambahkan model `CustomRoutineExercise` dengan field `userId @unique @db.ObjectId` dan relation `Users @relation(fields: [userId], references: [id])`, sehingga setiap user paling banyak memiliki **1** custom routine exercise dan eksklusif untuk user tersebut (1 user : 1 custom routine exercise), bukan shared untuk semua user.
  - Menambahkan relasi balik `customRoutineExercise CustomRoutineExercise?` di model `Users`.
- `bofitxp-be/src/services/customRoutineExercise.service.ts`: service untuk get-or-create, update (nama + daftar exercise), mark completed, reopen, dan delete custom routine exercise milik user login.
- `bofitxp-be/src/controllers/customRoutineExercise.controller.ts`: controller untuk semua operasi di atas, diawali oleh `authMiddleware` + `aclMiddleware(["ADMIN", "MEMBER"])`.
- `bofitxp-be/src/routes/api.ts`: mendaftarkan route `GET/PATCH/PATCH/PATCH/DELETE /custom-routine-exercise[*]` dengan tag `Custom Routine Exercise`.
- `bofitxp-be/src/docs/swagger.ts`: menambahkan tag `Custom Routine Exercise` dan logika penugasan tag untuk route `/custom-routine-exercise`.
- `bofitxp-be/prisma/seed.ts`: menambahkan `prisma.customRoutineExercise.deleteMany()` ke transaksi seeder.
- `prisma generate` berhasil dijalankan; `npx tsc --noEmit` exit 0; `swagger_output.json` dire-generate mencakup route baru.

Bukti utama:
- `bofitxp-be/prisma/schema.prisma`
- `bofitxp-be/src/services/customRoutineExercise.service.ts`
- `bofitxp-be/src/controllers/customRoutineExercise.controller.ts`
- `bofitxp-be/src/routes/api.ts`
- `bofitxp-be/src/docs/swagger.ts`
- `bofitxp-be/src/docs/swagger_output.json`
- `bofitxp-be/prisma/seed.ts`

Status:
- Relasi custom routine exercise sekarang terjamin 1 user memiliki 1 custom routine exercise (user-specific via `userId @unique`), bukan dimiliki semua user.
- Catatan: frontend masih menyimpan custom routine secara lokal (`bofitxp-fe/src/utils/custom-routine.ts` via SecureStore) dan belum tersinkronkan ke backend ini; sinkronisasi frontend ke API backend baru dapat diikuti pada fase selanjutnya.

### Custom routine: disable checklist setelah selesai + ubah message limit generate quest

Tanggal: 2026-11-27

Perbaikan yang sudah dibuat:

**1. Disable checklist custom routine setelah selesai (`ListTodayQuests.tsx`)**
- `toggleRoutineExercise()` menambahkan guard `if (activeRoutine?.completedAt) return` sehingga checklist tidak bisa di-toggle lagi setelah custom routine ditandai selesai.
- `Pressable` (wrapper tiap exercise) dan `Checkbox` memberikan `onPress`/`onValueChange` bernilai `undefined` saat `activeRoutine?.completedAt` terisi, sehingga UI tidak merespons klik checklist setelah routine selesai.

**2. Ubah message saat limit generate quest tercapai**
- `bofitxp-be/src/controllers/userQuest.controller.ts`: message HTTP 429 diubah dari `"Anda telah mencapai batas generate quest AI harian (5x). Coba lagi besok."` menjadi `"Batas generate quest AI harian sudah tercapai (5x). Silakan coba lagi besok."`
- `bofitxp-fe/src/locales/id/index.ts`: `generateLimitExceeded` dan `generateLimitExceededHint` diperbaiki agar lebih jelas dan sopan.
- `bofitxp-fe/src/locales/en/index.ts`: `generateLimitExceeded` dan `generateLimitExceededHint` diperbaiki menjadi bahasa Inggris yang lebih jelas.

Verifikasi:
- `npx tsc --noEmit` frontend: exit 0
- `npx tsc --noEmit` backend: exit 0

### Perubahan terbaru yang sudah diverifikasi (2026-12-09): Fase C — Weekly Summary

Fitur ringkasan mingguan telah diimplementasi secara menyeluruh dari backend sampai frontend:

**Backend (baru):**
- `bofitxp-be/src/types/summary.type.ts` — type `WeeklySummary` dengan nested comparison/PR
- `bofitxp-be/src/validation/summary.validation.ts` — validasi `weekStart` (format YYYY-MM-DD, valid date, tidak boleh masa depan)
- `bofitxp-be/src/services/summary.service.ts` — hitung sesi, hari aktif, volume, durasi, quest selesai, XP, PR baru, current streak, dan perbandingan minggu lalu (`sessionsDelta`, `volumeDeltaPct` null jika minggu lalu kosong)
- `bofitxp-be/src/controllers/summary.controller.ts` — handler `GET /summary/weekly`
- `bofitxp-be/src/tests/summary.test.ts` — test rentang tanggal Senin–Minggu, timezone offset, addDays lintas bulan, startOfDayUtc, dan diffDateKeys

**Backend (ubah):**
- `bofitxp-be/src/routes/api.ts` — route `GET /summary/weekly` dengan Swagger docs + ACL (ADMIN/MEMBER)
- `bofitxp-be/src/docs/swagger.ts` — tag "Summary" ditambahkan, logika penugasan tag untuk route `/summary`

**Frontend (baru):**
- `bofitxp-fe/src/types/summary.type.ts` — type `WeeklySummary` frontend
- `bofitxp-fe/src/services/summary.service.ts` — axios `GET /summary/weekly`
- `bofitxp-fe/src/hooks/use-weekly-summary.ts` — TanStack Query `useWeeklySummary(weekStart)`
- `bofitxp-fe/src/app/private/summary/weekly.tsx` — layar detail navigasi minggu (prev/next, batasi minggu berjalan), statistik, tren vs minggu lalu, daftar PR baru, streak, empty state dengan CTA "Mulai Latihan"

**Frontend (ubah):**
- `bofitxp-fe/src/app/private/(tabs)/home.tsx` — kartu "Ringkasan Minggu Ini" (sesi, hari aktif, volume, XP, tren vs minggu lalu) dengan navigasi ke layar detail
- `bofitxp-fe/src/locales/en/index.ts` + `bofitxp-fe/src/locales/id/index.ts` — section `summary` dengan semua teks EN/ID

**Verifikasi:**
- `npm test -- --runInBand` di `bofitxp-be`: summary.test.ts semua lulus (6/6). user.test.ts gagal pre-existing, tidak terkait Fase C.
- `npx tsc --noEmit` di `bofitxp-be` dan `bofitxp-fe`: exit 0, tidak ada error TypeScript.
- `swagger-docs.test.ts`: lulus.
- `npm run build` / `prisma generate` di `bofitxp-be`: terhalang EPERM rename query_engine di Windows (masalah lingkungan, bukan kode).

**Bukti utama:**
- `bofitxp-be/src/routes/api.ts`
- `bofitxp-be/src/services/summary.service.ts`
- `bofitxp-be/src/controllers/summary.controller.ts`
- `bofitxp-be/src/types/summary.type.ts`
- `bofitxp-be/src/validation/summary.validation.ts`
- `bofitxp-be/src/tests/summary.test.ts`
- `bofitxp-be/src/docs/swagger.ts`
- `bofitxp-fe/src/app/private/summary/weekly.tsx`
- `bofitxp-fe/src/app/private/(tabs)/home.tsx`
- `bofitxp-fe/src/hooks/use-weekly-summary.ts`
- `bofitxp-fe/src/services/summary.service.ts`
- `bofitxp-fe/src/types/summary.type.ts`
- `bofitxp-fe/src/locales/en/index.ts`
- `bofitxp-fe/src/locales/id/index.ts`

Status: Fase C implementation selesai, menunggu verifikasi runtime manual di device/simulator dan regenerasi `swagger_output.json` di environment non-Windows.

### Perubahan terbaru yang sudah diverifikasi (2026-12-09): Fase B — Penyelesaian sisa verifikasi streak

Sisa pekerjaan Fase B (verifikasi) telah diimplementasikan dan diuji:

**Baru:**
- `bofitxp-be/src/services/streakBackfill.service.ts` — logika `computeStreakBackfill` (samakan `longestStreak` dengan `streak`, isi `streakFreezes=0` dan `timezone="Asia/Jakarta"` bila kosong) + runner `backfillStreaks` dengan `dryRun` default dan pagination.
- `bofitxp-be/src/scripts/backfill-streak.ts` — CLI backfill; aman secara default (dry-run), aktif menulis hanya jika `BACKFILL_APPLY=1`. Didaftarkan sebagai `npm run db:backfill-streak`.
- `bofitxp-be/src/tests/streak-status.test.ts` — test effective streak: hari kemarin tetap, streak expired menjadi 0, freeze melindungi satu hari terlewat, today-done, tanpa aktivitas, dan batas tengah malam UTC→lokal.
- `bofitxp-be/src/tests/streak-reminder.test.ts` — test dedup reminder `streak_warning` per hari (dibuat sekali, tidak duplikat, skip bila tidak at-risk).
- `bofitxp-be/src/tests/streak-backfill.test.ts` — test logika backfill.
- `bofitxp-be/src/tests/streak.db.test.ts` — integration test Prisma/MongoDB opt-in via `TEST_DATABASE_URL` (transaksi, hari berurutan, same-day, freeze, midnight lokal). Otomatis di-skip bila env tidak diset. Dijalankan terhadap database runtime: 4/4 lulus (test user dibuat dan dibersihkan di `afterAll`).

**Ubah:**
- `bofitxp-be/src/services/streak.service.ts` — `getStatus(userId, now = new Date())` menerima clock opsional agar perilaku expiry dapat diuji deterministik; controller tetap kompatibel.
- `bofitxp-be/package.json` — script `db:backfill-streak`.

**Verifikasi:**
- `npx jest` suite streak unit: 21 lulus; suite DB (dengan `TEST_DATABASE_URL`): 4/4 lulus.
- `npx tsc --noEmit` backend: exit 0.
- Dry-run backfill pada database runtime: 10 user dipindai, 0 perlu backfill.
- Full suite: 61 lulus; 1 gagal pre-existing di `user.test.ts` (tidak terkait streak).

### Perubahan terbaru yang sudah diverifikasi (2026-12-09): Fase A — Penyelesaian sisa fitur workout

Sisa fitur Fase A diselesaikan (kecuali black-box manual di device):

**Baru:**
- `bofitxp-fe/src/components/workout/progress-chart.tsx` — grafik garis `react-native-svg` untuk tren `bestE1rm`, dengan grid, area fill, titik, dan label min/max serta tanggal pertama/terakhir.
- `bofitxp-fe/src/app/private/workout/progress/[exerciseId].tsx` — layar progres per exercise: pilihan rentang `30D/90D/All`, kartu PR (`maxWeight`, `maxE1rm`, `maxVolume`), state loading/error/empty, dan chart.

**Ubah:**
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx` — melengkapi segmented `Katalog | Routine | Riwayat` (tipe tab `as const` + style `segmentedRow`/`segmentedChip*`), dan menambahkan tombol ikon `chart-line` pada kartu exercise untuk membuka layar progres.
- `bofitxp-fe/src/app/private/workout/detail/[id].tsx` — nama exercise pada detail sesi dapat diketuk untuk membuka layar progres.
- `bofitxp-fe/src/app/private/workout/active.tsx` — overlay rest timer 90 detik dipindah dari dalam `ScrollView` ke level `SafeAreaView` agar menutup layar penuh dan tetap bisa di-skip.
- `bofitxp-fe/src/locales/en/index.ts` + `bofitxp-fe/src/locales/id/index.ts` — key tab, riwayat, progres, dan `workout.progress.*`.

**Catatan verifikasi prefill & rest timer:**
- Prefill set sudah menggunakan `resolveLastSet` (`GET /exercises/:exerciseId/last-performance`) di `use-active-workout.ts`, dipakai saat `start()` dengan routine dan saat `addExercise()`.
- Rest timer otomatis 90 detik dengan tombol skip sudah ada di `active.tsx`.

**Verifikasi:**
- `npx tsc --noEmit` frontend: exit 0.
- Black-box di simulator/device belum dijalankan pada sesi ini (tetap item manual di TODO).

### Perubahan terbaru yang sudah diverifikasi (2026-12-09): Konsistensi desain UI fitur terbaru

Menyelaraskan layar fitur terbaru dengan pola desain `bofitxp-fe/src/constants/theme.ts` (token `useAppTheme()`, `fontSize`/`fontWeight`/`spacing`/`radius`, tidak ada warna hardcoded untuk permukaan/teks).

**Ubah:**
- `bofitxp-fe/src/app/private/summary/weekly.tsx` — ditulis ulang memakai `SafeAreaView` + `ScrollView`, `theme.*` untuk semua warna (light/dark), token `spacing`/`radius`/`fontSize`/`fontWeight`, dan `ActivityIndicator` untuk loading. Sebelumnya memakai warna putih/`rgba` hardcoded dan `color: "inherit"`.
- `bofitxp-fe/src/app/private/(tabs)/home.tsx` — kartu Weekly Summary memakai `theme.border` (bukan `theme.elevated`) untuk border konsisten, stats dirender lewat map, dan shimmer tren memakai glyph ASCII.
- `bofitxp-fe/src/app/private/workout/summary.tsx` — memakai `ThemedText`, token spacing/radius/fontSize/fontWeight, dan key `workout.levelUp`.
- `bofitxp-fe/src/app/private/workout/progress/[exerciseId].tsx` — dirapikan ke `StyleSheet` + token (menggantikan angka inline), teks on-primary memakai `theme.primaryLabel`.
- `bofitxp-fe/src/app/private/workout/active.tsx` — overlay rest timer memakai `theme.overlay` (bukan `rgba(0,0,0,0.7)`), kartu modal memakai border/shadow + token, tombol skip tinggi minimum 44.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx` — teks segmented aktif memakai `theme.primaryLabel`.
- `bofitxp-fe/src/locales/en/index.ts` + `bofitxp-fe/src/locales/id/index.ts` — key `workout.levelUp`; memperbaiki karakter `weekOf` yang rusak menjadi `{{start}} - {{end}}`.

**Verifikasi:**
- `npx tsc --noEmit` frontend: exit 0.

### Perubahan terbaru yang sudah diverifikasi (2026-12-09): Unslop pass fitur terbaru

Menerapkan skill `unslop` (`.agents/skills/unslop`) pada layar fitur terbaru sesuai arah desain: precise, energetic, quietly competitive; world gym; moment = chart ringkasan mingguan & progres per exercise; signature = angka tabular mono + countdown rest melingkar.

**Pass yang diterapkan (Spacing → Color → Icons → Copy → Type → Layout → Details → Visuals → Motion):**
- `workout/summary.tsx` — ikon `check-circle`/`arrow-up-bold-circle`, angka XP/durasi/volume tabular, bobot 600, tag `PR` mono; locale `workout.levelUp` tanpa tanda seru.
- `workout/progress/[exerciseId].tsx` — header pakai `chevron-left`, kartu PR tabular, chip rentang bobot 600, teks on-primary `theme.primaryLabel`.
- `components/workout/progress-chart.tsx` — satu aksen (`theme.primary`) untuk garis/titik/area (sebelumnya campur `xp`+`primary`), grid hairline muted, label sumbu mono, tanpa dashes.
- `workout/active.tsx` — header `chevron-left`, jam mono tabular, input set tabular dengan placeholder, toggle set pakai ikon `check`/`close` (bukan glyph), footer dengan hairline, overlay rest pakai `theme.overlay`.
- `workout/history.tsx` — header ikon, baris seragam, meta tabular, chevron kanan.
- `workout/detail/[id].tsx` — header ikon, nama exercise + chevron ke progres, baris set tabular, aksi hapus jadi tombol outline danger.
- `summary/weekly.tsx` — header ikon, angka statistik/info/PR tabular, judul bobot 600.
- `(tabs)/home.tsx` — kartu streak pakai `theme.surface`/hairline (bukan `theme.border`), freeze pakai ikon `snowflake` (hapus emoji ❄), angka tabular; kartu weekly bobot 600 + tabular; ringkasan streak modal bobot medium.
- `(tabs)/exercise.tsx` — teks segmented bobot 600, aktif `theme.primaryLabel`.
- `components/custom-animated-toast.tsx` — toast streak/combo ditulis ulang: kartu tenang (`theme.surface` + hairline), satu elemen terang (badge ikon aksen), motion satu-kali (fade+rise, pop spring badge) menggantikan loop bounce/rotate `Math.sin`, tanpa gradient hue, glow teks, bobot 900, atau tracking. `components/CustomToastManager.tsx` pakai satu ikon + aksen dari theme (danger/warning/combo).
- `bofitxp-be/src/services/userQuest.service.ts` — judul/subtitle toast combo & challenge dibersihkan dari emoji/karakter rusak menjadi `Combo Streak x2`, `Challenge Boost x3`, dan teks subtitle rapi (`·`); assertion `quest.test.ts` disesuaikan.
- Locale EN/ID — perbaiki karakter bullet rusak pada `streak.summary` menjadi `·`, `weekOf` memakai `-`.

**Verifikasi:**
- `npx tsc --noEmit` frontend: exit 0.

### Perubahan terbaru yang sudah diverifikasi (2026-12-11): Fix dan polish modal pemilih exercise

**Masalah yang ditemukan:**
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx` rusak: katalog exercise terpotong di tengah objek (`description:` tanpa nilai), ada blok katalog duplikat yang menempel setelah blok `StyleSheet`, dan `styles` dibuat di module scope namun memakai `theme` yang tidak ada di scope sehingga gagal di-parse/di-render.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`: `onPress={handleCreateCustomRoutine}` mengirim `GestureResponderEvent` sebagai argumen `exerciseIds` (type error) dan flow dari modal memanggil `handleCreateCustomRoutine()` setelah `setSelectedForCustom(...)`, sehingga membaca state lama dan routine tidak terbentuk dari pilihan modal.
- Effect reset `activeRoutineId` memanggil `setState` sinkron di dalam effect (lint error `react-hooks/set-state-in-effect`), serta tersisa kode mati `handleToggleCustomExercise` dan variabel `isSelected` setelah tombol inline dihapus.
- Modal pemilih exercise terasa sesak: tidak ada padding backdrop, chip/list menempel ke tepi, dan belum mengikuti arah desain `docs/ui.prompt.md`.

**Perbaikan yang sudah dibuat:**
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx` ditulis ulang bersih: katalog 12 exercise lengkap (sama dengan katalog di screen), `createStyles(theme)` dipindah ke module-level factory, memakai `useMemo` untuk style per tema.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`:
  - `onPress={() => handleCreateCustomRoutine()}` agar event tidak dikirim sebagai `exerciseIds`.
  - `handleRoutineFromModal` memanggil `handleCreateCustomRoutine(exerciseIds)` langsung, menghapus ketergantungan pada state async.
  - Validasi `activeRoutineId` dipindah ke `loadPersistedData` (hanya set bila routine masih ada), lalu effect `setState` dihapus.
  - Menghapus dead code `handleToggleCustomExercise` dan `isSelected`; `Array<T>` diganti `T[]`.
- `bofitxp-fe/src/constants/theme.ts`: menambahkan token `onPrimary` (`#FFFFFF`) di `palette`, `darkTheme`, `lightTheme`, dan tipe `AppTheme`, sesuai aturan `docs/ui.prompt.md`.
- Polish modal sesuai `docs/ui.prompt.md`:
  - Padding: backdrop `spacing.lg`, header/footer/list memakai `spacing.lg` + border pemisah; kartu `radius.xl`, border, maxHeight 88%.
  - Violet fungsional: chip aktif border `theme.primary` + teks `primaryLabel`; item terpilih border violet + ikon `primaryLabel`; hanya tombol **Simpan** yang violet solid dengan teks `onPrimary`; tombol Batal outline.
  - Header dengan judul + subtitle jumlah terpilih, tombol close bulat, list item ber-border dengan ikon bulat, dua tombol full-width, shadow netral (`theme.overlay`), tanpa gradient/glow/emoji/warna hardcode.

**Bukti utama:**
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx`
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`
- `bofitxp-fe/src/constants/theme.ts`

**Verifikasi:**
- `npx tsc --noEmit` frontend: exit 0, tidak ada error TypeScript.
- `npx eslint` untuk `CustomRoutineExercisePicker.tsx`, `exercise.tsx`, dan `theme.ts`: 0 error, 0 warning pada file yang disentuh.
- Verifikasi visual runtime di simulator/device masih perlu dilakukan.

### Perubahan terbaru yang sudah diverifikasi (2026-12-11): Fix routine tidak terbuat dari modal Save

**Masalah yang ditemukan:**
- Setelah menekan **Simpan** di modal pemilih exercise, custom routine tidak terbentuk. Penyebab utama: kartu modal adalah `Pressable` yang di-nest di dalam `Pressable` backdrop, sehingga press pada tombol Simpan/baris bisa tertelan oleh parent dan handler `onSelectExercises` tidak terpanggil.
- Race hidrasi: `loadPersistedData` memanggil `setCustomRoutines(storedRoutines)` (bukan functional update), berpotensi menimpa routine baru bila user menyimpan sebelum proses baca SecureStore selesai.
- Tidak ada feedback saat routine berhasil dibuat, dan pilihan modal tetap tersimpan saat modal dibuka lagi (bisa membuat aksi membingungkan).

**Perbaikan yang sudah dibuat:**
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx`:
  - Backdrop diganti `View` dengan `Pressable` `StyleSheet.absoluteFill` sebagai layer tutup; kartu jadi `View` biasa sehingga tidak ada Pressable bersarang yang menelan press.
  - `handleClose` dan `handleConfirm` eksplisit: konfirmasi memanggil `onSelectExercises(selectedIds)` lalu mereset pilihan; batal/close juga mereset pilihan (tanpa `setState` di dalam effect).
  - Baris exercise, chip, tombol Batal, dan Simpan kini menerima press secara normal.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`:
  - `handleCreateCustomRoutine` memfilter id ke katalog valid, mengembalikan `boolean`, dan hanya menutup modal bila routine benar-benar dibuat.
  - Hidrasi memakai functional update + merge by id agar tidak menimpa routine yang baru dibuat sebelum baca storage selesai.
  - Menambahkan `showSuccess(t("workout.saved"))` sebagai konfirmasi visual setelah routine dibuat.

**Bukti utama:**
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx`
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`

**Verifikasi:**
- `npx tsc --noEmit` frontend: exit 0.
- `npx eslint` pada kedua file: 0 error, 0 warning.
- Verifikasi runtime di device/simulator tetap disarankan untuk memastikan tombol Simpan dan flow buat routine berjalan end-to-end.

### Perubahan terbaru yang sudah diverifikasi (2026-12-12): Daily routine jadi active workout, riwayat inline, dan target set/reps/berat di custom routine

#### Masalah yang ditemukan

- `ListTodayQuests` di Home menyimpan alur "selesai custom routine" terpisah dari workout logger; XP quest custom disinkronkan manual lewat `PATCH /user-update`, sementara XP workout sudah dihitung server-side saat `createSession`.
- Layar active workout masih punya halaman start/empty ("Mulai Daily Routine") dan fitur tambah exercise manual, padahal alur yang diinginkan adalah memulai langsung dari custom routine aktif.
- Tab Riwayat di layar Exercise hanya menampilkan tombol "Lihat riwayat" yang harus ditekan untuk membuka layar lain.
- Custom routine hanya menyimpan daftar `exerciseId`; set, repetisi, dan berat harus diisi ulang setiap sesi di layar active workout.

#### Perbaikan yang sudah dibuat

- `bofitxp-fe/src/components/Home/ListTodayQuests.tsx` dihapus dan render-nya di `bofitxp-fe/src/app/private/(tabs)/home.tsx` dilepas; sumber XP kini murni dari workout session (`useCreateWorkout`).
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`:
  - Satu tombol `Mulai Daily Routine` memakai custom routine aktif untuk membuat draft workout; tombol yang sama menjadi `Lanjutkan` saat draft ada.
  - `handleToggleDailyRoutine` disederhanakan (toggle id aktif), `useFocusEffect` + `reload()` menyinkronkan draft setelah workout selesai/dibuang.
  - Tab Riwayat langsung menampilkan daftar sesi via `useWorkoutHistory`: loading, empty (`workout.historyEmpty`), baris ke detail, dan tombol `common.loadMore` untuk pagination; tautan ke `/private/workout/history` dihapus, begitu juga style `linkRow`/`linkRowText` yang tak terpakai.
- `bofitxp-fe/src/app/private/workout/active.tsx`:
  - Halaman start/empty state dan fitur tambah exercise dihapus.
  - Saat tidak ada draft, layar mengembalikan `null`; aksi discard memanggil `workout.discard()` lalu `router.replace("/private/(tabs)/exercise")` sehingga langsung kembali ke tab Exercise.
- `bofitxp-fe/src/components/Exercise/Routine.tsx`: label toggle `Jadikan daily routine` / `Daily routine aktif`, `accessibilityRole="button"` + `selected`, guard `completedAt` dihapus.
- `bofitxp-fe/src/utils/custom-routine.ts`: tipe `RoutineExercise` (`exerciseId`, `sets`, `reps`, `weightKg`) dan `CustomRoutine.exercises: RoutineExercise[]`; migrasi otomatis data lama `string[]` saat dibaca dari SecureStore.
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx`: saat latihan dipilih, muncul input Set / Repetisi / Berat (default dari `defaultSets` + angka pada `defaultReps`); nilai di-clamp saat simpan; `onSelectExercises` mengirim `RoutineExercise[]`.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`: `handleCreateCustomRoutine`/`handleRoutineFromModal` menerima `RoutineExercise[]`; `startDailyRoutine` meneruskan set/reps/berat ke draft.
- `bofitxp-fe/src/hooks/use-active-workout.ts`: `start()` dan `buildEntry` membuat sejumlah set sesuai target routine; fallback performa terakhir hanya dipakai bila nilai belum diisi; `start` menulis AsyncStorage sebelum resolve (hindari race navigasi).
- Locale EN/ID: `workout.startDailyRoutine`, `workout.dailyRoutineHint`, `workout.sets`, `common.loadMore`, `exercise.dailyActive`, `exercise.useAsDaily`.

#### Bukti utama

- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`
- `bofitxp-fe/src/app/private/workout/active.tsx`
- `bofitxp-fe/src/components/Exercise/Routine.tsx`
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx`
- `bofitxp-fe/src/hooks/use-active-workout.ts`
- `bofitxp-fe/src/utils/custom-routine.ts`
- `bofitxp-fe/src/components/Home/ListTodayQuests.tsx` (dihapus)
- `bofitxp-fe/src/locales/en/index.ts`
- `bofitxp-fe/src/locales/id/index.ts`

#### Verifikasi

- `npx tsc --noEmit` frontend: exit 0.
- `npx eslint` pada file yang diubah: 0 error/0 warning, kecuali 1 error + 1 warning pre-existing di `active.tsx` (`react-hooks/set-state-in-effect` pada `NumberField` dan missing dependency `workout.draft`) yang tidak berasal dari perubahan ini.
- Verifikasi runtime device/simulator belum dijalankan: start daily routine, discard kembali ke tab Exercise, riwayat inline, dan target set/reps/berat.

### Catatan tambahan dari `PROGRESS.md` root (2026-11-13): i18n frontend, pemilih bahasa, dan perbaikan auth/upload avatar

Catatan berikut digabung dari file progress root lama dan dipertahankan sebagai catatan historis sesuai tanggalnya.

**Implementasi i18n frontend**

- Dependency `i18next` ^27.1.1 dan `react-i18next` ^18.0.1 terpasang.
- `bofitxp-fe/src/i18n.ts`: inisialisasi i18next + initReactI18next, resources `en`/`id`, `fallbackLng: "id"`, penyimpanan bahasa via `expo-secure-store` (`app_language`).
- `bofitxp-fe/src/hooks/use-translation.ts`: wrapper `useTranslation` + `changeLanguage` dengan persistensi ke SecureStore.
- `bofitxp-fe/src/locales/en/index.ts` dan `bofitxp-fe/src/locales/id/index.ts`: `common`, `nav`, `auth`, `home`, `quests`, `account`, `bmi`, `otp`, `validation`, `error`.
- Layar yang sudah difungsikan: home, quests, ai-coach, login, register, activation, account, daftar quest, tab bar, dll.

**Kunci dan konversi komponen**

- Kunci baru: `common.showPassword`, `common.hidePassword`, `common.ageYears`, `explore.welcome`, `bmi.title`; `account` sudah lengkap dengan `editInformation`, `personalDetails`, `age`, `currentPassword`, `newPassword`, `confirmNewPassword`, `newEmail`, `enterNewEmail`, `createNewPassword`, `updateEmail`, `updatePassword`, `target.*`, dan `targetLabel`.
- Konversi ke `useTranslation()`: `components/Account/EditInformations/index.tsx`, `components/Account/SendOtp/index.tsx`, `components/BmiModal.tsx`, `components/BmiClassificationCard.tsx`, `components/app-input.tsx`, `components/ai-coach-bubble.tsx`, `components/ai-coach-floating-widget.tsx`, `app/explore.tsx`, dan `app/private/home.tsx`.
- Judul QuestCard bersumber dari backend (dinamis).
- `app-modal`: default teks SAVE/CANCEL di-override oleh caller, belum difungsikan.
- Saat itu backend memiliki modifikasi belum ter-commit (`acl.middleware.ts`, `api.ts`) dan tidak ikut serta dalam commit frontend.

**Pemilih bahasa English / Bahasa Indonesia di Akun**

- Kunci baru: `account.selectLanguage`, `account.languageChanged`; kunci `account.language`, `account.languageEn`, `account.languageId` sudah ada.
- Implementasi awal memakai menu `Settings`, lalu dipindah ke item `Bahasa` (translate-variant) di support menu tepat di bawah FAQ; menu `Settings` dikembalikan ke keadaan kosong/dikomentar.
- Klik item Bahasa membuka modal pilihan bahasa dengan centang pada bahasa aktif; `changeLanguage` dari `useTranslation()` menyimpan ke SecureStore (`app_language`) dan mengubah bahasa langsung tanpa reload.

**Guard `AuthContext`**

- `bofitxp-fe/src/context/AuthContext.tsx`: `useAuth` mengembalikan default aman (`isLoading: true`, dsb.) jika dipakai di luar `AuthProvider`, sehingga route yang dirender Expo Router sebelum provider siap tidak crash.
- `bofitxp-fe/src/app/_layout.tsx`: `<Stack />` diubah menjadi tag pasangan hanya untuk konsistensi penulisan.

**Exercise i18n**

- Section `exercise` di locale `en`/`id` diperkaya `aiRewardActive`, `targetMuscle`, `exerciseList`, `withoutEquipment`, `sets`, `customWorkoutName`, `selectExercise`, `workoutNumber`, `difficulty.*`, dan `muscle.*`.
- Semua teks keras di `bofitxp-fe/src/app/private/(tabs)/exercise.tsx` diganti dengan `t("exercise.*")`: hero, kategori/target otot, chip, tombol Terpilih/Tambah, Level, sets, AI reward, custom workout, routine tersimpan, dan nama latihan default.

**Perbaikan upload avatar**

- `bofitxp-be/src/controllers/upload.controller.ts`: `new Error("No file uploaded")` diganti `new AppValidationError("No file uploaded", "NO_FILE_UPLOADED")` dari `../utils/otpGuard`, sehingga response menjadi HTTP 400 alih-alih 500.
- `bofitxp-fe/src/utils/axios/instance.ts`: header global `"Content-Type": "application/json"` dihapus agar Axios menentukan `multipart/form-data` saat mengirim `FormData`.
- `bofitxp-fe/src/components/Account/index.tsx`: indikator loading saat `isUploadingAvatar` aktif (spinner pada tombol edit, overlay "Mengunggah avatar..." / "Uploading avatar...", tombol disabled), dengan kunci locale `account.uploadingAvatar` di `id`/`en`.
- Validasi `tsc --noEmit` saat itu lolos di `bofitxp-be` dan `bofitxp-fe`; catatan berulang di file root menyebut 1 error pre-existing di `Account/index.tsx` (`bmiCategory.label`) yang sudah ada di HEAD dan bukan dari perubahan tersebut.

### Perubahan terbaru yang sudah diverifikasi (2026-12-17): AI Coach bubble robot ekspresif + nudge kontekstual

Setelah audit FE/BE, keputusan implementasi adalah memperpanjang model `AiCoachReminder` yang sudah ada, bukan membuat `NudgeLog` baru. Tujuannya: menghindari duplikasi state nudge dan tetap memakai endpoint yang sudah ada.

#### Perbaikan yang sudah dibuat

- Frontend:
  - `bofitxp-fe/src/components/robot-face.tsx` ditambahkan sebagai wajah robot SVG + Reanimated dengan 6 mood (`idle`, `happy`, `excited`, `worried`, `sleepy`, `cheer`), blink, napas, jump untuk mood semangat, dan `AccessibilityInfo.isReduceMotionEnabled()`.
  - `bofitxp-fe/src/components/ai-coach-floating-widget.tsx` direworks: Reanimated, pulse saat ada nudge, auto-pop/collapse 6 detik, tap FAB toggle/route, hide saat keyboard dan di route yang diblokir, serta drag/snap kiri-kanan via `Gesture.Pan()`.
  - Posisi bubble disimpan di AsyncStorage dengan key `coach-widget-position` sebagai `{ side, y }`; clamp memakai `useWindowDimensions()` + `useSafeAreaInsets()`.
  - `bofitxp-fe/src/app/_layout.tsx` membungkus aplikasi dengan `GestureHandlerRootView`; mount widget aktif tetap di `bofitxp-fe/src/app/private/_layout.tsx`.
  - `bofitxp-fe/src/services/nudge.service.ts` menerima `mood` dari backend dan event `reduced` dengan payload `category`.
  - `bofitxp-fe/src/hooks/use-coach-nudge.ts` menambahkan `reduce(category?)`, idle gate 6 detik tanpa `setState` sinkron di effect, dan invalidasi query `coach-nudge-next` + `notification-preferences`.
  - `bofitxp-fe/src/hooks/use-workouts.ts` menginvalidate `coach-nudge-next` setelah create workout sukses.
  - Locale `en`/`id` menerima kunci nudge lowercase (`streak_almost`, `streak_at_risk`, `quest_almost`, `comeback`, `level_close`, `workout_done`) dan `robotFace.mood.*`.
- Backend:
  - `prisma/schema.prisma`: `Users.mutedCoachCategories String[] @default([])`, `AiCoachReminder.mood String?`, dan `AiCoachReminder.reducedAt DateTime?`.
  - `bofitxp-be/src/constants/nudgeCatalog.ts`: kode baru + mood per rule, `NUDGE_LIMITS.inAppGapHours: 4`, `NUDGE_LIMITS.dismissedCooldownHours: 24`; kode uppercase lama tetap dipertahankan sebagai fallback data lama.
  - `bofitxp-be/src/services/nudgeEngine.service.ts`: `toNudgeView` mengirim `mood`, event `reduced` menyetel `reducedAt`/`dismissedAt` dan mute kategori, aturan jeda 4 jam, dismissed cooldown 24 jam per code, dan kategori mute dihormati saat create/fetch.
  - `pickCandidate` sekarang memilih `streak_at_risk`, `streak_almost`, `quest_almost`, `comeback`, dan `level_close` (progres XP ≥ 80% menuju level berikutnya).
  - `workout.service.ts` memicu `workout_done`/`cheer` setelah sesi workout selesai; PR tetap memakai `NEW_PR_CELEBRATE`.
  - `notificationPreferences.service.ts`, `nudge.validation.ts`, dan swagger `api.ts` diperbarui untuk `mutedCoachCategories` dan event `reduced`.

#### Bukti utama

- `bofitxp-fe/src/components/robot-face.tsx`
- `bofitxp-fe/src/components/ai-coach-floating-widget.tsx`
- `bofitxp-fe/src/app/_layout.tsx`
- `bofitxp-fe/src/hooks/use-coach-nudge.ts`
- `bofitxp-fe/src/services/nudge.service.ts`
- `bofitxp-fe/src/locales/en/index.ts`
- `bofitxp-fe/src/locales/id/index.ts`
- `bofitxp-be/prisma/schema.prisma`
- `bofitxp-be/src/constants/nudgeCatalog.ts`
- `bofitxp-be/src/services/nudgeEngine.service.ts`
- `bofitxp-be/src/services/workout.service.ts`
- `bofitxp-be/src/tests/nudgeEngine.test.ts`
- `bofitxp-be/src/tests/notificationPreferences.test.ts`

#### Commit

- `e7675b2 feat(fe): add expressive robot face`
- `86e60bc feat(fe): animate coach widget with reanimated`
- `92eaa0e feat(fe): make coach widget draggable`
- `c74405a feat(be): add coach mood rules and reduced nudges`
- `b4564f5 feat(fe): wire coach nudge mood and reduce event`

#### Verifikasi

- Frontend `npx.cmd tsc --noEmit`: exit 0.
- Frontend eslint pada seluruh file yang diubah: 0 error/0 warning.
- Backend `npx.cmd tsc --noEmit -p tsconfig.json`: exit 0.
- Backend test terfokus `nudgeEngine.test.ts` + `notificationPreferences.test.ts`: 2 suites, 15 tests lulus.
- `npm.cmd run lint` frontend masih menghasilkan 42 error pre-existing di file lain (terutama aturan React Compiler pada refs/effect); tidak ada error pada file yang diubah dalam fitur ini.
- `npm.cmd test` backend penuh masih memiliki 4 suite gagal pre-existing karena `expo-server-sdk` ESM tidak bisa dimuat oleh Jest CommonJS; suite terkait fitur ini lulus.
- `npx.cmd prisma generate` gagal dengan `EPERM` karena query engine sedang di-lock oleh dev server backend yang berjalan. File TypeScript generated sudah ikut ter-commit, tetapi `npm.cmd run db:push` / regenerate perlu dijalankan ulang setelah dev server dimatikan.
- Verifikasi runtime device/simulator belum dilakukan: drag/snap, auto-collapse, tampilan mood, dan alur nudge end-to-end masih perlu dicek manual.
- Perubahan unrelated (`bofitxp-be/src/services/user.service.ts`, CMS user files, dan `PROGRESS.md` root yang dihapus) sengaja tidak di-stage.

### Perubahan terbaru (2026-12-18): AI Coach nudge jadi tooltip pop dari FAB

Tujuan: kartu nudge tidak lagi tampil sebagai card melayang biasa, melainkan tooltip yang "keluar" dari robot FAB, dengan ekor yang menunjuk ke tengah FAB dan animasi spring saat buka plus fade/scale cepat saat tutup.

#### Perubahan yang dibuat

- `bofitxp-fe/src/components/ai-coach-bubble.tsx`:
  - Menambah prop `side?: "left" | "right"` dan `placement?: "top" | "bottom"` (default `right` / `top`).
  - Mengekspor `COACH_FAB_SIZE = 56` sebagai sumber tunggal ukuran FAB; konstanta `TAIL = 12` dipakai lokal.
  - Tail dirender sebagai child terakhir di dalam card: kotak `12x12` absolut, `theme.surface`, rotasi 45°, border hanya pada dua sisi yang membentuk arrow, dan `pointerEvents="none"`.
  - Posisi tail mengikuti snap kiri/kanan (`right`/`left: FAB_SIZE / 2 - TAIL / 2`) dan placement atas/bawah (border bawah+kanan vs atas+kiri).
  - Width card tidak di-hardcode; diatur wrapper di widget agar bisa di-clamp.
- `bofitxp-fe/src/components/ai-coach-floating-widget.tsx`:
  - Konstanta `CARD_W = 300`, `TOOLTIP_GAP = 12`, `POP_SPRING` (damping 13, stiffness 190, mass 0.6), dan `BUBBLE_SIZE` kini diimpor dari `COACH_FAB_SIZE`.
  - Shared value `cardH` diisi dari `onLayout` dan dipakai sebagai origin animasi; animasi dimulai saat `expanded` berubah, tanpa menunggu/menghapus pengukuran.
  - Transformasi scale dengan simulasi origin di ujung tail: `translateX(originX)`, `translateY(oy)`, `scale`, lalu translate balik; `oy` memakai sisi bawah kartu untuk placement `top` dan sisi atas kartu untuk placement `bottom`.
  - Buka memakai `withSpring`, tutup `withTiming(140)`, `reduceMotion` langsung set 1/0 tanpa animasi; opacity memakai `Extrapolation.CLAMP`.
  - Kartu tidak lagi di-unmount saat `expanded=false`; dirender selama `visible && nudge`, dengan `pointerEvents="none"` dan `accessibilityElementsHidden` saat tertutup.
  - Drag FAB langsung mencollapse kartu lewat `runOnJS`; snap/persist posisi tetap memakai `handleSnap`.
  - Placement dihitung ulang saat layout, snap, dan restore posisi; kalau FAB terlalu dekat atas, kartu dipindah ke bawah FAB dan tail ikut membalik.
  - Lebar kartu di-clamp ke `width - EDGE_MARGIN * 2` agar tidak keluar layar kecil.
  - Mutasi shared value memakai `get()`/`set()` (compiler-safe), bukan `.value` pada callback hook/gesture.

#### Asumsi

- Tooltip dianggap "menempel" ke FAB ketika card sejajar dengan tepi FAB (kanan/left mengikuti snap), sehingga tengah tail otomatis berada di tengah FAB.
- Flip ke bawah dipicu saat `posY < cardH + TOOLTIP_GAP + insets.top`; flip ke atas dipakai untuk posisi lain.
- Auto-collapse 6 detik, `collapsedId/forceOpenId`, keyboard hide, `ALLOWED/BLOCKED`, `bubbleEnabled`, pulse, wind/`RobotFace`, dan logika drag/snap tidak diubah.

#### Verifikasi

- `tsc --noEmit` frontend: exit 0.
- ESLint pada `ai-coach-floating-widget.tsx` dan `ai-coach-bubble.tsx`: 0 error / 0 warning.
- ESLint seluruh `src` masih memiliki error pre-existing di file lain (terutama React Compiler pada refs/effect) sesuai catatan sebelumnya.

#### Perbaikan follow-up: nudge test tidak auto-muncul

- Root cause: query `coach-nudge-next` hanya refetch saat fokus/foreground, sehingga nudge yang dibuat CMS saat aplikasi sudah foreground tidak pernah di-fetch; klik FAB tanpa nudge mengarah ke `/private/ai-coach`, dan saat kembali ke home `useFocusEffect` baru me-refetch. Selain itu `sessionConsumed` boolean sticky bisa membuat query tetap disabled setelah nudge sebelumnya selesai.
- `bofitxp-fe/src/hooks/use-coach-nudge.ts`: query selalu enabled saat terautentikasi dan tidak di halaman blocked, dengan `refetchInterval` 5 detik; konsumsi dilacak per `nudge.id` (`consumedId`) agar nudge baru otomatis tidak dianggap consumed.
- `bofitxp-fe/src/components/ai-coach-floating-widget.tsx`: hapus effect yang men-reset `cardH` saat `nudgeId` berubah; animasi tidak lagi digate oleh pengukuran kartu. Ini menghilangkan race antara `onLayout` dan effect yang bisa membuat opacity tetap 0 sampai FAB diklik.
- Nudge forced dari CMS kini muncul sendiri dalam ≤5 detik tanpa klik FAB; nudge normal tetap menunggu idle 6 detik.

#### Yang perlu dites manual di device

- Android + iOS: snap FAB kiri/kanan, tail tetap menunjuk ke tengah FAB dan card tetap di dalam layar.
- FAB di dekat atas layar: kartu pindah ke bawah FAB, tail dan origin animasi mengikuti.
- Layar kecil: lebar kartu ter-clamp, teks/CTA tidak terpotong.
- Dark/light theme: warna card, border tail, dan teks memakai token tema.
- Reduce Motion ON: tidak ada spring/scale, kartu langsung tampil/hilang.
- Drag saat kartu terbuka: kartu langsung collapse tanpa mengubah perilaku tap FAB.
- Auto-collapse 6 detik, tap CTA open/later/reduce, dan keyboard.hide masih bekerja seperti sebelumnya.

## Kesimpulan

Fitur utama BoFitXP sudah terbentuk dengan bukti konkret di source code dan test yang terfokus. Logika streak dan challenge secara teknis sudah ada dan terhubung ke toast UI. AI Coach bubble sekarang memiliki ekspresi, interaksi drag, tooltip pop dengan ekor yang menempel ke FAB, dan nudge kontekstual yang terhubung ke aturan backend. Verifikasi real-device / black-box masih diperlukan untuk menutup gap end-to-end di layer mobile app.

### Perubahan terbaru yang sudah diverifikasi (2026-12-28): Integrasi Subscription Grant/Revoke di CMS User Detail Modal

Tanggal: 2026-12-28

Masalah yang ditemukan:
- Backend sudah menyediakan endpoint `POST /subs/admin/grant/:id` dan `POST /subs/admin/revoke/:id` (dilindungi ACL ADMIN) untuk grant/cabut Pro plan ke user, tetapi CMS belum memiliki UI untuk memanggilnya.
- Admin harus bisa mengatur status Pro user langsung dari modal detail user di halaman Users CMS.

Perbaikan yang sudah dibuat:

**Backend (sudah ada sebelumnya):**
- `bofitxp-be/src/controllers/subscription.controller.ts` — `grant(req, res)` memanggil `planService.grantProPlanToUser(id, days)` dan `revoke(req, res)` memanggil `planService.revokeGrantedPro(id)`.
- `bofitxp-be/src/services/plan.service.ts` — `grantProPlanToUser` membuat `Subscription` dengan `source: "ADMIN_GRANT"`; `revokeGrantedPro` meng-`expiresAt` ke now untuk subscription aktif dengan `source: "ADMIN_GRANT"`.
- `bofitxp-be/src/routes/api.ts` — route `POST /subs/admin/grant/:id` dan `POST /subs/admin/revoke/:id` dengan `authMiddleware` + `aclMiddleware(["ADMIN"])`.

**CMS (baru):**
- `bofitxp-cms/src/features/user/user.service.ts` — method `grantSubscription(id, days)` → `POST /subs/admin/grant/{id}` body `{ days }`; method `revokeSubscription(id)` → `POST /subs/admin/revoke/{id}`.
- `bofitxp-cms/src/features/user/useUser.ts` — mutations `grantSubscription` dan `revokeSubscription` dengan invalidate query `userKeys.all` + toast sukses/error.
- `bofitxp-cms/src/pages/users/index.tsx`:
  - Section **Subscription** baru di modal detail user, menampilkan status Pro/Free (berdasarkan `expireAt`), tanggal expired, dan tombol aksi.
  - Tombol **"Grant Pro"** (jika user Free/expired) membuka dialog input jumlah hari (1–365, default 30).
  - Tombol **"Cabut Pro"** (destructive, jika user sedang Pro aktif) langsung memanggil revoke.
  - Dialog Grant Pro Plan dengan input angka hari dan tombol Grant.

Bukti utama:
- `bofitxp-cms/src/features/user/user.service.ts`
- `bofitxp-cms/src/features/user/useUser.ts`
- `bofitxp-cms/src/pages/users/index.tsx`
- `bofitxp-be/src/controllers/subscription.controller.ts`
- `bofitxp-be/src/services/plan.service.ts`
- `bofitxp-be/src/routes/api.ts`

Verifikasi:
- `npx tsc --noEmit` di `bofitxp-cms`: exit 0, tidak ada error TypeScript.
- `npx tsc --noEmit` di `bofitxp-be`: exit 0 (belum berubah, hanya referensi).
- Verifikasi runtime di CMS belum dijalankan; backend route sudah terdaftar dan dilindungi ADMIN.

### Perubahan terbaru yang sudah diverifikasi (2026-12-29): Fitur Subscribed User & CRUD Subscription di CMS

Tanggal: 2026-12-29

Kebutuhan:
- Menyediakan tab sidebar baru di CMS bernama **Subscribed User** untuk melacak user mana saja yang sudah subscribe berdasarkan model `Subscription` dan enum `SubscriptionSource` (`ADMIN_GRANT`, `GOOGLE_PLAY`, `APP_STORE`).
- Menyediakan endpoint CRUD subscription serta tampilan tabel, search, filter, pagination, dan modal form di CMS dengan standar yang sama seperti fitur list lain (FAQ/Users).
- Model `Subscription` dan enum `SubscriptionSource` ternyata sudah ada di `bofitxp-be/prisma/schema.prisma`, sehingga tidak ada perubahan skema database.

Perubahan yang sudah dibuat:

**Backend (`bofitxp-be`):**
- `src/validation/subscription.validation.ts` (baru):
  - `subscriptionCreateSchema`: `userId` wajib ObjectId 24 hex, `source` oneOf enum dengan default `ADMIN_GRANT`, `startsAt` opsional (tanggal valid), `expiresAt` wajib tanggal valid.
  - `subscriptionUpdateSchema`: semua field opsional tanpa default (mencegah `source` terisi ulang `ADMIN_GRANT` saat PATCH parsial — dicek lewat uji perilaku Yup `.partial()`).
  - `subscriptionParamsSchema`: validasi `:id` sebagai ObjectId.
- `src/services/subscription.service.ts` (baru, `SubscriptionService`):
  - `getAll`: `page`/`limit` (limit di-clamp 1–100), `search` ke relasi `user` (`fullName`, `username`, `email` case-insensitive), filter `source` dan `status` (`active` = `startsAt <= now` dan `expiresAt > now`; `expired` = `expiresAt <= now`), `orderBy` `expiresAt desc` + `startsAt desc`, `include` `user` terbatas (`id`, `fullName`, `username`, `email`, `avatarUrl`), mengembalikan `{ results, pagination }` memakai tipe `Pagination` dari `utils/response`.
  - `getById`, `create`, `update`, `remove`: create/update memastikan `user` ada di database dan `expiresAt > startsAt`; error bisnis dilempar dengan pesan `"User not found"`, `"Subscription not found"`, atau `"expiresAt must be after startsAt"`.
- `src/controllers/subscription.controller.ts` (diedit):
  - Menambah method `getAll`, `getById`, `create`, `update`, `remove` di controller yang sama dengan `grant` dan `revoke` lama.
  - Sukses memakai `response.pagination` / `response.success`; validasi/error bisnis mengembalikan 400/404 dengan body `{ message, data: null }` agar `getErrorMessage` di axios CMS menampilkan pesan error yang sesuai.
- `src/routes/api.ts` (diedit):
  - Menambah route dengan `authMiddleware` + `aclMiddleware(["ADMIN"])` dan komentar `#swagger`:
    - `GET /subs`
    - `GET /subs/:id`
    - `POST /subs`
    - `PATCH /subs/:id`
    - `DELETE /subs/:id`
  - Endpoint lama `POST /subs/admin/grant/:id` dan `DELETE /subs/admin/revoke/:id` tetap dipertahankan tanpa konflik path.
- `src/tests/subscription.test.ts` (baru): unit test service dengan `jest.mock("../utils/prisma")` untuk pagination/search/filter, default source `ADMIN_GRANT`, penolakan user tidak ditemukan, validasi `expiresAt > startsAt`, update tidak ditemukan, dan delete.

**CMS (`bofitxp-cms`):**
- `src/types/subscription.type.ts` (baru): tipe `SubscriptionSource`, `SubscriptionUser`, `Subscription`, `SubscriptionQueryParams`, `CreateSubscriptionInput`, `UpdateSubscriptionPayload`.
- `src/libs/yup/subscription.yup.ts` (baru): `subscriptionFormSchema` (termasuk validasi tanggal berakhir harus setelah tanggal mulai) dan tipe `SubscriptionFormValues`.
- `src/features/subscription/subscription.service.ts` (baru): `getAll` (`GET /subs` + `toPaginationMeta`), `getById`, `createSubscription`, `updateSubscription`, `deleteSubscription`.
- `src/features/subscription/useSubscription.ts` (baru): hook TanStack Query dengan `queryKey` `subscriptions`, `keepPreviousData`, mutations create/update/delete dengan invalidate dan toast sukses/error Bahasa Indonesia.
- `src/pages/subscriptions/index.tsx` (baru, `SubscribedUserIndex`):
  - Header `Placeholder title="Subscribed User"` + tombol `+ Tambah Subscription`.
  - `AppInput` search debounce 400 ms (reset ke halaman 1), `AppSelect` filter status (`Semua status`/`Aktif`/`Kedaluwarsa`) dan filter sumber (`Semua sumber`/`Admin Grant`/`Google Play`/`App Store`).
  - `AppTable` dengan kolom User (nama + username), Email, Sumber (badge), Status (badge `Aktif`/`Terjadwal`/`Kedaluwarsa`), Mulai, Berakhir (`formatDate`), dan Action (`AppDropdownMenu`: Ubah, Hapus); `mobileColumns` diisi `["user", "status", "action"]`.
  - Modal `create`/`edit` memakai `SubscriptionForm` dan modal konfirmasi `delete` mengikuti pola `pages/faq/index.tsx`.
- `src/pages/subscriptions/subscriptionForm.tsx` (baru):
  - Pencarian user lewat `userService.getAll` + debounce dan dropdown `AppSelect` (opsi user terpilih selalu dipertahankan di daftar agar label tidak hilang saat pencarian berubah).
  - Dropdown `source`, input tanggal `startsAt` (default hari ini) dan `expiresAt` (default +30 hari); `startsAt` dikirim pukul 00:00:00 lokal dan `expiresAt` pukul 23:59:59 lokal dalam ISO string.
- `src/router.tsx` (diedit): route `/subscribed-users` → `<SubscribedUserIndex />` di bawah `RequireAdmin` + `AppLayout`.
- `src/components/layouts/AppLayout.tsx` (diedit): item `{ label: "Subscribed User", href: "/subscribed-users", icon: Crown }` di grup `Account`.

Bukti utama:
- `bofitxp-be/src/validation/subscription.validation.ts`
- `bofitxp-be/src/services/subscription.service.ts`
- `bofitxp-be/src/controllers/subscription.controller.ts`
- `bofitxp-be/src/routes/api.ts`
- `bofitxp-be/src/tests/subscription.test.ts`
- `bofitxp-cms/src/features/subscription/subscription.service.ts`
- `bofitxp-cms/src/features/subscription/useSubscription.ts`
- `bofitxp-cms/src/pages/subscriptions/index.tsx`
- `bofitxp-cms/src/pages/subscriptions/subscriptionForm.tsx`
- `bofitxp-cms/src/router.tsx`
- `bofitxp-cms/src/components/layouts/AppLayout.tsx`

Verifikasi:
- `npx tsc --noEmit --pretty false` di `bofitxp-be`: exit 0, tanpa error TypeScript.
- `npx jest --config ./jest.config.ts src/tests/subscription.test.ts` di `bofitxp-be`: 1 suite / 6 test passed.
- `npx jest --config ./jest.config.ts src/tests/swagger-docs.test.ts` di `bofitxp-be`: 17 test passed.
- `npm run build` (`tsc -b && vite build`) di `bofitxp-cms`: berhasil tanpa error.
- Pengujian runtime end-to-end di browser CMS terhadap database MongoDB aktual belum dijalankan dan perlu diverifikasi manual (list, search, filter status/sumber, pagination, tambah/ubah/hapus subscription, serta efek ke status Pro di aplikasi).
