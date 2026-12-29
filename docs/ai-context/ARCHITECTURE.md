# ARCHITECTURE.md

Dibuat dan diperbarui berdasarkan audit source code dan verifikasi status fitur hingga 2026-12-29.

## 1. Arsitektur umum

Proyek ini adalah monorepo dengan tiga aplikasi terpisah:

- `bofitxp-fe`: mobile app berbasis Expo/React Native
- `bofitxp-be`: API backend berbasis Express + TypeScript
- `bofitxp-cms`: CMS web berbasis Vite/React + TypeScript

Komunikasi antar layer utama adalah:

- frontend menyimpan JWT di `expo-secure-store`
- frontend memanggil API backend melalui endpoint REST
- backend memvalidasi token di middleware auth
- backend memakai Prisma untuk akses database MongoDB
- quest completion event diproses di backend lalu dikirim kembali ke frontend sebagai payload event untuk toast

## 2. Frontend

Bukti dari source code:

- `bofitxp-fe/src/app/_layout.tsx` menyiapkan provider global:
  - `AuthProvider`
  - `QueryClientProvider`
  - toast manager
  - stack navigator `Stack`
- `bofitxp-fe/src/context/AuthContext.tsx` menangani token, login, logout, dan expiry token
- `bofitxp-fe/src/hooks/use-finished-quest.ts` menangani completion quest dan memanggil custom toast
- `bofitxp-fe/src/components/CustomToastManager.tsx` menampilkan toast berdasarkan `type` dan message

Arsitektur frontend yang terlihat:

- state auth global via context
- state app global via provider custom
- data fetching/cache via React Query
- navigasi file-based via Expo Router
- feedback event global via toast provider

### 2.1 CMS (`bofitxp-cms`) — auth dan deviceInfo

CMS adalah aplikasi web untuk administrasi. Bukti dari source code:

- `bofitxp-cms/src/helpers/deviceInfo.ts`: menghasilkan `TDeviceInfo` menggunakan `ua-parser-js`. `deviceId` di-generate dengan `crypto.randomUUID()` dan disimpan di `localStorage` (web tidak punya unique ID hardware bawaan). Field lain diisi dari hasil parsing user agent (browser, OS, device) serta environment variable Vite (`VITE_APP_VERSION`, `VITE_BUILD_NUMBER`).
- `bofitxp-cms/src/types/user.type.ts`: mendefinisikan `TDeviceInfo` yang digunakan oleh helper deviceInfo.
- `bofitxp-cms/src/features/auth/useAuth.ts`: menangani autentikasi CMS (login, token, sesi).
- `bofitxp-cms/src/libs/axios.ts`: instance axios untuk komunikasi CMS ke backend.
- `bofitxp-cms/src/pages/Login.tsx`: halaman login CMS.

CMS mengirim `deviceInfo` bersama payload login ke backend (`POST /auth/login` atau `POST /admin/auth/login`), dan backend menyimpan data device ke model `UserSession` yang sama seperti mobile.

### 2.2 Frontend workout & custom routine flow

Alur latihan harian tidak lagi memakai `ListTodayQuests`; sumber XP murni dari workout session yang dihitung server-side.

1. Custom routine disimpan lokal di SecureStore (`bofitxp_custom_routines`) dengan tipe `RoutineExercise[]` (`exerciseId`, `sets`, `reps`, `weightKg`); routine yang aktif ditunjuk lewat `bofitxp_active_custom_daily_routine`. Keduanya dikelola `bofitxp-fe/src/utils/custom-routine.ts`, termasuk migrasi otomatis data lama `string[]` saat dibaca.
2. Tab Routine di layar Exercise menandai satu routine sebagai daily routine aktif; target set/repetisi/berat ditentukan saat routine dibuat lewat `CustomRoutineExercisePicker`.
3. Tombol `Mulai Daily Routine` di tab Exercise membangun `initialEntries` dari target routine lalu memanggil `useActiveWorkout.start(...)`, yang menulis draft ke AsyncStorage (`bofitxp_active_workout`) sebelum navigasi.
4. Layar `/private/workout/active` hanya menampilkan draft (tidak ada halaman start/empty atau tambah-exercise). Discard menghapus draft dan kembali ke tab Exercise; finish mengirim `createSession` lalu ke layar summary. Halaman start workout lama sudah dihapus.
5. Tab Riwayat di layar Exercise membaca `useWorkoutHistory` dan merender daftar sesi secara inline (baris ke detail + load more). Route `/private/workout/history` masih ada tetapi tidak lagi ditautkan dari UI.

