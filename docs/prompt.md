# TASK: Proactive AI Coach — Bubble Animasi + Push Notification (BofitXP)

## 0. Konteks & prasyarat

Fitur ini **menggantikan Fase 4** di rencana AI Coach sebelumnya (jangan jalankan keduanya) dan membangun di atas: insight engine (`coachInsights.service`, kode + params), `buildCoachContext`, `AiCoachReminder` (sudah diperluas `dateKey`, `code`, `params`), `streak.service.getStatus`, `/auth/heartbeat`, `UserSession` (deviceId), serta komponen FE `ai-coach-floating-widget` dan `ai-coach-bubble`. Dokumen menyebut push notification **belum ada**, jadi infrastrukturnya dibuat di sini.

Tujuan: coach menyapa lebih dulu pada momen yang relevan, lewat (a) bubble animasi saat app terbuka, dan (b) push notification saat app tertutup, tanpa jadi spam.

## 1. Aturan wajib

- BE: route → controller → service, validasi di `validation/`, Swagger inline, test untuk logika keputusan. FE: named exports, axios + TanStack Query, i18n EN/ID tanpa string hardcoded, **UI flat sesuai redesign, semua warna/spacing dari token tema** (`useTheme()` / `constants/theme.ts`), TypeScript strict tanpa `any`.
- **Teks nudge dari template i18n (kode + params), bukan LLM.** Jangan panggil LLM per nudge.
- Jangan ubah perilaku quest/auth/streak/workout; fitur ini hanya membaca dari service mereka.
- Jangan kirim data sensitif di payload push (tidak ada berat badan, BMI, atau angka kesehatan; cukup kode nudge + params ringan seperti panjang streak).
- Hormati `coachUseActivityData`: jika `false`, hanya nudge non-aktivitas (mis. sapaan umum) atau tidak sama sekali. Tentukan dan catat di rencana.

## 2. Langkah awal (JANGAN MENULIS KODE DULU)

Laporkan: versi Expo SDK dan apakah `expo-notifications`, `expo-device`, `react-native-reanimated` terpasang · ada/tidaknya EAS projectId dan `scheme` di `app.json` · bagaimana `ai-coach-floating-widget` dibangun, di mana di-mount (layout mana), dan apakah memakai Animated/Reanimated · skema `AiCoachReminder` dan `UserSession` saat ini · cara deploy BE (satu proses/banyak/serverless) dan keberadaan job `setInterval` · bagaimana `/auth/heartbeat` dipanggil FE (interval berapa) · status akun Apple Developer (tanya aku). Lalu tampilkan rencana (file, skema, dependency, asumsi, risiko) dan tunggu konfirmasi.

## FASE 1 — Infrastruktur push (BE + FE minimum)

**BE**

1. Model `PushDevice`: `userId`, `deviceId` (selaras `UserSession`), `expoPushToken`, `platform`, `locale`, `timezone`, `enabled Boolean @default(true)`, `lastSeenAt`, unique `(userId, deviceId)`, unique `expoPushToken`.
2. Endpoint `PUT /push/devices` (upsert token) dan `DELETE /push/devices/:deviceId` (dipanggil saat logout; logout harus menonaktifkan token perangkat itu, agar user lain di perangkat yang sama tidak menerima push akun sebelumnya).
3. `pushSender.service.ts` memakai `expo-server-sdk`: kirim dalam chunk, simpan ticket, job cek **receipt** terpisah; token dengan error `DeviceNotRegistered` otomatis dinonaktifkan. Retry terbatas, tanpa log isi pesan.
4. Preferensi notifikasi di `Users` (atau model terpisah): `pushEnabled`, `pushStreak`, `pushQuests`, `pushSummary`, `pushCoach` (semua default `true` setelah user memberi izin OS), `bubbleEnabled` (default `true`). Endpoint `GET/PATCH /ai-coach/notification-preferences`.

**FE**

1. Registrasi token hanya setelah login **dan setelah user memberi izin** (lihat Fase 3 untuk priming). Update token jika berubah; hapus saat logout.
2. Android notification channels per kategori (`streak`, `quests`, `summary`, `coach`) dengan nama dari i18n.
3. Handler notifikasi foreground: **jangan tampilkan banner OS saat app terbuka**; teruskan ke sistem bubble (Fase 4).

## FASE 2 — Nudge Engine (BE, deterministik)

