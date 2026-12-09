# TASK: Workout Logger + Perluasan Streak + Weekly Summary (BofitXP)

## 0. Konteks

Monorepo/sub-proyek: `bofitxp-be` (Express + TypeScript + Prisma + MongoDB, alur Routes → Controllers → Services, validasi di `validation/`, test di `tests/`, jobs di `jobs/`), `bofitxp-fe` (Expo Router v4, TanStack Query, axios, i18next EN/ID, `useTheme()`), `bofitxp-cms` (tidak diubah).

Sudah ada: model `Users` (punya field `streak`, XP, level), `Quests`/`UserQuest`, `CustomRoutineExercise` (1:1 dengan Users), `AiCoachReminder` (tipe `streak_warning`), hook FE `useFinishedQuest` yang terkait pembaruan streak. Belum ada: pencatatan sesi latihan, push notification.

Tujuan: (A) sesi latihan aktual dengan riwayat dan PR, (B) perluasan streak yang sudah ada, (C) ringkasan mingguan. Kerjakan berurutan A → B → C.

## 1. Aturan wajib

- Backend: ikuti pola route → controller → service, validasi di folder `validation/` yang ada, dokumentasi Swagger inline di `routes/api.ts`, response lewat util response yang sudah ada. Tambahkan test untuk logika bisnis di `tests/`.
- Frontend: **named exports**, data fetching via **axios** + **TanStack Query** (`useQuery`/`useMutation`, invalidasi query key setelah mutasi), service di `src/services/`, hook di `src/hooks/`, tipe di `src/types/`.
- Semua warna/spacing dari `useTheme()`. Semua teks UI lewat i18n, key ditambah di `locales/en` dan `locales/id` sekaligus. Validasi dekat file yang memakainya.
- Gunakan ulang komponen yang ada (`app-modal`, `app-toast`, `app-gradient-btn`, `app-input`).
- TypeScript strict, tanpa `any`. Jangan ubah perilaku quest/AI coach/auth selain titik integrasi streak yang disebut di bawah.
- Library baru hanya jika perlu, via `npx expo install`, dan sebutkan di ringkasan.
- Draft sesi aktif disimpan di `@react-native-async-storage/async-storage` (bukan SecureStore).

## 2. Langkah awal (JANGAN MENULIS KODE DULU)

Baca dan laporkan temuan singkat:

1. **Implementasi streak sekarang**: di mana field `streak` diubah (service BE atau dipicu FE lewat `useFinishedQuest`)? Bagaimana reset-nya? Apakah ada `lastActiveDate`/semacamnya? Apakah bisa naik dua kali di hari yang sama? Bagaimana `streak_warning` pada `AiCoachReminder` dipicu (cek `jobs/`)?
2. **Katalog latihan**: ada di FE (konstanta/JSON) atau BE? Format `exerciseId`-nya?
3. **XP**: bagaimana XP/level ditambahkan setelah quest selesai (service mana, ada transaksi atau tidak)? Apakah `UserQuest` menyimpan `completedAt`?
4. **Routine**: bentuk data `CustomRoutineExercise` (1 routine per user) dan alur complete/reopen-nya.
5. Apakah Prisma di proyek ini berjalan dengan MongoDB replica set (dibutuhkan untuk `$transaction`)?
   Setelah itu tampilkan rencana: file yang diubah/dibuat, perubahan skema, asumsi, risiko. Tunggu konfirmasiku sebelum lanjut.

## FASE A — Workout Logger

### A1. Backend: skema (Prisma/MongoDB)

Tambahkan (sesuaikan nama dengan konvensi yang ada):

```prisma
type SetLog { setNumber Int  reps Int  weightKg Float  completed Boolean }
type ExerciseEntry { exerciseId String  exerciseName String  order Int  sets SetLog[] }

model WorkoutSession {
  id            String   @id @default(auto()) @map("_id") @db.ObjectId
  userId        String   @db.ObjectId
  user          Users    @relation(fields: [userId], references: [id], onDelete: Cascade)
  clientId      String
  routineId     String?
  startedAt     DateTime
  endedAt       DateTime
  durationSec   Int
  totalVolumeKg Float
  xpEarned      Int
  entries       ExerciseEntry[]
  createdAt     DateTime @default(now())
  @@unique([userId, clientId])
  @@index([userId, endedAt])
}

model PersonalRecord {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  userId      String   @db.ObjectId
  exerciseId  String
  type        String   // MAX_WEIGHT | MAX_E1RM | MAX_VOLUME
  value       Float
  sessionId   String   @db.ObjectId
  achievedAt  DateTime
  @@unique([userId, exerciseId, type])
}
```

