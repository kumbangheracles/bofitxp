# Task: Tambahkan violet ke UI BoFitXP tanpa kembali ke "AI slop"

## Konteks

UI frontend (`bofitxp-fe`) baru saja di-redesign mengikuti pendekatan unslop
(https://github.com/heydamir/unslop): permukaan netral, tanpa gradient, tanpa kartu
di dalam kartu, warna hanya di momen penting. Hasilnya sekarang terlalu dominan
hitam/abu. Tujuan task ini: **memberi violet peran yang jelas** supaya identitas
brand terasa, tanpa mengembalikan tampilan template.

Baca dulu `constants/theme.ts` (token `primary`, `primaryHover`, `primaryLabel`,
`primarySoft`, `xp`, `xpProgress`, `combo`, `danger`) dan `git status` sebelum mengubah apa pun.

## Prinsip utama

Violet bukan dekorasi. Violet punya satu tugas: **"aksi dan pilihan aktif"**.

| Warna  | Arti                                                |
| ------ | --------------------------------------------------- |
| Violet | Aksi utama, tab/chip yang dipilih, pesan user, link |
| Teal   | XP dan hal yang sudah selesai                       |
| Orange | Streak                                              |
| Merah  | Bahaya / destructive                                |

## Aturan wajib

1. **Maksimal SATU elemen violet solid per layar**, yaitu tombol aksi utamanya.
   Tombol kedua di layar yang sama harus outline (`secondaryButton`).
2. State terpilih (tab, chip, filter, item aktif) ditandai **garis bawah atau
   border violet**, bukan blok solid. Teks aktif pakai `theme.primaryLabel`.
3. Surface lembut boleh pakai `theme.primarySoft` untuk satu hal per layar
   (contoh: bubble pesan user). Jangan dipakai di banyak komponen sekaligus.
4. Teks di atas violet solid selalu `theme.onPrimary` (putih), BUKAN
   `theme.textInverse` (yang berubah antar mode).
5. Teal tetap eksklusif untuk XP/selesai, orange untuk streak. Jangan ganti
   dengan violet.

## Dilarang (tanda slop)

- `LinearGradient` atau gradient apa pun, termasuk di `AppGradButton`.
- Shadow/glow berwarna, `shadowColor` selain hitam.
- Latar belakang atau hero berwarna violet penuh.
- Ikon di dalam kotak berwarna (icon chip).
- Lebih dari satu aksen violet "besar" dalam satu viewport.
- Hex warna hardcode. Selalu pakai token tema.
- Emoji sebagai label atau ikon.

## Langkah

1. **Tema** (`constants/theme.ts`): tambahkan token `onPrimary` (`#FFFFFF`) di
   `palette`, `AppTheme`, `darkTheme`, dan `lightTheme`. Jangan mengubah nama
   token yang sudah ada.
2. **Tombol aksi utama** per layar: ganti `backgroundColor` solid netral menjadi
   `theme.primary`, teks/ikon/spinner menjadi `theme.onPrimary`.
   Layar: quests (tombol generate), exercise (`primaryButton`), ai-coach
   (`sendButton`). Di exercise tab Routine, ubah tombol "Buat routine" menjadi
   `secondaryButton` agar tidak ada dua violet solid.
3. **State terpilih**: tab aktif → `borderColor: theme.primary` (teks tetap
   `theme.text`). Chip aktif → `borderColor: theme.primary` dan teks
   `theme.primaryLabel`.
4. **AI Coach**: `userBubble.backgroundColor` → `theme.primarySoft`.
5. **Home**: ikon baris "Generate quest" → `theme.primaryLabel`. Jangan tambah
   violet lain di home (home sudah punya teal dan orange).
6. **`components/app-gradient-btn.tsx`**: ubah menjadi tombol solid `theme.primary`
   (pressed → `theme.primaryHover`), tanpa gradient. Pertahankan props yang
   sudah ada (`isGrad`, `variantGrad`, `isLoading`, dll.) agar pemanggil di
   login, register, dan layar lain tidak error. Props `isGrad` boleh diabaikan.
7. Periksa kontras di **dark dan light mode**. Teks hint dan label harus tetap
   terbaca.

## Batasan (dari copilot-instructions)

- Jangan ubah logic bisnis, state, navigasi, atau API.
- Jangan install dependency baru.
- Jangan sentuh komponen `ListTodayQuests` selain yang disebutkan.
- Jangan overwrite perubahan uncommitted yang tidak terkait.
- Jalankan `npx tsc --noEmit` setelah selesai. Jangan klaim lulus tanpa
  benar-benar menjalankannya.

## Format laporan akhir

1. File yang diubah, dan satu baris perubahan per file.
2. Per layar: elemen mana yang menjadi violet solid (harus tepat satu).
3. Hasil `tsc`.
4. Tempat di mana aturan di atas sengaja dilanggar, beserta alasannya.
5. Layar yang belum disentuh dan masih memakai gaya lama.