1. Perluas `AiCoachReminder` jadi "nudge": tambahkan `channel` (`IN_APP`|`PUSH`), `priority Int`, `expiresAt`, `shownAt?`, `openedAt?`, `dismissedAt?`, `actedAt?`, `deepLink`, `category`. Status yang ada (`PENDING/SENT/READ/DISMISSED`) dipakai ulang. Reminder lama tetap valid.
2. Katalog nudge di satu file konstanta (`code`, `category`, `priority`, `cooldownHours`, `window`, `deepLink`, `expiresAfterHours`):
   - `STREAK_AT_RISK` (kategori streak; push 17:00–20:59 lokal; deep link ke mulai latihan)
   - `STREAK_MILESTONE_NEAR` (besok mencapai 7/30/dst)
   - `QUEST_PENDING` (08:00–20:59)
   - `INACTIVE_N_DAYS` dan `COMEBACK` (≥ 7 hari, nada ramah tanpa menyalahkan)
   - `NEW_PR_CELEBRATE` (**hanya in-app**, tepat setelah sesi selesai; tidak pernah push)
   - `WEEKLY_SUMMARY_READY` (Minggu sore atau Senin pagi; deep link ke ringkasan)
   - `VOLUME_DROP` (hanya jika insight valid, nada suportif)
3. `nudgeEngine.service.ts` → `evaluate(userId, now)` memutuskan nudge apa (jika ada) dan kanalnya:
   - Ambil insight + `streak.getStatus` + preferensi + status heartbeat (aktif dalam ±2 menit = foreground → `IN_APP`; selain itu → `PUSH` bila ada device aktif dan kategori diizinkan).
   - **Batas keras** (konfigurasi di satu tempat, revisi D5): push maks **1/hari/user** lintas kategori; bubble in-app maks **3/hari** dan **1 per sesi app**; satu `code` tidak diulang dalam `cooldownHours`; **jam tenang 21:00–07:00** waktu lokal user (tidak ada push; in-app boleh hanya bila user sendiri sedang membuka app); jangan kirim `STREAK_AT_RISK` jika user sudah aktif hari ini; jangan nudge jika user baru membuka app < 30 menit lalu (kecuali `NEW_PR_CELEBRATE`).
   - **Backoff**: jika 3 nudge terakhir berturut-turut di-dismiss tanpa dibuka, kurangi frekuensi (kuota harian jadi 1 in-app, 1 push per 3 hari) selama 7 hari; jika user mematikan kategori/kanal, hormati sepenuhnya.
   - **Validasi relevansi saat ditampilkan**: nudge yang tertunda dicek ulang sebelum tampil (mis. `STREAK_AT_RISK` dibatalkan jika user sudah aktif; `expiresAt` terlewati → `EXPIRED`).
   - Idempotensi: unique `(userId, code, dateKey)`; aman untuk banyak instance (insert yang bentrok = dilewati).
4. Job penjadwal: ganti isi job reminder yang ada agar memanggil `evaluate` untuk user yang relevan (batch, bukan semua user tiap 15 menit; pilih user yang jendela waktunya sedang terbuka). Laporkan strategi batch di rencana.
5. Endpoint:
   - `GET /ai-coach/nudges/next` → nudge in-app berikutnya yang masih valid (atau `null`); dipanggil FE saat foreground/pindah layar.
   - `POST /ai-coach/nudges/:id/events` dengan `{ event: 'shown'|'opened'|'dismissed'|'acted' }` (idempoten; hanya metadata, tanpa isi percakapan).
   - Pemicu event langsung: setelah `POST /workouts/sessions` sukses dan ada PR baru, buat `NEW_PR_CELEBRATE` in-app (tanpa menunggu job).
6. Test: setiap batas keras, jam tenang lintas timezone, cooldown, backoff, validasi saat tampil, idempotensi, user tanpa device, preferensi dimatikan.

## FASE 3 — Push di FE: izin, deep link, pengaturan

1. **Priming izin**: jangan minta izin saat app pertama dibuka. Minta setelah momen bernilai (mis. setelah sesi workout pertama selesai atau streak pertama ≥ 3), dengan layar penjelasan singkat ("Coach akan mengingatkan streak-mu, maks 1x sehari") dan tombol "Nanti saja". Jika izin ditolak di level OS, tampilkan tautan ke pengaturan OS, jangan meminta berulang.
2. **Deep link**: pada tap notifikasi, arahkan via Expo Router sesuai `deepLink` (mulai latihan, tab coach dengan pesan awal terisi, layar ringkasan mingguan). Tangani **app mati (cold start)**, background, dan foreground; kirim event `opened`. Validasi `deepLink` terhadap daftar rute yang diizinkan (jangan percaya path mentah dari payload).
3. **Pengaturan di Account**: switch utama notifikasi, switch per kategori (streak, quest, ringkasan, coach), switch "Tampilkan Coach Bubble", info jam tenang. Semua teks i18n EN/ID; perubahan langsung tersimpan lewat endpoint preferensi.
4. Teks notifikasi: judul dan isi dirender dari `code + params` dengan i18n sesuai bahasa device (`PushDevice.locale`); BE memilih template per locale (simpan template push di BE untuk EN dan ID, terpisah dari bundle FE).

