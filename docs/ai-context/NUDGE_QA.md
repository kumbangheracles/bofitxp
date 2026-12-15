# Proactive AI Coach Nudge - QA Manual (Phase 5)

## Metrik (tanpa isi percakapan)
Jalankan: `cd bofitxp-be && npx ts-node -r tsconfig-paths/register src/scripts/nudge-metrics.ts`
Output: count per `code` (shown/opened/acted/dismissed/total) + rasio opt-out preferensi.

## Checklist QA manual
- [ ] Izin push: terima saat priming (post-momen) -> token terdaftar (`PUT /push/devices`), toggle ON.
- [ ] Izin push: tolak -> tidak ada prompt berulang; toggle menampilkan arahkan ke Settings OS.
- [ ] Izin dicabut di OS -> toggle OFF efektif; tidak crash; register tidak memaksa prompt.
- [ ] App foreground: push masuk -> TIDAK ada banner OS; bubble/nudge in-app muncul (refetch `/ai-coach/nudges/next`).
- [ ] App background: tap notifikasi -> deep link ke layar yang benar; event `opened` tercatat.
- [ ] App mati (cold start) dari notifikasi -> route ke deep link yang benar; event `opened`.
- [ ] Logout lalu login akun lain di perangkat sama -> token device lama dinonaktifkan; akun baru tidak terima push akun lama.
- [ ] Ganti timezone/bahasa device -> locale/timezone ter-update saat register; jam tenang dievaluasi di timezone user.
- [ ] Jam tenang 21:00-07:00 lokal -> tidak ada push; in-app hanya saat user buka app.
- [ ] User offline -> tidak crash; nudge fetch gagal diam; register best-effort.
- [ ] Token tidak valid / `DeviceNotRegistered` -> device dinonaktifkan oleh receipt job.
- [ ] Dua perangkat satu akun -> keduanya terdaftar; push terkirim ke device aktif.
- [ ] Reduce Motion ON -> animasi bubble minimal (tanpa napas/pulse).
- [ ] Tema gelap/terang -> bubble/kartu/settings pakai token tema (flat).
- [ ] Batas: maks 1 push/hari, maks 3 in-app/hari, 1 bubble/sesi app, cooldown per code, STREAK_AT_RISK tidak saat sudah aktif hari ini.
- [ ] Nudge basi (streak sudah selesai / quest habis / expired) -> tidak ditampilkan (jadi EXPIRED).
- [ ] PR baru setelah workout -> nudge `NEW_PR_CELEBRATE` in-app + banner di summary; tidak ada push.
- [ ] Payload push tidak berisi data sensitif (hanya code/deepLink).