Simpan `exerciseName` sebagai snapshot supaya riwayat tetap terbaca kalau katalog berubah.

### A2. Backend: logika & endpoint

- Rumus: `e1RM = weight * (1 + reps/30)`; `volume = Σ reps*weightKg` hanya set `completed`. PR hanya dari set completed dengan reps ≥ 1.
- Validasi: reps int 1–100, berat 0–500 (kelipatan 0.5), minimal 1 set completed, `endedAt > startedAt`, maksimal 30 latihan dan 20 set per latihan.
- XP sesi: tentukan formula sederhana yang konsisten dengan sistem XP yang ada (mis. basis per sesi + bonus per latihan) dengan **cap harian** agar tidak bisa di-farming. Sebutkan formula dan cap di rencana.
- Endpoint (Swagger + ACL Member/Admin):
  - `POST /workouts/sessions` — idempotent per `(userId, clientId)`; dalam satu transaksi: simpan sesi, update PR, tambah XP/level, panggil `streakService.recordActivity` (lihat Fase B). Response: `{ session, newPRs, xpEarned, levelUp, streak }`.
  - `GET /workouts/sessions?page=&limit=` · `GET /workouts/sessions/:id` · `DELETE /workouts/sessions/:id` (hapus sesi tidak mengurangi XP/streak yang sudah diberikan; hitung ulang PR dari sesi yang tersisa).
  - `GET /exercises/:exerciseId/last-performance`
  - `GET /exercises/:exerciseId/progress?range=30d|90d|all` → `{ points:[{date,bestWeightKg,bestE1rm,volumeKg}], prs:{maxWeight,maxE1rm,maxVolume} }`
- Tulis test untuk: rumus, deteksi PR, idempotensi, cap XP, hapus sesi.

### A3. Frontend: sesi aktif

- Hook `useActiveWorkout()` dengan persistence ke AsyncStorage (pulih setelah app dimatikan): `start`, `addExercise`, `addSet`, `updateSet`, `toggleSetComplete`, `removeSet`, `finish`, `discard`. `clientId` (uuid) dibuat saat `start`.
- Entry point di tab Exercise: "Mulai dari Routine Saya" (memakai daftar exercise dari `CustomRoutineExercise`; jangan ubah alur complete/reopen routine) dan "Latihan Kosong". Banner "Lanjutkan latihan" di Exercise dan Home jika ada draft.
- Layar sesi aktif (`app/private/workout/active.tsx` atau mengikuti pola route yang ada): timer dihitung dari `startedAt`, baris set (reps, kg, centang), tambah set, prefill dari `last-performance`, rest timer otomatis (default 90 dtk, bisa di-skip), keyboard-safe, area sentuh ≥ 44px.
- Selesai: validasi → `useMutation` ke `POST /workouts/sessions`. Tombol disabled saat loading. Jika gagal jaringan, draft **tidak** dihapus dan tampilkan toast + coba lagi.
- Layar ringkasan pasca-sesi: durasi, volume, XP, PR baru (warna Champion Gold), perubahan streak/milestone, state level-up yang sudah ada jika `levelUp`.
- Setelah sukses invalidasi query XP/level/user, quest, streak, riwayat.

### A4. Frontend: riwayat & progres

- Segmented "Katalog | Routine | Riwayat" di tab Exercise. Riwayat: paginasi/infinite scroll. Detail sesi: set per latihan, badge PR, hapus dengan konfirmasi `app-modal`.
- Detail latihan: kartu PR + grafik progres (filter 30d/90d/all) memakai library paling ringan (`react-native-svg` atau yang sudah terpasang), warna dari tema, empty state jelas.

## FASE B — Perluasan Streak (extend, bukan duplikat)

### B1. Skema `Users` (tambahkan hanya yang belum ada, nullable/default aman untuk data lama)

`longestStreak Int @default(0)`, `lastActiveDate String?` (format `YYYY-MM-DD` di timezone user), `streakFreezes Int @default(0)`, `timezone String @default("Asia/Jakarta")`. Backfill: `longestStreak = streak` untuk user lama.

### B2. Satu sumber kebenaran di server

Buat/refactor `streak.service.ts` dengan `recordActivity(userId, at: Date, tx)` yang dipanggil dari: (1) penyelesaian quest (menggantikan logika streak lama; hapus pembaruan streak dari sisi client jika ada) dan (2) simpan sesi workout. Aturan:

- Hari dihitung di timezone user (bukan UTC). `today = formatDate(at, tz)`.
- `lastActiveDate == today` → tidak berubah (tidak boleh naik dua kali sehari).
- Selisih 1 hari → `streak + 1`.
- Selisih 2 hari dan `streakFreezes > 0` → pakai 1 freeze, `streak + 1`.
- Selain itu (atau `lastActiveDate` null) → `streak = 1`.
- Update `longestStreak`. Setiap streak mencapai kelipatan 7 → `streakFreezes + 1` (maks 2).
- Milestone 3/7/14/30/60/100 → bonus XP sekali per kali tercapai (tentukan nilai kecil yang seimbang dengan XP quest).
- Gunakan `$transaction` bersama update XP agar atomik.
- **Streak efektif saat dibaca**: `GET /streak` menghitung `current` efektif — jika selisih hari ≥ 2 dan tidak bisa ditutup freeze, kembalikan 0 (jangan tampilkan angka basi). Kembalikan juga `todayDone` dan `atRisk` (hari ini belum aktif dan streak > 0).
- Hubungkan `atRisk` ke mekanisme `AiCoachReminder` tipe `streak_warning` yang sudah ada (cek job-nya, jangan bikin sistem reminder baru).
- Timezone: kirim IANA timezone device saat login/update profil (simpan di `Users.timezone`).
- Test: hari berurutan, bolos 1 hari dengan/tanpa freeze, bolos ≥ 2 hari, dua aktivitas di hari sama, aktivitas lewat tengah malam, ganti timezone, milestone.

### B3. Frontend

- Hook `useStreak()` (TanStack Query, refetch saat app foreground dan setelah sesi/quest selesai). Pertahankan ikon api di header Home, tambah jumlah freeze dan state `atRisk` (warna peringatan + teks "Selesaikan 1 aktivitas hari ini").
- Tap badge membuka modal/bottom sheet: streak terpanjang, freeze tersisa, kalender 4 minggu (hari aktif diturunkan dari sesi + quest selesai; tambahkan endpoint ringan jika perlu), aturan singkat.
- Hapus/ganti logika streak lama di `useFinishedQuest` sehingga hanya refetch dari server.

## FASE C — Weekly Summary

- Endpoint `GET /summary/weekly?weekStart=YYYY-MM-DD` (minggu Senin–Minggu di timezone user, dihitung on-demand dari `WorkoutSession` + `UserQuest` selesai; jika `completedAt` belum ada di `UserQuest`, tambahkan dan catat di rencana):

```ts
type WeeklySummary = {
  weekStart: string;
  weekEnd: string;
  sessions: number;
  activeDays: number;
  totalVolumeKg: number;
  totalDurationSec: number;
  questsCompleted: number;
  xpEarned: number;
  newPRs: { exerciseId: string; type: string; value: number }[];
  vsPreviousWeek: { sessionsDelta: number; volumeDeltaPct: number | null };
  streak: { current: number };
};
```

`volumeDeltaPct = null` bila minggu lalu kosong. `weekStart` tidak boleh di masa depan.

- FE: `useWeeklySummary(weekStart)`; kartu "Ringkasan Minggu Ini" di Home (sesi, hari aktif, volume, tren vs minggu lalu); layar detail dengan navigasi minggu sebelumnya (tidak melewati minggu berjalan); kalimat ringkasan dari i18n berinterpolasi; empty state dengan CTA "Mulai Latihan".
- Push notification **tidak** dikerjakan (belum ada di app). Cukup in-app.

## 3. Edge case

App dimatikan saat sesi (draft pulih) · kirim ganda/retry (idempotent) · input tidak valid · sesi lewat tengah malam (pakai `endedAt` di timezone user) · jaringan putus (data tidak hilang) · data lama tanpa field baru · dark/light mode · EN/ID.

## 4. Acceptance criteria

- [ ] Sesi bisa dibuat, diselesaikan, dihapus; XP/level/PR/streak benar dan atomik; retry tidak menduplikasi.
- [ ] Streak tidak naik dua kali sehari, tidak menampilkan angka basi, freeze bekerja, workout dan quest sama-sama memicu streak.
- [ ] Weekly summary akurat, aman untuk minggu kosong.
- [ ] Draft pulih setelah force close.
- [ ] Semua teks EN/ID, tidak ada hardcoded warna/string.
- [ ] `tsc --noEmit`, lint, dan test BE hijau; tidak ada regresi quest/AI coach/auth.
- [ ] Swagger dan `docs/feature.md` diperbarui.

## 5. Cara kerja

Kerjakan fase demi fase (A1–A4, B, C), berhenti di tiap akhir fase dengan ringkasan file yang berubah, cara uji manual, dan hal yang mengganjal. Jangan lanjut sebelum aku bilang lanjut. Commit kecil per fase. Jika ada ambiguitas yang mengubah desain signifikan, tanya dulu; untuk hal kecil, ambil keputusan terbaik dan catat sebagai asumsi.
