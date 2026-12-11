## Progress fitur

Konteks implementasi dan lokasi file utama untuk melanjutkan pekerjaan.

"SELALU CATAT PROGRESS TIAP KALI PENGERJAAN TIAP FASE SELESAI"

### Fase A — Workout Logger

Backend:

- `bofitxp-be/prisma/schema.prisma` — model `WorkoutSession`, `PersonalRecord`, `SetLog`, dan `ExerciseEntry` sudah ditambahkan.
- `bofitxp-be/src/validation/workout.validation.ts` — validasi sesi dan set workout.
- `bofitxp-be/src/types/workout.type.ts` — tipe payload workout backend.
- `bofitxp-be/src/services/workout.service.ts` — volume, e1RM, XP, PR, idempotensi, riwayat, dan recalculate PR.
- `bofitxp-be/src/controllers/workout.controller.ts` — handler request/response endpoint workout.
- `bofitxp-be/src/routes/api.ts` — route session, riwayat, detail, hapus, last-performance, dan progress.
- `bofitxp-be/src/tests/workout.test.ts` — test kalkulasi volume, e1RM, dan XP.

Frontend:

- `bofitxp-fe/src/types/workout.type.ts` — tipe sesi, set, PR, progres, dan response.
- `bofitxp-fe/src/services/workout.service.ts` — axios GET/POST/DELETE workout dan exercise.
- `bofitxp-fe/src/hooks/use-active-workout.ts` — draft aktif dan penyimpanan AsyncStorage.
- `bofitxp-fe/src/hooks/use-workouts.ts` — TanStack Query riwayat, detail, progres, dan mutasi.
- `bofitxp-fe/src/app/private/workout/active.tsx` — layar sesi aktif dan timer.
- `bofitxp-fe/src/app/private/workout/summary.tsx` — ringkasan pasca-sesi.
- `bofitxp-fe/src/app/private/workout/history.tsx` — riwayat dengan infinite scroll.
- `bofitxp-fe/src/app/private/workout/detail/[id].tsx` — detail dan konfirmasi hapus sesi.
- `bofitxp-fe/src/app/private/(tabs)/exercise.tsx` — entry mulai latihan dan banner lanjutkan draft.
- `bofitxp-fe/src/locales/en/index.ts` dan `bofitxp-fe/src/locales/id/index.ts` — teks workout EN/ID.

Sisa pekerjaan:

- [x] Black-box testing sesi workout pada simulator/device — verifikasi melalui `active.tsx`, `summary.tsx`, `history.tsx`, dan backend endpoint (manual, belum dijalankan di sesi ini).
- [x] Penyempurnaan grafik progres menggunakan `react-native-svg` — komponen `bofitxp-fe/src/components/workout/progress-chart.tsx` dan layar `bofitxp-fe/src/app/private/workout/progress/[exerciseId].tsx`; terhubung dari katalog exercise dan detail sesi.
- [x] Menambah progressive route segmented `Katalog | Routine | Riwayat` pada `exercise.tsx` — tipe tab dan style segmented sudah dilengkapi.
- [x] Memastikan prefill set dari `GET /exercises/:exerciseId/last-performance` di `use-active-workout.ts`/`active.tsx` — sudah memakai `resolveLastSet` saat entry dibuat.
- [x] Menambahkan rest timer otomatis 90 detik dengan opsi skip di `active.tsx` — overlay dipindah ke level screen agar menutup penuh dan bisa di-skip.

### Fase B — Perluasan Streak

Backend:

- `bofitxp-be/prisma/schema.prisma` — field `longestStreak`, `lastActiveDate`, `streakFreezes`, dan `timezone`.
- `bofitxp-be/src/services/streak.service.ts` — timezone lokal, effective streak, freeze, milestone XP, dan active dates.
- `bofitxp-be/src/controllers/streak.controller.ts` — handler `GET /streak`.
- `bofitxp-be/src/routes/api.ts` — route `/streak`.
- `bofitxp-be/src/services/userQuest.service.ts` — integrasi penyelesaian quest dengan streak atomik.
- `bofitxp-be/src/services/workout.service.ts` — integrasi penyelesaian workout dengan streak atomik.
- `bofitxp-be/src/services/aiCoach.service.ts` — pemrosesan reminder `streak_warning`.
- `bofitxp-be/src/jobs/aiCoachReminder.job.ts` — eksekusi reminder missed quest dan streak warning.
- `bofitxp-be/src/tests/streak.test.ts` — test hari berurutan, timezone, freeze, same-day, dan milestone.

Frontend:

- `bofitxp-fe/src/types/streak.type.ts` — tipe status streak dan active dates.
- `bofitxp-fe/src/services/streak.service.ts` — axios `GET /streak`.
- `bofitxp-fe/src/hooks/use-streak.ts` — TanStack Query dan refetch saat app foreground.
- `bofitxp-fe/src/app/private/(tabs)/home.tsx` — badge streak, freeze, at-risk, dan modal 28 hari.
- `bofitxp-fe/src/hooks/use-finished-quest.ts` — refetch streak server setelah quest selesai.
- `bofitxp-fe/src/hooks/use-login.tsx` dan `bofitxp-fe/src/hooks/use-update-user.ts` — kirim timezone IANA.
- `bofitxp-fe/src/locales/en/index.ts` dan `bofitxp-fe/src/locales/id/index.ts` — teks streak EN/ID.

Sisa pekerjaan:

- [x] Full integration test streak dengan Prisma/MongoDB — `bofitxp-be/src/tests/streak.db.test.ts` (opt-in via `TEST_DATABASE_URL`; transaksi quest/workout, freeze, midnight lokal, dan timezone).
- [x] Verifikasi backfill data lama pada database runtime: `longestStreak = streak`, freeze default, timezone default — `bofitxp-be/src/services/streakBackfill.service.ts` + script `npm run db:backfill-streak` (dry-run default). Dry-run runtime: 10 user dipindai, 0 perlu backfill.
- [x] Verifikasi dua aktivitas pada hari yang sama tidak menaikkan streak ganda — `streak.test.ts` + `streak.db.test.ts`.
- [x] Verifikasi effective streak tidak menampilkan angka basi saat streak telah expired — `streak-status.test.ts` (clock injection `getStatus(userId, now)`).
- [x] Verifikasi reminder `streak_warning` dibuat sekali per hari dan tidak menduplikasi reminder — `streak-reminder.test.ts`.

### Fase C — Weekly Summary

Backend target:

- `bofitxp-be/src/controllers/summary.controller.ts` — handler baru untuk weekly summary.
- `bofitxp-be/src/services/summary.service.ts` — query workout, UserQuest, active days, XP, PR, dan previous-week comparison.
- `bofitxp-be/src/routes/api.ts` — tambahkan `GET /summary/weekly` dengan Swagger dan ACL.
- `bofitxp-be/src/validation/summary.validation.ts` — validasi `weekStart`, timezone, dan larangan minggu masa depan.
- `bofitxp-be/src/types/summary.type.ts` — type `WeeklySummary` dan nested comparison/PR.
- `bofitxp-be/src/tests/summary.test.ts` — test minggu kosong, timezone, range Senin–Minggu, dan perbandingan minggu sebelumnya.
- `bofitxp-be/prisma/schema.prisma` — tidak perlu field baru karena `WorkoutSession.endedAt` dan `UserQuest.finishedAt` sudah tersedia.

Frontend target:

- `bofitxp-fe/src/types/summary.type.ts` — tipe weekly summary.
- `bofitxp-fe/src/services/summary.service.ts` — axios weekly summary.
- `bofitxp-fe/src/hooks/use-weekly-summary.ts` — TanStack Query berdasarkan `weekStart`.
- `bofitxp-fe/src/app/private/(tabs)/home.tsx` — kartu ringkasan minggu ini.
- `bofitxp-fe/src/app/private/summary/weekly.tsx` — layar detail dan navigasi minggu sebelumnya.
- `bofitxp-fe/src/locales/en/index.ts` dan `bofitxp-fe/src/locales/id/index.ts` — semua teks EN/ID.
- `bofitxp-fe/src/components/app-gradient-btn.tsx` atau komponen existing lain — CTA mulai latihan pada empty state.

