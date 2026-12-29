# Daftar Fitur & Arsitektur BofitXP

Dokumen ini merangkum semua fitur yang telah dikembangkan serta arsitektur sistem dari proyek BofitXP, mencakup tiga sub-proyek: **Backend (bofitxp-be)**, **Frontend Mobile (bofitxp-fe)**, dan **CMS Admin (bofitxp-cms)**.

---

## 1. Arsitektur Sistem (High-Level)

BofitXP mengadopsi arsitektur **client-server** dengan tiga lapisan utama:

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                             │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │  Mobile App  │  │   CMS Web    │  │   (Admin Web)   │  │
│  │ (Expo/React  │  │  (React/Vite)│  │                 │  │
│  │  Native)     │  │              │  │                 │  │
│  └──────┬───────┘  └──────┬───────┘  └─────────────────┘  │
│         │                 │                                 │
│         │ REST API + JWT  │                                 │
│         └─────────────────┴─────────────────────────────────┘
│                         ▼                                   │
└─────────────────────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    SERVER LAYER (bofitxp-be)                │
│  Express.js + TypeScript + Prisma ORM + MongoDB             │
│  Routes → Controllers → Services → Database                 │
│  Middleware: Auth, ACL, OTP Rate Limit, Upload              │
│  External: Cloudinary (avatar), Swagger (docs)              │
└─────────────────────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATA LAYER                               │
│  MongoDB (via Prisma ORM)                                   │
│  Collections: Users, UserSession, CustomRoutineExercise,    │
│             Quests, UserQuest, AiCoachSession,              │
│             AiCoachMessage, AiCoachReminder                 │
└─────────────────────────────────────────────────────────────┘
```

### Alur Data Utama

1. **Client** mengirim request REST API ke backend dengan header `Authorization: Bearer <JWT>`
2. **Auth Middleware** memverifikasi JWT token dan cek session di database (`UserSession`)
3. **ACL Middleware** memverifikasi role (`ADMIN` / `MEMBER`) sebelum melanjutkan ke controller
4. **Controller** menerima request, memanggil **Service** untuk logika bisnis
5. **Service** berinteraksi dengan database melalui **Prisma Client**
6. Response dikembalikan ke client dalam format JSON

---

## 2. Backend Arsitektur (bofitxp-be)

### Struktur Folder

```
bofitxp-be/src/
├── app.ts              # Express app entry, middleware global (CORS, bodyParser, pino)
├── index.ts            # Server entry point
├── server.ts           # HTTP server config
├── setup.ts            # Inisialisasi awal aplikasi
├── routes/
│   └── api.ts          # Semua route API dengan Swagger docs inline
├── controllers/        # Layer handler request/response
│   ├── auth.controller.ts
│   ├── user.controller.ts
│   ├── userQuest.controller.ts
│   ├── customRoutineExercise.controller.ts
│   ├── aiCoach.controller.ts
│   └── upload.controller.ts
├── services/           # Layer logika bisnis
│   ├── auth.service.ts
│   ├── user.service.ts
│   ├── userQuest.service.ts
│   ├── customRoutineExercise.service.ts
│   ├── aiCoach.service.ts
│   ├── mailer.service.ts
│   └── cloudinary.ts
├── middlewares/        # Layer middleware
│   ├── auth.middleware.ts      # Verifikasi JWT + session
│   ├── acl.middleware.ts       # Role-based access control
│   ├── otpRateLimit.middleware # Rate limit pengiriman OTP
│   └── upload.middleware       # Validasi file upload
├── utils/              # Utilitas (JWT, Prisma, encryption, response, etc.)
├── types/              # TypeScript type definitions
├── tests/              # Unit/integration tests
├── validation/         # Skema validasi request
├── jobs/               # Background jobs (AI Coach reminder, TTL index)
├── docs/               # Swagger route & output
└── prisma/             # Skema database (schema.prisma)
```

### Alur Autentikasi Backend

1. User login → `auth.controller.login` → menghasilkan JWT yang berisi `userId`, `sessionId`, `role`
2. JWT disimpan di client (SecureStore untuk mobile, cookie/localStorage untuk CMS)
3. Setiap request ke route terlindungi melewati `auth.middleware`:
   - Ekstrak token dari header `Authorization: Bearer <token>`
   - Decode JWT, cek keberadaan `sessionId`
   - Query `UserSession` di MongoDB: session harus aktif (`isRevoked: false`, `expiresAt` belum lewat)
   - Jika valid, lanjut ke handler berikutnya
4. `acl.middleware` memfilter role sebelum eksekusi controller

### Keamanan

- **JWT Authentication** — Token berisi `role` untuk otorisasi
- **Role-Based Access Control (ACL)** — Role `ADMIN` dan `MEMBER`
- **OTP Rate Limit Middleware** — Mencegah spam pengiriman OTP
- **Upload Middleware** — Validasi file upload avatar (maks 5 MB, format jpg/png/webp)
- **Device Session Tracking** — Pelacak sesi per device (deviceId, deviceName, OS, dll.)
- **Cloudinary** — Penyimpanan avatar gambar

---

## 3. Frontend Mobile Arsitektur (bofitxp-fe)

### Struktur Folder

```
bofitxp-fe/src/
├── app/                    # Expo Router (file-based routing)
│   ├── _layout.tsx         # Root layout (AuthProvider, Theme, QueryClient, Toast)
│   ├── index.tsx           # Redirect berdasarkan status auth
│   ├── public/             # Layar publik (login, register, activation)
│   ├── private/            # Layar prival (memerlukan auth)
│   │   ├── _layout.tsx     # Tab navigator (Home, Quests, Exercise, AI Coach, Account)
│   │   ├── (tabs)/         # 5 layar tab utama
│   │   ├── home.tsx        # Halaman beranda (XP, level, streak, quest)
│   │   ├── ai-coach.tsx    # Chat AI Coach
│   │   └── account.tsx     # Profil & pengaturan
├── components/             # Komponen UI yang dapat digunakan kembali
├── context/                # React Context (Auth, Toast, GlobalState)
├── hooks/                  # Custom React hooks (useAuth, useTranslation, useFinishedQuest, etc.)
├── i18n.ts                 # Konfigurasi i18next (EN/ID)
├── locales/                # File terjemahan (en/, id/)
├── services/               # Service layer untuk panggilan API
├── types/                  # TypeScript interfaces
└── constants/              # Konstanta (theme, URLs, env)
```

### State Management

- **AuthContext** — Manajemen sesi login, token JWT, data user (`authUser`), menyimpan token ke `expo-secure-store`
- **TanStack Query (`@tanstack/react-query`)** — Manajemen server state (quest, user data, caching)
- **GlobalStateContext** — State global aplikasi
- **i18next** — Internasionalisasi bahasa (English / Bahasa Indonesia), preferensi disimpan di SecureStore (`app_language`)

### Navigasi

- **Expo Router** — File-based routing dengan stack navigator
- Bottom tab navigator untuk 5 layar utama privat
- Stack navigator untuk layar publik dan navigasi antar layar

### Arsitektur Komponen

- Komponen UI terpisah (app-input, app-gradient-btn, app-modal, app-toast, QuestCard, BmiModal, ai-coach-bubble, ai-coach-floating-widget, animated-icon)
- Semua layar menggunakan `useTranslation()` untuk teks multi-bahasa

---

## 4. CMS Admin Arsitektur (bofitxp-cms)

### Struktur Folder

```
bofitxp-cms/src/
├── main.tsx                # Entry point React
├── App.tsx / router        # React Router navigasi
├── pages/                  # Halaman (Login, Register, Activation, Users)
├── components/             # Komponen UI (shadcn/ui + custom)
│   ├── ui/                 # Komponen dasar shadcn/ui (button, input, card, dialog, table, modal)
│   ├── layouts/            # AppLayout (sidebar, theme toggle)
│   └── ...
├── features/               # Fitur bisnis (auth, user, faq, subscription)
│   ├── auth/               # auth.service.ts, useAuth.ts
│   ├── user/               # user.service.ts, useUser.ts
│   ├── faq/                # faq.service.ts, useFaq.ts
│   └── subscription/       # subscription.service.ts, useSubscription.ts
├── guards/                 # Route guards (GuestOnly, RequireAdmin)
├── libs/                   # Utilitas (axios, yup validation, bmi, format)
└── index.css               # Tailwind CSS
```

### Route Guards

- **GuestOnly** — Halaman hanya bisa diakses oleh pengguna yang belum login (login, register)
- **RequireAdmin** — Halaman hanya bisa diakses oleh admin yang sudah login

### State & API

- **React Router** — Navigasi client-side
- **Axios** — HTTP client untuk komunikasi ke backend API
- **shadcn/ui** — Komponen UI berbasis Tailwind CSS

---

## 5. Database Arsitektur (Prisma / MongoDB)

### Model Data

| Model                     | Deskripsi                                                                                                                | Relasi Utama                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| **Users**                 | Profil pengguna (nama, email, password, gender, usia, berat, tinggi, BMI, level, streak, XP, avatar, target_final, role) | 1:N UserSession, UserQuest, AiCoachSession, AiCoachReminder, Subscription; 1:1 CustomRoutineExercise |
| **UserSession**           | Sesi perangkat pengguna (deviceId, deviceName, OS, isRevoked, expiresAt)                                                 | N:1 Users                                                                              |
| **Subscription**          | Riwayat & status subscription Pro user (source, startsAt, expiresAt; index userId + expiresAt)                         | N:1 Users                                                                              |
| **CustomRoutineExercise** | Rutin latihan custom per user (nama, daftar exercise, completedAt)                                                       | 1:1 Users                                                                              |
| **Quests**                | Definisi quest (jenis, kategori, kesulitan, XP reward)                                                                   | 1:N UserQuest                                                                          |
| **UserQuest**             | Hubungan user dengan quest + status selesai                                                                              | N:1 Users, N:1 Quests                                                                  |
| **AiCoachSession**        | Sesi percakapan AI Coach                                                                                                 | 1:N AiCoachMessage, AiCoachReminder; N:1 Users                                         |
| **AiCoachMessage**        | Pesan dalam sesi AI Coach (user / AI)                                                                                    | N:1 AiCoachSession                                                                     |
| **AiCoachReminder**       | Reminder otomatis AI Coach (missed_quest, streak_warning, dll.)                                                          | N:1 Users, N:1 AiCoachSession                                                          |

### Enums

- **Role**: ADMIN, MEMBER
- **Gender**: pria, wanita
- **TargetFinal**: weight_loss, muscle_gain, maintain_fitness, endurance
- **QuestType**: cardio, lifting, thinking, meditating, unknown
- **QuestCategory**: daily, weekly, special, unknown
- **Difficulty**: easy, medium, hard
- **AiCoachSessionStatus**: ACTIVE, CLOSED
- **AiCoachMessageSender**: USER, AI
- **AiCoachReminderType**: missed_quest, streak_warning, motivation, wellness_checkin
- **AiCoachReminderStatus**: PENDING, SENT, READ, DISMISSED
- **SubscriptionSource**: ADMIN_GRANT, GOOGLE_PLAY, APP_STORE

### Diagram Arsitektur Database

File gambar tersedia di: `uml/db-architecture.png`

### Diagram Alur Serverless

File gambar tersedia di: `uml/serverless-flow.png`

---

## 6. Fitur Frontend Mobile (bofitxp-fe)

### Layar Publik (Public)

| Layar              | Deskripsi                                        |
| ------------------ | ------------------------------------------------ |
| `/` (Splash/Index) | Redirect berdasarkan status auth                 |
| `/login`           | Login dengan email & password                    |
| `/register`        | Registrasi akun baru                             |
| `/activation`      | Aktivasi akun dengan kode yang dikirim via email |

### Layar Privat (Private / Tabs)

Navigasi bottom tab dengan 5 layar utama:

| Layar        | Deskripsi                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Home**     | Tampilan total XP, level, progress bar harian, streak, tombol generate quest, akses AI coach, toggle dark/light mode, notifikasi bel |
| **Quests**   | Daftar quest per kategori (daily/weekly/special) dengan tab animasi, tombol generate AI quest, QuestCard, empty state                |
| **Exercise** | Katalog latihan dengan filter kategori & target otot, custom routine builder, saved routines, AI reward per latihan                  |
| **AI Coach** | Chat dengan AI coach, typewriter effect, message bubble, template pesan cepat, sesi percakapan                                       |
| **Account**  | Profil pengguna, edit informasi, verifikasi OTP, ganti email, ganti password, upload avatar, ganti bahasa                            |

### Fitur Utama

#### Autentikasi & Sesi

- Login / Register dengan validasi formulir
- Aktivasi akun via kode OTP
- Resend kode aktivasi
- Auto-redirect jika sudah login / belum login
- `useAuth` dengan fallback aman jika digunakan di luar `AuthProvider` (mencegah crash saat render route)

#### Manajemen Profil

- Edit informasi pribadi (nama, gender, target final, usia)
- Ganti password dengan verifikasi OTP
- Ganti email dengan konfirmasi OTP
- Upload avatar profil ke Cloudinary dengan indikator loading
- Pengaturan tema (dark/light mode)
- **Ganti bahasa** English / Bahasa Indonesia secara langsung tanpa reload (simpan ke SecureStore)

#### Quest & Latihan

- Generate quest harian, mingguan, dan spesial melalui AI
- Tandai quest sebagai selesai
- Lihat daftar quest per kategori
- Buat custom routine exercise lewat modal pemilih latihan (filter kategori & target otot, pilih multi-latihan, atur set/repetisi/berat tiap latihan)
- Simpan rutinitas latihan kustom dengan konfirmasi toast
- Tandai satu routine sebagai daily routine aktif

#### Streak

- Tampilan streak (hari berturut-turut) di layar Home dengan ikon api
- Streak diperbarui otomatis saat menyelesaikan quest (`useFinishedQuest`)
- Data streak tersimpan di backend (field `streak` pada model Users)
- Streak ditampilkan bersama total XP dan level di header Home

#### AI Coach

- Buat sesi percakapan AI coach
- Kirim dan terima pesan dengan typewriter animation
- Lihat history chat per sesi
- Template pesan cepat untuk interaksi awal

#### Internasionalisasi (i18n)

- Dukungan bahasa: **English** dan **Bahasa Indonesia**
- Penyimpanan preferensi bahasa via `expo-secure-store` (`app_language`)
- Perubahan bahasa berlaku seketika tanpa restart app
- Semua layar dan komponen menggunakan `useTranslation()` hook

### Komponen UI yang Dibangun

| Komponen                                       | Deskripsi                                    |
| ---------------------------------------------- | -------------------------------------------- |
| `app-input`                                    | Input dengan tombol show/hide password       |
| `app-gradient-btn`                             | Tombol gradien primer                        |
| `app-modal`                                    | Modal generic dengan SAVE/CANCEL override    |
| `app-toast`                                    | Notifikasi toast sukses/error                |
| `app-activation-code-card`                     | Kartu input kode aktivasi                    |
| `QuestCard`                                    | Kartu quest dengan data dinamis dari backend |
| `BmiModal` & `BmiClassificationCard`           | Kalkulator dan klasifikasi BMI               |
| `ai-coach-bubble` & `ai-coach-floating-widget` | Widget AI coach melayang                     |
| `animated-icon`                                | Ikon animasi interaktif                      |

---

## 7. Fitur CMS Admin (bofitxp-cms)

### Halaman

| Halaman       | Deskripsi                           |
| ------------- | ----------------------------------- |
| `/login`      | Login admin dengan email & password |
| `/register`   | Registrasi admin baru               |
| `/activation` | Aktivasi akun admin                 |
| `/users`      | Manajemen pengguna (placeholder)    |
| `/subscribed-users` | Tracking & CRUD subscription user (Subscribed User) |

### Fitur

- Autentikasi admin (login/register/activation)
- Guard `GuestOnly` — halaman hanya untuk tamu (belum login)
- Guard `RequireAdmin` — halaman hanya untuk admin
- Theme toggle (dark/light mode)
- Layout responsif dengan sidebar
- Komponen UI shadcn/ui (button, input, card, dialog, table, modal, dll.)
- Integrasi axios untuk komunikasi ke backend API
- Halaman **Subscribed User** (`/subscribed-users`): daftar subscription dengan tabel, search debounce, filter status/sumber, server-side pagination, dan modal tambah/ubah/hapus

---

## 8. Backend API (bofitxp-be)

### Autentikasi & Akun

| Endpoint                  | Method | Deskripsi                               | Akses          |
| ------------------------- | ------ | --------------------------------------- | -------------- |
| `/auth/register`          | POST   | Registrasi akun baru                    | Publik         |
| `/auth/login`             | POST   | Login pengguna, mendapatkan JWT token   | Publik         |
| `/admin/auth/login`       | POST   | Login admin (CMS)                       | Publik         |
| `/auth/heartbeat`         | POST   | Refresh state React (keep-alive)        | Terautentikasi |
| `/auth/activation`        | POST   | Aktivasi akun dengan kode aktivasi      | Publik         |
| `/auth/resend-activation` | POST   | Kirim ulang kode aktivasi ke email      | Publik         |
| `/auth/me`                | GET    | Ambil profil pengguna yang sedang login | Terautentikasi |

### Manajemen Pengguna

| Endpoint                             | Method | Deskripsi                             | Akses          |
| ------------------------------------ | ------ | ------------------------------------- | -------------- |
| `/user`                              | GET    | Lihat semua pengguna                  | Admin          |
| `/user`                              | POST   | Buat pengguna baru (via CMS admin)    | Admin          |
| `/user/:id`                          | PATCH  | Update pengguna berdasarkan ID        | Admin          |
| `/user/:id`                          | DELETE | Hapus pengguna berdasarkan ID         | Admin          |
| `/user-update`                       | PATCH  | Update profil sendiri                 | Member / Admin |
| `/user/change-password`              | PATCH  | Ubah password sendiri                 | Member / Admin |
| `/user/request-email-change`         | POST   | Minta OTP untuk perubahan email       | Member / Admin |
| `/user/confirm-email-change`         | POST   | Konfirmasi perubahan email dengan OTP | Member / Admin |
| `/user/send-otp-confirmation-code`   | POST   | Kirim kode OTP konfirmasi             | Member / Admin |
| `/user/resend-otp-confirmation-code` | POST   | Kirim ulang kode OTP                  | Member / Admin |
| `/user/upload-avatar`                | POST   | Upload avatar profil ke Cloudinary    | Member / Admin |

### Quest System

| Endpoint                             | Method | Deskripsi                                       | Akses          |
| ------------------------------------ | ------ | ----------------------------------------------- | -------------- |
| `/user-quests/generate`              | POST   | Generate quest (daily/weekly/special) dengan AI | Member / Admin |
| `/user-quests`                       | GET    | Ambil daftar quest pengguna per kategori        | Member / Admin |
| `/user-quests/:userQuestId/:questId` | PATCH  | Tandai quest sebagai selesai                    | Member / Admin |

### Custom Routine Exercise

| Endpoint                            | Method | Deskripsi                               | Akses          |
| ----------------------------------- | ------ | --------------------------------------- | -------------- |
| `/custom-routine-exercise`          | GET    | Ambil atau buat custom routine exercise | Member / Admin |
| `/custom-routine-exercise`          | PATCH  | Update nama dan daftar exercise         | Member / Admin |
| `/custom-routine-exercise`          | DELETE | Hapus custom routine exercise           | Member / Admin |
| `/custom-routine-exercise/complete` | PATCH  | Tandai custom routine selesai           | Member / Admin |
| `/custom-routine-exercise/reopen`   | PATCH  | Buka kembali custom routine             | Member / Admin |

### AI Coach

| Endpoint                                 | Method | Deskripsi                           | Akses          |
| ---------------------------------------- | ------ | ----------------------------------- | -------------- |
| `/ai-coach/sessions`                     | POST   | Buat sesi AI coach baru             | Member / Admin |
| `/ai-coach/sessions`                     | GET    | Lihat semua sesi AI coach           | Member / Admin |
| `/ai-coach/sessions/:sessionId/messages` | POST   | Kirim pesan ke AI coach             | Member / Admin |
| `/ai-coach/sessions/:sessionId/messages` | GET    | Ambri history chat sesi             | Member / Admin |
| `/ai-coach/reminders/process`            | POST   | Jalankan reminder otomatis AI coach | Member / Admin |

### Subscription & Pro Plan

| Endpoint                      | Method | Deskripsi                                                              | Akses |
| ----------------------------- | ------ | ---------------------------------------------------------------------- | ----- |
| `/subs`                       | GET    | List subscription (search user, filter `source` & `status`, pagination) | Admin |
| `/subs`                       | POST   | Buat subscription (`userId`, `source`, `startsAt`, `expiresAt`)         | Admin |
| `/subs/:id`                   | GET    | Ambil detail subscription berdasarkan ID                                | Admin |
| `/subs/:id`                   | PATCH  | Update subscription berdasarkan ID                                      | Admin |
| `/subs/:id`                   | DELETE | Hapus record subscription berdasarkan ID                                | Admin |
| `/subs/admin/grant/:id`        | POST   | Grant Pro `ADMIN_GRANT` ke user `:id` (`userId`) selama `days` hari     | Admin |
| `/subs/admin/revoke/:id`       | DELETE | Cabut Pro `ADMIN_GRANT` aktif milik user `:id` (`userId`)               | Admin |

---

## 9. Teknologi & Stack

| Sub-proyek          | Stack Teknologi                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| **Backend**         | Node.js, Express, TypeScript, Prisma ORM, MongoDB, Cloudinary, JWT, Swagger                    |
| **Frontend Mobile** | React Native, Expo, Expo Router, TypeScript, i18next, expo-secure-store, Axios, TanStack Query |
| **CMS Admin**       | React, Vite, TypeScript, Tailwind CSS, shadcn/ui, React Router, Axios                          |

---

## 10. Status Pengembangan

Semua fitur di atas telah diimplementasikan dan teruji. Backend, frontend mobile, dan CMS admin terhubung melalui REST API dengan autentikasi JWT. Dokumentasi API tersedia melalui Swagger di endpoint backend.

**Catatan:** Proactive AI Coach (Fase 1-4) diimplementasikan: registrasi token device + preferensi notifikasi, push sender/receipt job, nudge engine (katalog/kode+params, batas/cooldown/backoff/relevansi), deep link + priming izin + settings, coach bubble in-app (idle/attention/expanded) + event tracking. Fase 5: metrik via `bofitxp-be/src/scripts/nudge-metrics.ts` dan QA checklist `docs/ai-context/NUDGE_QA.md`. Migrasi dedupeKey: lihat `docs/ai-context/TODO.md`.

Dokumen ini berada di: `docs/feature.md`

---

## Workout Logger (Fase A)

Backend menyediakan sesi workout idempotent, riwayat, detail, penghapusan, performa terakhir, serta progres exercise dan personal record.

- XP workout: `25 + 10 × jumlah latihan + floor(totalVolumeKg / 1000)`, dibatasi 150 XP per sesi dan 300 XP per hari.
- PR: `MAX_WEIGHT`, `MAX_E1RM`, dan `MAX_VOLUME` hanya dihitung dari set completed.
- Hapus sesi tidak mengurangi XP/streak yang sudah diberikan; PR dihitung ulang dari sesi tersisa.
- Frontend menyimpan draft sesi aktif di AsyncStorage dan menyediakan layar sesi aktif, ringkasan, riwayat, dan detail sesi.
- Library native baru: `@react-native-async-storage/async-storage` dan `react-native-svg`.

## Streak Expansion (Fase B)

- Streak dihitung oleh satu service server untuk quest maupun workout.
- Hari aktif memakai timezone IANA pengguna dan format `YYYY-MM-DD`.
- Streak mendukung longest streak, streak freeze, milestone XP, effective streak, dan tanggal aktif 28 hari.
- `GET /streak` mengembalikan status efektif, `todayDone`, dan `atRisk`.
- AI Coach reminder job memproses tipe `streak_warning` menggunakan status at-risk yang sama.

## Custom Routine Exercise Picker (UI)

Modal pemilih latihan untuk membuat custom routine di layar Exercise:

- Filter kategori (dengan/tanpa alat) dan target otot; daftar exercise multi-pilih dengan indikator pilihan serta hitungan latihan terpilih.
- Tiap latihan terpilih menampilkan input **Set / Repetisi / Berat** (default dari `defaultSets` dan angka pada `defaultReps`, berat awal 0). Nilai di-clamp saat simpan.
- Aksi simpan membuat routine baru dengan `RoutineExercise[]` (`exerciseId`, `sets`, `reps`, `weightKg`), menyimpannya ke SecureStore, menandainya sebagai daily routine aktif, dan menampilkan toast konfirmasi.
- Data lama yang tersimpan sebagai `string[]` dimigrasikan otomatis ke format target saat dibaca.
- Backdrop absolute-fill (bukan Pressable bersarang) agar tombol Simpan dan baris latihan selalu menerima press.
- Styling mengikuti `docs/ui.prompt.md`: padding konsisten, chip/baris terpilih memakai border violet, hanya satu tombol violet solid (Simpan) dengan teks `onPrimary`, tanpa gradient/glow/emoji.
- Hidrasi routine dari SecureStore memakai merge by id agar routine baru tidak tertimpa saat proses baca storage belum selesai.

## Daily Routine → Active Workout (frontend)

- Home tidak lagi memakai `ListTodayQuests`; XP berasal dari workout session server-side (`createSession`), bukan sinkronisasi manual `PATCH /user-update`.
- Satu tombol **Mulai Daily Routine** di tab Exercise membangun draft dari custom routine aktif (memakai target set/repetisi/berat) lalu membuka layar active workout; tombol menjadi **Lanjutkan** bila draft masih ada.
- Layar active workout tidak memiliki halaman start/empty maupun tambah-exercise. Draft disimpan di AsyncStorage (`bofitxp_active_workout`).
- Aksi **Buang** menghapus draft dan langsung kembali ke tab Exercise (`router.replace("/private/(tabs)/exercise")`). Selesai workout mengirim sesi lalu membuka layar summary.
- `useActiveWorkout.start()` membuat sejumlah set sesuai target routine; fallback performa terakhir hanya dipakai jika nilai belum diisi.

## Riwayat Latihan Inline

- Tab **Riwayat** di layar Exercise langsung menampilkan daftar sesi (`useWorkoutHistory`) tanpa tombol perantara: state loading, empty (`workout.historyEmpty`), baris tanggal + ringkasan (exercise, durasi, volume, XP) yang menuju detail sesi, dan tombol **Muat lebih banyak** (`common.loadMore`) untuk pagination.
- Route `/private/workout/history` masih tersedia tetapi tidak lagi ditautkan dari UI.

## Subscription Tracking (Subscribed User) & CRUD Subscription

Fitur CMS untuk melacak dan mengelola subscription Pro user berdasarkan model `Subscription` (`source`: `ADMIN_GRANT` | `GOOGLE_PLAY` | `APP_STORE`, `startsAt`, `expiresAt`).

- **Sidebar & Route**: item **Subscribed User** (icon `Crown`) di grup `Account` sidebar CMS mengarah ke `/subscribed-users` (dilindungi guard `RequireAdmin`).
- **Backend**:
  - Endpoint CRUD `/subs` (`GET /subs`, `GET /subs/:id`, `POST /subs`, `PATCH /subs/:id`, `DELETE /subs/:id`) di `subscription.controller.ts` + `subscription.service.ts` + `subscription.validation.ts`, semuanya hanya untuk role `ADMIN`.
  - `GET /subs` mendukung pagination (`page`, `limit`), pencarian nama/username/email user (`search`), filter `source`, dan filter `status` (`active`/`expired`), dengan response standar `{ results, pagination }` dan relasi `user` (`id`, `fullName`, `username`, `email`, `avatarUrl`).
  - Validasi bisnis: user harus ada, `expiresAt` harus setelah `startsAt`; `create` default `source` adalah `ADMIN_GRANT`. Endpoint lama grant/revoke (`POST /subs/admin/grant/:id`, `DELETE /subs/admin/revoke/:id`) tetap tersedia untuk halaman Users.
- **CMS UI**:
  - `src/pages/subscriptions/index.tsx` memakai `AppTable`, debounce search, dropdown filter status (`Semua status`/`Aktif`/`Kedaluwarsa`) dan sumber (`Semua sumber`/`Admin Grant`/`Google Play`/`App Store`), badge status (`Aktif`, `Terjadwal`, `Kedaluwarsa`), serta modal tambah/ubah/hapus.
  - `src/pages/subscriptions/subscriptionForm.tsx` menyediakan dropdown user dengan pencarian server-side, pilihan sumber, dan input tanggal mulai/berakhir dengan validasi Yup (`src/libs/yup/subscription.yup.ts`).
  - State server dikelola lewat `useSubscription` (`src/features/subscription/useSubscription.ts`) dan service API (`subscription.service.ts`).
- **Verifikasi**: `tsc --noEmit` backend lolos, unit test `subscription.test.ts` (6 test) dan `swagger-docs.test.ts` (17 test) lolos, `npm run build` CMS berhasil; pengujian UI end-to-end di browser terhadap database aktual tetap disarankan.