## FASE 4 — Coach Bubble (FE)

1. Refactor `ai-coach-floating-widget` menjadi state machine: `idle` (ikon kecil, animasi "bernapas" halus) → `attention` (titik/pulse ringan saat ada nudge) → `expanded` (kartu pesan) → kembali `idle`. Gunakan Reanimated bila sudah terpasang; jika belum, `Animated` bawaan. Animasi flat dan hemat (tanpa gradien/glow), durasi singkat.
2. **Kartu nudge**: teks dari i18n (`nudges.<CODE>` + params), maksimal 1–2 tombol aksi (CTA utama sesuai `deepLink`, dan "Nanti"), tombol tutup, dan opsi "Kurangi saran seperti ini" (mengirim event `dismissed` + menurunkan prioritas kategori itu).
3. **Aturan penempatan**: tampil hanya di layar privat (tab Home/Quests/Exercise/Account); **tidak pernah** di layar sesi workout aktif, layar auth, atau saat keyboard terbuka; muncul setelah user diam ±6 detik di layar atau saat app kembali ke foreground; satu nudge per sesi app; hormati `bubbleEnabled`; hormati "Reduce Motion" OS (`AccessibilityInfo`) dengan animasi minimal; aksesibilitas (`accessibilityLabel`, area sentuh ≥ 44px).
4. Hook `useCoachNudge()` (TanStack Query): ambil `nudges/next` saat foreground dan saat pindah tab, kirim event `shown/dismissed/acted/opened`, invalidasi setelah aksi. Saat push masuk di foreground, ubah jadi nudge in-app (tanpa banner OS ganda).
5. Setelah sesi workout selesai dan ada PR, tampilkan `NEW_PR_CELEBRATE` di layar ringkasan pasca-sesi (bukan bubble melayang di tengah layar).

## FASE 5 — Ukur & QA

1. Hitung per `code`: shown, opened, acted, dismissed, rasio opt-out (kategori dimatikan). Sediakan query/endpoint admin ringan atau skrip, tanpa isi percakapan.
2. QA manual terdokumentasi: izin diterima/ditolak/dicabut · app tertutup/background/foreground · cold start dari notifikasi · logout lalu login akun lain di perangkat sama · ganti timezone/bahasa · jam tenang · user offline · token tidak valid · dua perangkat satu akun · reduce motion · tema gelap/terang.

## 3. Acceptance criteria

- [ ] Push terkirim dan membuka layar yang benar (termasuk cold start); token dibersihkan saat logout dan saat `DeviceNotRegistered`.
- [ ] Tidak pernah melebihi batas: push 1/hari, bubble 3/hari dan 1/sesi, tidak ada push di jam tenang, cooldown dan backoff bekerja.
- [ ] Nudge yang sudah tidak relevan tidak ditampilkan; tidak ada pesan dobel antara push dan bubble.
- [ ] Bubble tidak muncul di layar yang dilarang; animasi mematuhi Reduce Motion.
- [ ] Preferensi per kategori dan toggle bubble bekerja end-to-end; izin OS ditolak ditangani dengan benar.
- [ ] Payload push tanpa data sensitif; log tanpa isi pesan/snapshot.
- [ ] Semua teks EN/ID, UI flat dengan token tema, `tsc --noEmit`, lint, dan test hijau; tidak ada regresi chat, quest, streak, workout, auth.
- [ ] Swagger dan `docs/feature.md` diperbarui (catatan "push notification belum diimplementasikan" dihapus).

## 4. Cara kerja

Kerjakan fase demi fase (1 → 5), berhenti di tiap akhir fase dengan ringkasan file berubah, cara uji manual, dan hal yang mengganjal. Jangan lanjut sebelum aku bilang lanjut. Commit kecil per fase. Ambiguitas besar: tanya dulu; hal kecil: putuskan dan catat sebagai asumsi.