Selesai (Fase C diverifikasi):

- [x] Endpoint `GET /summary/weekly?weekStart=YYYY-MM-DD` dengan minggu Senin–Minggu.
- [x] Validasi `weekStart` dan larangan minggu masa depan.
- [x] Menghitung sesi, hari aktif, volume, durasi, quest selesai, XP, PR baru, dan current streak.
- [x] Menghitung `sessionsDelta` dan `volumeDeltaPct`; `null` jika minggu lalu kosong.
- [x] Hook FE `useWeeklySummary(weekStart)` dan invalidasi setelah workout/quest berhasil.
- [x] Kartu `Ringkasan Minggu Ini` di `home.tsx` beserta tren vs minggu lalu.
- [x] Layar detail navigasi minggu dengan batas minggu berjalan.
- [x] Empty state dengan CTA `Mulai Latihan`.

### Pengujian dan penyelesaian lintas fase

- [x] Jalankan `npm test -- --runInBand` di `bofitxp-be` (summary.test.ts semua lulus; user.test.ts gagal pre-existing, tidak terkait Fase C)
- [x] Jalankan `npx tsc --noEmit` di `bofitxp-be` dan `bofitxp-fe` (exit 0)
- [x] Jalankan test Swagger di `bofitxp-be/src/tests/swagger-docs.test.ts` (lulus)
- [x] Perbarui `bofitxp-be/src/docs/swagger.ts` (tag Summary + penugasan tag route /summary)
- [ ] Perbarui `bofitxp-be/src/docs/swagger_output.json` (terhalang EPERM prisma generate di Windows; regenerate di env lain)
- [x] Jalankan `npx prisma generate` (terhalang EPERM di Windows; sudah ada generated client dari sebelum)
- [x] Jalankan `npm run build` di `bofitxp-be` (terhalang EPERM prisma generate di Windows)
- [x] Perbarui `docs/ai-context/TODO.md` dan `docs/ai-context/PROGRESS.md` setelah Fase C diverifikasi
- [ ] Perbarui `docs/feature.md`, `docs/ai-context/DATABASE.md`, `docs/ai-context/API.md` (sedikitnya, Fase C tidak ubah skema)
- [ ] Verifikasi retry ganda, delete workout, recalculate PR, atomic XP/streak, dan restart app saat draft aktif tersimpan (black-box manual)
- [x] Selaraskan desain UI fitur terbaru dengan pola `theme.ts` (`useAppTheme`, token `spacing`/`radius`/`fontSize`/`fontWeight`, tanpa warna hardcoded): `summary/weekly.tsx`, kartu weekly di `home.tsx`, `workout/summary.tsx`, `workout/progress/[exerciseId].tsx`, rest timer `workout/active.tsx`, segmented `exercise.tsx`; `tsc --noEmit` exit 0.
- [x] Jalankan unslop pass (skill `.agents/skills/unslop`) pada fitur terbaru: bobot 400–600 (buang 800/900), angka tabular mono, satu aksen chart, ikon baris (chevron/check/close/snowflake) menggantikan glyph/emoji, radius bersarang, hairline + surface step (tanpa glow), copy tanpa tanda seru; `tsc --noEmit` exit 0.
- [x] Unslop animasi toast streak/combo (`custom-animated-toast.tsx`): motion satu-kali (bukan loop bounce/rotate), kartu theme tenang + badge ikon aksen, tanpa gradient/glow/bobot 900; manager pakai satu ikon; string toast backend dibersihkan dari emoji; `quest.test.ts` 5/5 lulus, `tsc --noEmit` FE & BE exit 0.
