## Progress fitur

### Fase A — Workout Logger

- [x] Skema Prisma `WorkoutSession`, `PersonalRecord`, `SetLog`, dan `ExerciseEntry`
- [x] Endpoint sesi workout: buat, riwayat, detail, hapus
- [x] Endpoint performa terakhir dan progres exercise
- [x] Validasi set, volume, PR, XP harian, dan idempotensi `clientId`
- [x] Draft latihan aktif persisten dengan AsyncStorage
- [x] Layar latihan aktif, ringkasan, riwayat, dan detail sesi
- [x] Hook TanStack Query untuk riwayat, progres, mutasi, dan invalidasi query
- [x] Test logika kalkulasi volume, e1RM, dan XP workout
- [ ] Black-box testing sesi workout pada simulator/device
- [ ] Penyempurnaan grafik progres menggunakan `react-native-svg`

### Fase B — Perluasan Streak

- [x] Field Prisma longest streak, last active date, freeze, dan timezone
- [x] Shared server streak service untuk quest dan workout
- [x] Consecutive, missed day, freeze, same-day, dan milestone logic
- [x] Effective streak endpoint `GET /streak`
- [x] Login dan profile update menyimpan timezone IANA
- [x] AI Coach job memproses reminder `streak_warning` untuk streak at-risk
- [x] Hook FE `useStreak`, refetch foreground, freeze dan at-risk display
- [x] Modal streak 28 hari dan aturan freeze
- [ ] Full integration test streak dengan Prisma/MongoDB

### Fase C — Weekly Summary

- [ ] Endpoint `GET /summary/weekly?weekStart=YYYY-MM-DD`
- [ ] Validasi `weekStart`: minggu Senin–Minggu, timezone pengguna, dan larangan minggu masa depan
- [ ] Hitung sesi workout, hari aktif, volume, durasi, quest selesai, XP, dan PR baru
- [ ] Hitung perbandingan sesi dan volume terhadap minggu sebelumnya
- [ ] Tangani minggu kosong dan `volumeDeltaPct = null`
- [ ] Hook FE `useWeeklySummary(weekStart)` via TanStack Query
- [ ] Kartu ringkasan minggu ini di Home
- [ ] Layar detail ringkasan mingguan dengan navigasi minggu sebelumnya
- [ ] Empty state ringkasan mingguan dengan CTA mulai latihan
- [ ] Semua teks ringkasan EN/ID dengan interpolasi i18n
- [ ] Test backend untuk summary mingguan, timezone, dan minggu kosong

### Pengujian dan penyelesaian lintas fase

- [ ] Black-box testing sesi workout pada simulator/device
- [ ] Penyempurnaan grafik progres latihan menggunakan `react-native-svg`
- [ ] Full integration test streak dengan Prisma/MongoDB
- [ ] Verifikasi retry ganda, delete workout, PR recalculation, dan atomic XP/streak
- [ ] Jalankan full backend test suite dan pastikan auth/quest/AI coach tidak regresi
- [ ] Jalankan lint frontend, backend build, dan `tsc --noEmit` sebagai pemeriksaan akhir
