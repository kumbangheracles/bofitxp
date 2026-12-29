import exporess from "express";
import authController from "../controllers/auth.controller";
import authMiddleware from "../middlewares/auth.middleware";
import otpIpRateLimitMiddleware from "../middlewares/otpRateLimit.middleware";
import userController from "../controllers/user.controller";
import userQuestController from "../controllers/userQuest.controller";
import customRoutineExerciseController from "../controllers/customRoutineExercise.controller";
import aiCoachController from "../controllers/aiCoach.controller";
import coachPrivacyController from "../controllers/coachPrivacy.controller";
import coachInsightsController from "../controllers/coachInsights.controller";
import notificationPreferencesController from "../controllers/notificationPreferences.controller";
import pushDeviceController from "../controllers/pushDevice.controller";
import nudgeController from "../controllers/nudge.controller";
import uploadController from "../controllers/upload.controller";
import { uploadSingle } from "../middlewares/upload.middleware";
import aclMiddleware from "../middlewares/acl.middleware";
import workoutController from "../controllers/workout.controller";
import streakController from "../controllers/streak.controller";
import summaryController from "../controllers/summary.controller";
import faqController from "../controllers/faq.controller";
import subscriptionController from "../controllers/subscription.controller";
const router = exporess.Router();

/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Register user baru'
 * #swagger.description = 'Membuat akun baru.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/RegisterRequest' } }
 * #swagger.responses[200] = { description: 'Registrasi berhasil' }
 * #swagger.responses[400] = { description: 'Registrasi gagal' }
 */
router.post("/auth/register", authController.register);

/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Login user'
 * #swagger.description = 'Login dengan email dan password untuk mendapatkan token JWT.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/LoginRequest' } }
 * #swagger.responses[200] = { description: 'Login berhasil' }
 * #swagger.responses[403] = { description: 'User tidak ditemukan / password salah' }
 */
router.post("/auth/login", authController.login);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Login admin'
 * #swagger.description = 'Login dengan email dan password untuk mendapatkan token JWT.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/LoginRequest' } }
 * #swagger.responses[200] = { description: 'Login berhasil' }
 * #swagger.responses[403] = { description: 'User tidak ditemukan / password salah' }
 */
router.post("/admin/auth/login", authController.login);

/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Heart Beat'
 * #swagger.description = 'Refresh state react'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/LoginRequest' } }
 * #swagger.responses[200] = { description: 'success' }
 * #swagger.responses[403] = { description: 'User tidak ditemukan' }
 */
router.post("/auth/heartbeat", authMiddleware, authController.heartbeat);

/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Aktivasi akun'
 * #swagger.description = 'Verifikasi akun menggunakan kode aktivasi.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ActivationRequest' } }
 * #swagger.responses[200] = { description: 'Akun berhasil diaktifkan' }
 * #swagger.responses[400] = { description: 'Kode aktivasi tidak valid' }
 */
router.post("/auth/activation", authController.activation);

/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Kirim ulang kode aktivasi'
 * #swagger.description = 'Mengirim ulang kode aktivasi ke email pengguna.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ResendActivationRequest' } }
 * #swagger.responses[200] = { description: 'Kode aktivasi berhasil dikirim' }
 */
router.post("/auth/resend-activation", authController.resendActivationCode);

/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Ambil profil user'
 * #swagger.description = 'Mengambil data user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Profil berhasil diambil' }
 * #swagger.responses[404] = { description: 'User belum aktif' }
 */
router.get("/auth/me", authMiddleware, authController.me);

// User
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Get All User'
 * #swagger.description = 'Menampilkan Semua User'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/get-all' } }
 * #swagger.responses[200] = { description: 'Success get all users' }
 */
