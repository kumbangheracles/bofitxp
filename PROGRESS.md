# Progress — i18n Frontend (bofitxp-fe)

Tanggal: 13 Nov 2026

## Sudah selesai (sebelumnya)
- Dependency `i18next` ^27.1.1 dan `react-i18next` ^18.0.1 terpasang
- `src/i18n.ts`: inisialisasi i18next + initReactI18next, resources `en`/`id`, `fallbackLng: "id"`, penyimpanan bahasa via `expo-secure-store` (`app_language`)
- `src/hooks/use-translation.ts`: wrapper `useTranslation` + `changeLanguage` dengan persistensi ke SecureStore
- `src/locales/en/index.ts` & `src/locales/id/index.ts`: `common`, `nav`, `auth`, `home`, `quests`, `account`, `bmi`, `otp`, `validation`, `error`
- Layar yang sudah difungsikan: home, quests, ai-coach, login, register, activation, account, daftar quest, tab bar, dll.

## Baru diselesaikan (session ini)
- Penambahan kunci terjemahan baru: `common.showPassword`, `common.hidePassword`, `common.ageYears`, `explore.welcome`, `bmi.title`
  (`account` sudah lengkap: `editInformation`, `personalDetails`, `age`, `currentPassword`, `newPassword`, `confirmNewPassword`, `newEmail`, `enterNewEmail`, `createNewPassword`, `updateEmail`, `updatePassword`, `target.*`, `targetLabel`)
- Konversi ke `useTranslation()`:
  - `src/components/Account/EditInformations/index.tsx` (label daftar, opsi gender/target, notSet, usia, judul modal, tombol Simpan, pesan validasi)
  - `src/components/Account/SendOtp/index.tsx` (toast sukses/error, tombol Kembali, judul & subtitel kartu OTP)
  - `src/components/BmiModal.tsx` (judul, label input, tombol Simpan)
  - `src/components/BmiClassificationCard.tsx` (judul, subtitel, label & deskripsi kategori BMI via kunci terjemahan)
  - `src/components/app-input.tsx` (tombol tampilkan/sembunyikan kata sandi)
  - `src/components/ai-coach-bubble.tsx` & `src/components/ai-coach-floating-widget.tsx` (label "AI Coach")
  - `src/app/explore.tsx` (selamat datang, tombol Selanjutnya)
  - `src/app/private/home.tsx` (judul halaman, alert aktivasi)
- TypeScript `tsc --noEmit`: lolos (tercantum 1 error pre-existing di `Account/index.tsx` yang sudah ada di HEAD, bukan dari perubahan ini)

## Baru diselesaikan (session ini)
- Fitur ganti bahasa English / Bahasa Indonesia di layar Akun
  - Kunci terjemahan baru: `account.selectLanguage`, `account.languageChanged` (kunci `account.language`, `account.languageEn`, `account.languageId` sudah ada)
  - Menu `Settings` di `supportMenu` (Account) diimplementasikan: membuka modal pilihan bahasa dengan centang pada bahasa aktif
  - Pemilihan bahasa memanggil `changeLanguage` dari `useTranslation` dan menyimpan ke SecureStore (`app_language`), aplikasi berubah bahasa secara langsung tanpa reload
- TypeScript `tsc --noEmit`: lolos (tercantum 1 error pre-existing di `Account/index.tsx` `bmiCategory.label` yang sudah ada di HEAD, bukan dari perubahan ini)

## Baru diselesaikan (session ini)
- Perbaikan error `useAuth must be used within AuthProvider` di `src/app/index.tsx`
  - `src/context/AuthContext.tsx`: `useAuth` sekarang mengembalikan default aman (isLoading: true, dsb.) jika dipakai di luar `AuthProvider`, sehingga tidak crash seluruh app saat Expo Router render route sebelum provider siap
  - `src/app/_layout.tsx`: `<Stack />` diubah dari self-closing menjadi tag pasangan (tidak berfungsional, hanya konsistensi penulisan)
- Pindah tombol ganti bahasa keluar dari menu `Settings`
  - Menu `Settings` (cog-outline) dikembalikan ke keadaan kosong (dikommentar)
  - Item baru `Bahasa` (translate-variant) ditambahkan di support menu, tepat di bawah FAQ
  - Klik item Bahasa membuka modal pilihan English / Bahasa Indonesia (belum berubah logikanya)
- Konversi `exercise.tsx` ke `useTranslation()` (i18n)
  - Section `exercise` di kedua locale (`en`/`id`) diperkaya kunci baru: `aiRewardActive`, `targetMuscle`, `exerciseList`, `withoutEquipment`, `sets`, `customWorkoutName`, `selectExercise`, `workoutNumber`, `difficulty.*`, `muscle.*`
  - Semua teks keras di `exercise.tsx` diganti dengan `t("exercise.*")`: hero title/subtitle, label kategori & target otot, label chip kategori/otot, tombol Terpilih/Tambah, Level, sets, AI reward, Custom workout section (placeholder, tombol, empty state), Routine tersimpan, default nama latihan
- TypeScript `tsc --noEmit`: lolos (tercantum 1 error pre-existing di `Account/index.tsx` `bmiCategory.label` yang sudah ada di HEAD, bukan dari perubahan ini)
- `QuestCard`: judul quest bersumber dari backend (dinamis)
- `app-modal`: default teks SAVE/CANCEL di-override oleh caller, belum difungsikan
- Backend (`bofitxp-be/`) memiliki modifikasi belum ter-commit (`acl.middleware.ts`, `api.ts`) — tidak ikut serta dalam commit frontend ini.

## Baru diselesaikan (session ini)
- Perbaikan error `POST /api/user/upload-avatar` mengembalikan HTTP 500 (bofitxp-be)
  - `src/controllers/upload.controller.ts`: ganti `new Error("No file uploaded")` dengan `new AppValidationError("No file uploaded", "NO_FILE_UPLOADED")` sehingga response menjadi HTTP 400 (Bad Request) alih-alih 500
  - Import `AppValidationError` ditambahkan dari `../utils/otpGuard`
- Perbaikan frontend upload avatar gagal karena Content-Type salah (bofitxp-fe)
  - `src/utils/axios/instance.ts`: hapus global header `"Content-Type": "application/json"` agar Axios otomatis menentukan `multipart/form-data` saat mengirim `FormData`
  - `src/components/Account/index.tsx`: tambahkan indikator loading saat `isUploadingAvatar` aktif
    - Tombol edit avatar menampilkan `ActivityIndicator` putih saat loading
    - Overlay loading dengan spinner + teks "Mengunggah avatar..." / "Uploading avatar..." muncul di bawah avatar
    - Tombol disabled selama upload berlangsung
  - `src/locales/id/index.ts`: tambah kunci `account.uploadingAvatar: "Mengunggah avatar..."`
  - `src/locales/en/index.ts`: tambah kunci `account.uploadingAvatar: "Uploading avatar..."`
- TypeScript `tsc --noEmit`: lolos baik di `bofitxp-be` maupun `bofitxp-fe`