Bukti utama:

- `bofitxp-fe/src/utils/custom-routine.ts`
- `bofitxp-fe/src/hooks/use-active-workout.ts`
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx`
- `bofitxp-fe/src/app/private/workout/active.tsx`
- `bofitxp-fe/src/components/CustomRoutineExercisePicker.tsx`
- `bofitxp-fe/src/components/Exercise/Routine.tsx`

### 2.3 CMS Subscribed User & tracking subscription

CMS memiliki halaman khusus **Subscribed User** (`/subscribed-users`) untuk melacak dan mengelola data subscription user:

- Sidebar: item **Subscribed User** (icon `Crown`) di grup `Account` pada `AppNavGroups` di `bofitxp-cms/src/components/layouts/AppLayout.tsx`.
- Route: `/subscribed-users` terdaftar di dalam `RequireAdmin` + `AppLayout` pada `bofitxp-cms/src/router.tsx`.
- Arsitektur mengikuti pola fitur list lain di CMS (seperti FAQ):
  - `src/pages/subscriptions/index.tsx`: `AppTable` dengan server-side pagination (`page`, `limit`), search input dengan debounce 400 ms, filter status (`all`/`active`/`expired`), filter sumber (`all`/`ADMIN_GRANT`/`GOOGLE_PLAY`/`APP_STORE`), badge status (`Aktif`/`Terjadwal`/`Kedaluwarsa`), serta modal create/edit/delete.
  - `src/pages/subscriptions/subscriptionForm.tsx`: form Yup validation, pemilihan user lewat dropdown hasil pencarian `userService.getAll` (`GET /user`), pilihan `source`, serta input tanggal `startsAt` dan `expiresAt`.
  - `src/features/subscription/subscription.service.ts`: pemanggilan REST ke `/subs` (`api.get`/`post`/`patch`/`delete`) dengan `toPaginationMeta` untuk `pagination` response.
  - `src/features/subscription/useSubscription.ts`: TanStack Query (`queryKey` `subscriptions`) dengan `keepPreviousData`, mutation `createSubscription`/`updateSubscription`/`deleteSubscription` dengan invalidate cache dan toast `sonner`.

## 3. Backend

Struktur utama yang terlihat:

- `src/app.ts`: bootstrap Express app
- `src/routes/api.ts`: route utama API
- `src/controllers/*`: handler request
- `src/services/*`: operasi bisnis
- `src/middlewares/auth.middleware.ts`: guard autentikasi
- `src/validation/*`: validasi payload
- `src/utils/*`: helper JWT, Prisma, env, logger, encryption, verification code

Flow umum backend:

1. request masuk ke route
2. controller memanggil service
3. service melakukan validasi bisnis dan akses Prisma
4. response menggunakan format umum `{ message, data }`
5. untuk quest completion, service mengembalikan `event` payload untuk frontend

## 4. Pola controller-service dan clean code

Pemisahan antara controller dan service sudah ada di backend, dan mengikuti pola layered architecture yang umum dalam OOP/clean code:

- `controller` bertugas menangani HTTP request/response, validasi input dasar, dan delegasi ke service
- `service` memuat business logic, orchestration, dan akses data (Prisma)
- model/domain logic tidak dibenamkan di controller agar fungsi lebih fokus, mudah diuji, dan reusable

Bukti dari code:

- `bofitxp-be/src/controllers/auth.controller.ts` hanya memproses `req`/`res` dan memanggil `AuthService`
- `bofitxp-be/src/services/auth.service.ts` menangani login/register/activation logic dan access database
- `bofitxp-be/src/controllers/userQuest.controller.ts` bertindak sebagai adapter HTTP, sementara `UserQuestService` memegang flow generate/finish quest dan reward event

Konsep clean code yang paling tepat untuk pola ini adalah:

- Separation of Concerns (SoC): tiap layer punya tanggung jawab berbeda
- Single Responsibility Principle (SRP): satu class/service fokus pada satu domain behavior
- Layered Architecture: HTTP layer, service layer, data access layer

Dengan kata lain, pendekatan ini bukan hanya "OOP style" semata, tetapi pola desain clean code yang membuat kode lebih mudah dipelihara, diuji, dan dikembangkan secara modular.

## 5. Auth flow

Bukti dari kode:

- route auth register/login/activation/resend activation
- route admin login: `POST /admin/auth/login`
- middleware auth memvalidasi bearer token
- middleware admin (`authAdmin.middleware.ts`): verifikasi JWT tanpa pengecekan session database
- frontend memprioritaskan token dari secure store
- CMS mengirim `deviceInfo` (dari `ua-parser-js` + `localStorage`) bersama payload login

`AuthService.login`:

- mencari user by email
- validasi password
- validasi `deviceInfo.deviceId` (wajib)
- membuat `UserSession` dengan semua field device + `expiresAt` (30 hari)
- generate JWT yang berisi `sessionId`

`auth.middleware.ts`:

- mengecek header `Authorization`
- memastikan format `Bearer <token>`
- verifikasi token dengan `jwt.verify`
- mencocokkan session di database (`isRevoked: false`, `expiresAt > now`)
- menempelkan `user` ke request

## 5. Business domain

Berdasarkan Prisma schema dan service, domain utama adalah:

- user profile, level, streak, xp, BMI, target final
- quest generation and tracking
- gamification progress via `UserQuest`
- challenge events dan combo rewards

Quest generation menggunakan AI dari Groq di `UserQuestService.generateQuestWithAI` untuk menghasilkan quest berdasarkan:

- user BMI
- weight/height
- target final
- level dan xp
- category dan difficulty yang diizinkan

### 5.1 Subscription & Pro plan domain

Status Pro user ditentukan oleh record `Subscription` di MongoDB (bukan field `expireAt` pada `Users`, kecuali untuk tampilan lama di modal detail user):

- Model `Subscription` (`bofitxp-be/prisma/schema.prisma`): `id`, `userId` (relasi N:1 ke `Users`, relasi balik `subscriptions` pada `Users`), `source` (`SubscriptionSource`: `ADMIN_GRANT`, `GOOGLE_PLAY`, `APP_STORE`), `startsAt` (default `now()`), `expiresAt`, index `@@index([userId, expiresAt])`.
- Penentuan plan aktif (`PlanService.getPlan` di `bofitxp-be/src/services/plan.service.ts`): user aktif (Pro) jika memiliki record `Subscription` dengan `startsAt <= now` dan `expiresAt > now`; role `ADMIN` selalu dianggap `pro` tanpa batas `dailyGenerate`.
- Grant/cabut manual dari CMS Users (`PlanService`, via `subscription.controller.ts`):
  - `grantProPlanToUser(userId, days)` membuat record baru dengan `source: ADMIN_GRANT`, mulai dari `expiresAt` terakhir yang masih aktif (stacking) atau `now()`.
  - `revokeGrantedPro(userId)` mengakhiri subscription `ADMIN_GRANT` yang masih aktif dengan mengubah `expiresAt` ke `now()` (soft-revoke, riwayat tetap tersimpan).
- CRUD & list subscription (`SubscriptionService` di `bofitxp-be/src/services/subscription.service.ts`):
  - `getAll` mengembalikan `{ results, pagination }` (`response.pagination`) dengan `include` relasi `user` terbatas (`id`, `fullName`, `username`, `email`, `avatarUrl`); search memakai `user.fullName`/`username`/`email` (`contains` case-insensitive); filter `status=active` (`startsAt <= now`, `expiresAt > now`) dan `status=expired` (`expiresAt <= now`); urutan default `expiresAt desc`, `startsAt desc`.
  - `create`/`update` memvalidasi keberadaan `user` di database dan memastikan `expiresAt > startsAt`; `remove` menghapus record berdasarkan `id` (hard delete khusus admin). Error bisnis dipetakan ke HTTP 400/404 dengan `{ message, data: null }`.
- Endpoint subscription (semua dilindungi `authMiddleware` + `aclMiddleware(["ADMIN"])`):

| Endpoint | Method | Fungsi |
| --- | --- | --- |
| `/subs` | GET | List subscription + search/filter/pagination |
| `/subs` | POST | Buat subscription (`userId`, `source`, `startsAt`, `expiresAt`) |
| `/subs/:id` | GET | Detail satu subscription |
| `/subs/:id` | PATCH | Update sebagian/seluruh field subscription |
| `/subs/:id` | DELETE | Hapus record subscription |
| `/subs/admin/grant/:id` | POST | Grant Pro `ADMIN_GRANT` per user (`:id` = userId, body `{ days }`) |
| `/subs/admin/revoke/:id` | DELETE | Revoke Pro `ADMIN_GRANT` per user (`:id` = userId) |

## 6. Streak/challenge system

Logika yang saat ini sudah diimplementasikan di backend:

- `resolveQuestEvent()` mengecek combo streak berdasarkan quest harian berturut-turut dalam 24 jam
- `finishedQuest()` menghitung event berdasarkan `recentCompletedCount`, difficulty, category, dan level user
- challenge multiplier aktif ketika quest lebih sulit dari level user
- event dikembalikan dalam payload untuk frontend toast

Frontend juga sudah menangkap event tersebut:

- `use-finished-quest.ts` memanggil custom toast saat `result.event.toast` ada
- `CustomToastManager.tsx` menampilkan visual berbeda untuk `success` dan `info`

## 7. Struktur keputusan desain

- Frontend mobile fokus ke UX mobile dan auth persistence (JWT di secure store, deviceInfo dari `react-native-device-info`)
- CMS web fokus ke administrasi, auth dengan deviceInfo dari `ua-parser-js` + `localStorage`
- Backend fokus ke API + business logic + database + email verification, bersama untuk mobile dan CMS
- Database memakai MongoDB, bukan SQL relasional standard
- Validasi request dan auth token ditempatkan di layer yang berbeda
- Feedback event dengan toast dibuat sebagai bagian dari game-loop completion, bukan sekadar notifikasi acak

## 8. Catatan risiko/ketidakpastian

Hal yang masih belum bisa dianggap final tanpa black-box/manual verification:

- apakah semua screen mobile terkoneksi dengan API real
- apakah semua route di FE benar-benar menjalankan flow yang diharapkan
- apakah edge case lainnya (duplikasi quest, expired token, streak reset, challenge threshold) memenuhi kebutuhan produk saat runtime

## 9. Kesimpulan

Arsitektur saat ini sudah cukup matang untuk MVP: mobile frontend, CMS web, backend API, database MongoDB, autentikasi JWT, deviceInfo (mobile via `react-native-device-info`, web via `ua-parser-js`), AI quest generation, dan game logic yang mencakup XP, level, streak, serta challenge event. Status fungsional yang sudah dibuktikan lewat source code dan test terfokus adalah kuat; verifikasi end-to-end UI tetap dibagi ke pengujian black-box pengguna.