router.get(
  "/user",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  userController.getAllUser,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Create user baru (admin)'
 * #swagger.description = 'Membuat user baru melalui CMS oleh admin.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'User berhasil dibuat' }
 * #swagger.responses[400] = { description: 'Gagal membuat user' }
 */
router.post(
  "/user",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  userController.createUser,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Update user oleh id (admin)'
 * #swagger.description = 'Memperbarui data user berdasarkan id oleh admin.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'User berhasil diperbarui' }
 */
router.patch(
  "/user/:id",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.updateUserById,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Delete user oleh id (admin)'
 * #swagger.description = 'Menghapus user berdasarkan id oleh admin.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'User berhasil dihapus' }
 */
router.delete(
  "/user/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  userController.deleteUser,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Kirim OTP konfirmasi'
 * #swagger.description = 'Mengirimkan kode OTP ke email untuk konfirmasi data user.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/OtpRequest' } }
 * #swagger.responses[200] = { description: 'OTP berhasil dikirim' }
 */
router.post(
  "/user/send-otp-confirmation-code",
  otpIpRateLimitMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.sendOtpConfirmationCode,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Kirim ulang OTP konfirmasi'
 * #swagger.description = 'Mengirim ulang OTP konfirmasi ke email user.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/OtpRequest' } }
 * #swagger.responses[200] = { description: 'OTP berhasil dikirim ulang' }
 */
router.post(
  "/user/resend-otp-confirmation-code",
  otpIpRateLimitMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.resendOtpConfirmationCode,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Minta perubahan email'
 * #swagger.description = 'Meminta kode OTP untuk mengganti email user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/EmailChangeRequest' } }
 * #swagger.responses[200] = { description: 'Permintaan perubahan email berhasil dibuat' }
 */
router.post(
  "/user/request-email-change",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.requestEmailChange,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Konfirmasi perubahan email'
 * #swagger.description = 'Mengonfirmasi perubahan email dengan OTP.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ConfirmEmailChangeRequest' } }
 * #swagger.responses[200] = { description: 'Perubahan email berhasil dikonfirmasi' }
 */
router.post(
  "/user/confirm-email-change",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.confirmEmailChange,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Ubah password'
 * #swagger.description = 'Mengubah password user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ChangePasswordRequest' } }
 * #swagger.responses[200] = { description: 'Password berhasil diperbarui' }
 */
router.patch(
  "/user/change-password",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.changePassword,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Update profil user'
 * #swagger.description = 'Memperbarui profil user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/UserUpdateRequest' } }
 * #swagger.responses[200] = { description: 'Profil berhasil diperbarui' }
 */
router.patch(
  "/user-update",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userController.updateUser,
);

/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Upload avatar profil'
 * #swagger.description = 'Upload foto profil/avatar user yang sedang login ke Cloudinary.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.consumes = ['multipart/form-data']
 * #swagger.requestBody = {
 *   required: true,
 *   content: {
 *     'multipart/form-data': {
 *       schema: {
 *         type: 'object',
 *         properties: {
 *           avatar: { type: 'string', format: 'binary', description: 'File gambar avatar (jpg/png/webp, maks 5 MB)' }
 *         },
 *         required: ['avatar']
 *       }
 *     }
 *   }
 * }
 * #swagger.responses[200] = { description: 'Avatar berhasil diupload' }
 * #swagger.responses[400] = { description: 'File tidak valid' }
 */
router.post(
  "/user/upload-avatar",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  uploadSingle("avatar"),
  uploadController.uploadAvatar,
);

// Quests
/**
 * #swagger.tags = ['User Quests']
 * #swagger.summary = 'Generate quest'
 * #swagger.description = 'Membuat quest berdasarkan kategori daily, weekly, atau special.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'quest_category', in: 'query', required: false, schema: { type: 'string', enum: ['daily', 'weekly', 'special'] } }, { name: 'total', in: 'query', required: false, schema: { type: 'integer' } }]
 * #swagger.responses[200] = { description: 'Quest berhasil dibuat' }
 */
router.post(
  "/user-quests/generate",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userQuestController.generateQuests,
);

/**
 * #swagger.tags = ['User Quests']
 * #swagger.summary = 'Ambil semua quest user'
 * #swagger.description = 'Menampilkan daftar quest user sesuai kategori.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'quest_category', in: 'query', required: false, schema: { type: 'string', enum: ['daily', 'weekly', 'special'] } }]
 * #swagger.responses[200] = { description: 'Daftar quest berhasil diambil' }
 */
router.get(
  "/user-quests",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userQuestController.getAll,
);

/**
 * #swagger.tags = ['User Quests']
 * #swagger.summary = 'Selesaikan quest'
 * #swagger.description = 'Menandai quest tertentu sebagai selesai.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'userQuestId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'questId', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.responses[200] = { description: 'Quest berhasil diselesaikan' }
 */
router.patch(
  "/user-quests/:userQuestId/:questId",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  userQuestController.finishedQuest,
);

// Custom Routine Exercise
/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Ambil atau buat custom routine exercise user'
 * #swagger.description = 'Mengambil custom routine exercise milik user login. Jika belum ada, akan dibuat default. Setiap user hanya memiliki 1 custom routine exercise (eksklusif per user).'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise berhasil diambil' }
 */
router.get(
  "/custom-routine-exercise",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  customRoutineExerciseController.getOrCreate,
);

/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Perbarui custom routine exercise user'
 * #swagger.description = 'Memperbarui nama dan daftar exercise custom routine exercise milik user login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { name: { type: 'string' }, exercises: { type: 'array', items: { type: 'string' } } } } }
 * #swagger.responses[200] = { description: 'Custom routine exercise berhasil diperbarui' }
 */
router.patch(
  "/custom-routine-exercise",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  customRoutineExerciseController.update,
);

/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Tandai custom routine exercise selesai'
 * #swagger.description = 'Menandai custom routine exercise milik user login sebagai selesai.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise selesai' }
 */
router.patch(
  "/custom-routine-exercise/complete",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  customRoutineExerciseController.complete,
);

/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Buka kembali custom routine exercise'
 * #swagger.description = 'Menghapus tanda selesai pada custom routine exercise milik user login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise dibuka kembali' }
 */
router.patch(
  "/custom-routine-exercise/reopen",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  customRoutineExerciseController.reopen,
);

/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Hapus custom routine exercise user'
 * #swagger.description = 'Menghapus custom routine exercise milik user login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise berhasil dihapus' }
 */
router.delete(
  "/custom-routine-exercise",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  customRoutineExerciseController.remove,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Buat sesi AI coach baru'
 * #swagger.description = 'Membuat sesi percakapan AI coach untuk user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Sesi berhasil dibuat' }
 */
router.post(
  "/ai-coach/sessions",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  aiCoachController.createSession,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil semua sesi AI coach user'
 * #swagger.description = 'Menampilkan semua sesi AI coach milik user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Sesi berhasil diambil' }
 */
router.get(
  "/ai-coach/sessions",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  aiCoachController.listSessions,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Kirim pesan ke AI coach'
 * #swagger.description = 'Mengirim pesan user ke AI coach dan menyimpan balasan AI.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Pesan berhasil dikirim' }
 */
router.post(
  "/ai-coach/sessions/:sessionId/messages",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  aiCoachController.sendMessage,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil chat history sesi AI coach'
 * #swagger.description = 'Mengambil semua pesan yang ada di sesi tertentu.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Chat berhasil diambil' }
 */
router.get(
  "/ai-coach/sessions/:sessionId/messages",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  aiCoachController.getMessages,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil preferensi privasi AI coach'
 * #swagger.description = 'Mengembalikan apakah AI coach boleh memakai data aktivitas user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Preferensi privasi berhasil diambil' }
 */
router.get(
  "/ai-coach/privacy",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  coachPrivacyController.get,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Perbarui preferensi privasi AI coach'
 * #swagger.description = 'Mengubah izin pemakaian data aktivitas untuk AI coach.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { useActivityData: { type: 'boolean' } }, required: ['useActivityData'] } }
 * #swagger.responses[200] = { description: 'Preferensi privasi berhasil diperbarui' }
 * #swagger.responses[400] = { description: 'Payload tidak valid' }
 */
router.patch(
  "/ai-coach/privacy",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  coachPrivacyController.update,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil insight AI coach'
 * #swagger.description = 'Mengembalikan maksimal 3 insight deterministik (kode + params) dari data aktivitas user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Insight berhasil diambil' }
 */
router.get(
  "/ai-coach/insights",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  coachInsightsController.get,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil preferensi notifikasi AI coach'
 * #swagger.description = 'Mengembalikan preferensi push per kategori dan tampilan coach bubble.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Preferensi notifikasi berhasil diambil' }
 */
router.get(
  "/ai-coach/notification-preferences",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  notificationPreferencesController.get,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Perbarui preferensi notifikasi AI coach'
 * #swagger.description = 'Mengubah preferensi push per kategori dan tampilan coach bubble. Minimal satu field.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { pushEnabled: { type: 'boolean' }, pushStreak: { type: 'boolean' }, pushQuests: { type: 'boolean' }, pushSummary: { type: 'boolean' }, pushCoach: { type: 'boolean' }, bubbleEnabled: { type: 'boolean' }, mutedCoachCategories: { type: 'array', items: { type: 'string', enum: ['streak','quests','summary','coach','workout'] } } } } }
 * #swagger.responses[200] = { description: 'Preferensi notifikasi berhasil diperbarui' }
 * #swagger.responses[400] = { description: 'Payload tidak valid' }
 */
router.patch(
  "/ai-coach/notification-preferences",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  notificationPreferencesController.update,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Jalankan reminder AI coach otomatis'
 * #swagger.description = 'Memproses user yang menunggak quest dan membuat reminder otomatis.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Reminder berhasil diproses' }
 */
router.post(
  "/ai-coach/reminders/process",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  aiCoachController.processReminders,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil nudge in-app berikutnya'
 * #swagger.description = 'Mengembalikan nudge in-app yang masih relevan (atau null).'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Nudge berhasil diambil' }
 */
router.get(
  "/ai-coach/nudges/next",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  nudgeController.next,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Catat event nudge'
 * #swagger.description = 'Mencatat event shown/opened/dismissed/acted/reduced untuk nudge (idempoten).'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { event: { type: 'string', enum: ['shown','opened','dismissed','acted','reduced'] }, category: { type: 'string', enum: ['streak','quests','summary','coach','workout'] } }, required: ['event'] } }
 * #swagger.responses[200] = { description: 'Event berhasil dicatat' }
 */
router.post(
  "/ai-coach/nudges/:id/events",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  nudgeController.event,
);

// Push Devices
/**
 * #swagger.tags = ['Push']
 * #swagger.summary = 'Daftarkan token push perangkat'
 * #swagger.description = 'Upsert token Expo push untuk perangkat user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { deviceId: { type: 'string' }, expoPushToken: { type: 'string' }, platform: { type: 'string', enum: ['ios', 'android'] }, locale: { type: 'string' }, timezone: { type: 'string' } }, required: ['deviceId', 'expoPushToken', 'platform'] } }
 * #swagger.responses[200] = { description: 'Token push terdaftar' }
 * #swagger.responses[400] = { description: 'Payload tidak valid' }
 */
router.put(
  "/push/devices",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  pushDeviceController.register,
);

/**
 * #swagger.tags = ['Push']
 * #swagger.summary = 'Nonaktifkan token push perangkat'
 * #swagger.description = 'Dipanggil saat logout agar perangkat tidak menerima push akun sebelumnya.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'deviceId', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.responses[200] = { description: 'Token push dinonaktifkan' }
 */
router.delete(
  "/push/devices/:deviceId",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  pushDeviceController.unregister,
);

/**
 * #swagger.tags = ['Push']
 * #swagger.summary = 'Kirim push notifikasi test (admin)'
 * #swagger.description = 'Mengirim push notifikasi manual ke semua device aktif milik user target. Untuk pengujian dari Swagger/CMS.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = {
 *   required: true,
 *   schema: {
 *     type: 'object',
 *     properties: {
 *       userId: { type: 'string', description: 'ID user tujuan' },
 *       title: { type: 'string', description: 'Judul notifikasi' },
 *       body: { type: 'string', description: 'Isi notifikasi' },
 *       channelId: { type: 'string', enum: ['streak', 'quests', 'summary', 'coach'], description: 'Channel Android (opsional)' },
 *       deepLink: { type: 'string', description: 'Path dalam app saat notifikasi diklik (opsional)' }
 *     },
 *     required: ['userId', 'title', 'body']
 *   }
 * }
 * #swagger.responses[200] = { description: 'Push test dikirim (lihat sent/failed/skipped)' }
 * #swagger.responses[400] = { description: 'Payload tidak valid' }
 */
router.post(
  "/push/test",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  pushDeviceController.testSend,
);

/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Trigger nudge in-app (admin, untuk test UI)'
 * #swagger.description = 'Membuat nudge in-app langsung untuk user target agar bubble coach muncul di app. Hanya untuk pengujian.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = {
 *   required: true,
 *   schema: {
 *     type: 'object',
 *     properties: {
 *       userId: { type: 'string', description: 'ID user tujuan' },
 *       code: { type: 'string', description: 'Kode nudge (contoh: STREAK_AT_RISK, workout_done, level_close)' }
 *     },
 *     required: ['userId']
 *   }
 * }
 * #swagger.responses[200] = { description: 'Nudge dibuat' }
 */
router.post(
  "/admin/nudges/trigger",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  nudgeController.trigger,
);

// Workout Sessions
/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Simpan sesi workout'
 * #swagger.description = 'Menyimpan sesi latihan secara idempotent berdasarkan user dan clientId.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Sesi tersimpan' }
 */
router.post(
  "/workouts/sessions",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  workoutController.createSession,
);

/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Ambil riwayat sesi workout'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get(
  "/workouts/sessions",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  workoutController.listSessions,
);

/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Ambil detail sesi workout'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get(
  "/workouts/sessions/:id",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  workoutController.getSession,
);

/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Hapus sesi workout'
 * #swagger.description = 'Menghapus sesi tanpa mengembalikan XP atau streak. Personal record dihitung ulang.'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.delete(
  "/workouts/sessions/:id",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  workoutController.deleteSession,
);

/**
 * #swagger.tags = ['Exercise']
 * #swagger.summary = 'Ambil performa latihan terakhir'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get(
  "/exercises/:exerciseId/last-performance",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  workoutController.lastPerformance,
);

/**
 * #swagger.tags = ['Exercise']
 * #swagger.summary = 'Ambil progres latihan'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get(
  "/exercises/:exerciseId/progress",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  workoutController.progress,
);

/**
 * #swagger.tags = ['Streak']
 * #swagger.summary = 'Ambil status streak efektif'
 * #swagger.description = 'Mengembalikan streak saat ini, longest streak, freeze, at-risk, todayDone, dan tanggal aktif 28 hari.'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get(
  "/streak",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  streakController.getStatus,
);

/**
 * #swagger.tags = ['Summary']
 * #swagger.summary = 'Ambil ringkasan mingguan'
 * #swagger.description = 'Mengembalikan ringkasan aktivitas mingguan (Senin–Minggu) dalam timezone user, termasuk perbandingan dengan minggu sebelumnya.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{
   name: 'weekStart',
   in: 'query',
   required: true,
   type: 'string',
   description: 'Awal minggu dalam format YYYY-MM-DD (Senin), tidak boleh di masa depan'
 }]
 * #swagger.responses[200] = { description: 'Ringkasan mingguan berhasil diambil' }
 * #swagger.responses[400] = { description: 'weekStart tidak valid atau di masa depan' }
 */
router.get(
  "/summary/weekly",
  authMiddleware,
  aclMiddleware(["ADMIN", "MEMBER"]),
  summaryController.getWeekly,
);

router.get("/faq", authMiddleware, faqController.getAll);

router.get(
  "/faq/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  faqController.getById,
);

/**
 * #swagger.tags = ['FAQ']
 * #swagger.summary = 'Create FAQ'
 * #swagger.description = 'Membuat FAQ baru.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = {
 *   required: true,
 *   schema: {
 *     type: 'object',
 *     properties: {
 *       question: {
 *         type: 'string',
 *         example: 'Apa itu BoFitXP?'
 *       },
 *       answer: {
 *         type: 'string',
 *         example: 'BoFitXP adalah aplikasi fitness berbasis gamifikasi.'
 *       },
 *       status: {
 *         type: 'boolean',
 *         example: true
 *       }
 *     },
 *     required: ['question', 'answer']
 *   }
 * }
 * #swagger.responses[200] = { description: 'FAQ berhasil dibuat' }
 * #swagger.responses[400] = { description: 'Payload tidak valid atau question sudah digunakan' }
 * #swagger.responses[401] = { description: 'Unauthorized' }
 * #swagger.responses[403] = { description: 'Forbidden - Admin only' }
 */
router.post(
  "/faq",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  faqController.create,
);

router.patch(
  "/faq/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  faqController.update,
);

router.delete(
  "/faq/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  faqController.remove,
);

/**
 * #swagger.tags = ['FAQ']
 * #swagger.summary = 'Ubah status aktif FAQ (admin)'
 * #swagger.description = 'Mengaktifkan atau menonaktifkan FAQ agar tampil atau disembunyi di aplikasi.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { status: { type: 'boolean', description: 'true = aktif / false = nonaktif' } }, required: ['status'] } }
 * #swagger.responses[200] = { description: 'Status FAQ berhasil diubah' }
 * #swagger.responses[400] = { description: 'Payload tidak valid' }
 * #swagger.responses[404] = { description: 'FAQ tidak ditemukan' }
 */
router.patch(
  "/faq/:id/status",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  faqController.toggleStatus,
);

/**
 * #swagger.tags = ['Subscription']
 * #swagger.summary = 'List subscription (admin)'
 * #swagger.description = 'Menampilkan daftar subscription dengan search user, filter source/status, dan pagination.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'page', in: 'query', required: false, schema: { type: 'integer' } }, { name: 'limit', in: 'query', required: false, schema: { type: 'integer' } }, { name: 'search', in: 'query', required: false, schema: { type: 'string' } }, { name: 'source', in: 'query', required: false, schema: { type: 'string', enum: ['ADMIN_GRANT', 'GOOGLE_PLAY', 'APP_STORE'] } }, { name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['active', 'expired'] } }]
 * #swagger.responses[200] = { description: 'Daftar subscription berhasil diambil' }
 */
router.get(
  "/subs",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.getAll,
);

/**
 * #swagger.tags = ['Subscription']
 * #swagger.summary = 'Detail subscription (admin)'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.responses[200] = { description: 'Detail subscription berhasil diambil' }
 */
router.get(
  "/subs/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.getById,
);

/**
 * #swagger.tags = ['Subscription']
 * #swagger.summary = 'Create subscription (admin)'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { userId: { type: 'string' }, source: { type: 'string', enum: ['ADMIN_GRANT', 'GOOGLE_PLAY', 'APP_STORE'] }, startsAt: { type: 'string', format: 'date-time' }, expiresAt: { type: 'string', format: 'date-time' } }, required: ['userId', 'expiresAt'] } }
 * #swagger.responses[200] = { description: 'Subscription berhasil dibuat' }
 */
router.post(
  "/subs",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.create,
);

/**
 * #swagger.tags = ['Subscription']
 * #swagger.summary = 'Update subscription (admin)'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.responses[200] = { description: 'Subscription berhasil diperbarui' }
 */
router.patch(
  "/subs/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.update,
);

/**
 * #swagger.tags = ['Subscription']
 * #swagger.summary = 'Delete subscription (admin)'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.responses[200] = { description: 'Subscription berhasil dihapus' }
 */
router.delete(
  "/subs/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.remove,
);

router.post(
  "/subs/admin/grant/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.grant,
);
router.delete(
  "/subs/admin/revoke/:id",
  authMiddleware,
  aclMiddleware(["ADMIN"]),
  subscriptionController.revoke,
);
export default router;
