"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_controller_1 = __importDefault(require("../controllers/auth.controller"));
const auth_middleware_1 = __importDefault(require("../middlewares/auth.middleware"));
const otpRateLimit_middleware_1 = __importDefault(require("../middlewares/otpRateLimit.middleware"));
const user_controller_1 = __importDefault(require("../controllers/user.controller"));
const userQuest_controller_1 = __importDefault(require("../controllers/userQuest.controller"));
const customRoutineExercise_controller_1 = __importDefault(require("../controllers/customRoutineExercise.controller"));
const aiCoach_controller_1 = __importDefault(require("../controllers/aiCoach.controller"));
const upload_controller_1 = __importDefault(require("../controllers/upload.controller"));
const upload_middleware_1 = require("../middlewares/upload.middleware");
const acl_middleware_1 = __importDefault(require("../middlewares/acl.middleware"));
const workout_controller_1 = __importDefault(require("../controllers/workout.controller"));
const streak_controller_1 = __importDefault(require("../controllers/streak.controller"));
const router = express_1.default.Router();
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Register user baru'
 * #swagger.description = 'Membuat akun baru.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/RegisterRequest' } }
 * #swagger.responses[200] = { description: 'Registrasi berhasil' }
 * #swagger.responses[400] = { description: 'Registrasi gagal' }
 */
router.post("/auth/register", auth_controller_1.default.register);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Login user'
 * #swagger.description = 'Login dengan email dan password untuk mendapatkan token JWT.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/LoginRequest' } }
 * #swagger.responses[200] = { description: 'Login berhasil' }
 * #swagger.responses[403] = { description: 'User tidak ditemukan / password salah' }
 */
router.post("/auth/login", auth_controller_1.default.login);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Login admin'
 * #swagger.description = 'Login dengan email dan password untuk mendapatkan token JWT.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/LoginRequest' } }
 * #swagger.responses[200] = { description: 'Login berhasil' }
 * #swagger.responses[403] = { description: 'User tidak ditemukan / password salah' }
 */
router.post("/admin/auth/login", auth_controller_1.default.login);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Heart Beat'
 * #swagger.description = 'Refresh state react'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/LoginRequest' } }
 * #swagger.responses[200] = { description: 'success' }
 * #swagger.responses[403] = { description: 'User tidak ditemukan' }
 */
router.post("/auth/heartbeat", auth_middleware_1.default, auth_controller_1.default.heartbeat);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Aktivasi akun'
 * #swagger.description = 'Verifikasi akun menggunakan kode aktivasi.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ActivationRequest' } }
 * #swagger.responses[200] = { description: 'Akun berhasil diaktifkan' }
 * #swagger.responses[400] = { description: 'Kode aktivasi tidak valid' }
 */
router.post("/auth/activation", auth_controller_1.default.activation);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Kirim ulang kode aktivasi'
 * #swagger.description = 'Mengirim ulang kode aktivasi ke email pengguna.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ResendActivationRequest' } }
 * #swagger.responses[200] = { description: 'Kode aktivasi berhasil dikirim' }
 */
router.post("/auth/resend-activation", auth_controller_1.default.resendActivationCode);
/**
 * #swagger.tags = ['Auth']
 * #swagger.summary = 'Ambil profil user'
 * #swagger.description = 'Mengambil data user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Profil berhasil diambil' }
 * #swagger.responses[404] = { description: 'User belum aktif' }
 */
router.get("/auth/me", auth_middleware_1.default, auth_controller_1.default.me);
// User
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Get All User'
 * #swagger.description = 'Menampilkan Semua User'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/get-all' } }
 * #swagger.responses[200] = { description: 'Success get all users' }
 */
router.get("/user", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN"]), user_controller_1.default.getAllUser);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Create user baru (admin)'
 * #swagger.description = 'Membuat user baru melalui CMS oleh admin.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'User berhasil dibuat' }
 * #swagger.responses[400] = { description: 'Gagal membuat user' }
 */
router.post("/user", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN"]), user_controller_1.default.createUser);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Update user oleh id (admin)'
 * #swagger.description = 'Memperbarui data user berdasarkan id oleh admin.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'User berhasil diperbarui' }
 */
router.patch("/user/:id", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN"]), user_controller_1.default.updateUserById);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Delete user oleh id (admin)'
 * #swagger.description = 'Menghapus user berdasarkan id oleh admin.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'User berhasil dihapus' }
 */
router.delete("/user/:id", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN"]), user_controller_1.default.deleteUser);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Kirim OTP konfirmasi'
 * #swagger.description = 'Mengirimkan kode OTP ke email untuk konfirmasi data user.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/OtpRequest' } }
 * #swagger.responses[200] = { description: 'OTP berhasil dikirim' }
 */
router.post("/user/send-otp-confirmation-code", otpRateLimit_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), user_controller_1.default.sendOtpConfirmationCode);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Kirim ulang OTP konfirmasi'
 * #swagger.description = 'Mengirim ulang OTP konfirmasi ke email user.'
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/OtpRequest' } }
 * #swagger.responses[200] = { description: 'OTP berhasil dikirim ulang' }
 */
router.post("/user/resend-otp-confirmation-code", otpRateLimit_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), user_controller_1.default.resendOtpConfirmationCode);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Minta perubahan email'
 * #swagger.description = 'Meminta kode OTP untuk mengganti email user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/EmailChangeRequest' } }
 * #swagger.responses[200] = { description: 'Permintaan perubahan email berhasil dibuat' }
 */
router.post("/user/request-email-change", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), user_controller_1.default.requestEmailChange);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Konfirmasi perubahan email'
 * #swagger.description = 'Mengonfirmasi perubahan email dengan OTP.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ConfirmEmailChangeRequest' } }
 * #swagger.responses[200] = { description: 'Perubahan email berhasil dikonfirmasi' }
 */
router.post("/user/confirm-email-change", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), user_controller_1.default.confirmEmailChange);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Ubah password'
 * #swagger.description = 'Mengubah password user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/ChangePasswordRequest' } }
 * #swagger.responses[200] = { description: 'Password berhasil diperbarui' }
 */
router.patch("/user/change-password", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), user_controller_1.default.changePassword);
/**
 * #swagger.tags = ['User']
 * #swagger.summary = 'Update profil user'
 * #swagger.description = 'Memperbarui profil user yang sedang login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { $ref: '#/components/schemas/UserUpdateRequest' } }
 * #swagger.responses[200] = { description: 'Profil berhasil diperbarui' }
 */
router.patch("/user-update", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), user_controller_1.default.updateUser);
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
router.post("/user/upload-avatar", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), (0, upload_middleware_1.uploadSingle)("avatar"), upload_controller_1.default.uploadAvatar);
// Quests
/**
 * #swagger.tags = ['User Quests']
 * #swagger.summary = 'Generate quest'
 * #swagger.description = 'Membuat quest berdasarkan kategori daily, weekly, atau special.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'quest_category', in: 'query', required: false, schema: { type: 'string', enum: ['daily', 'weekly', 'special'] } }, { name: 'total', in: 'query', required: false, schema: { type: 'integer' } }]
 * #swagger.responses[200] = { description: 'Quest berhasil dibuat' }
 */
router.post("/user-quests/generate", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), userQuest_controller_1.default.generateQuests);
/**
 * #swagger.tags = ['User Quests']
 * #swagger.summary = 'Ambil semua quest user'
 * #swagger.description = 'Menampilkan daftar quest user sesuai kategori.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'quest_category', in: 'query', required: false, schema: { type: 'string', enum: ['daily', 'weekly', 'special'] } }]
 * #swagger.responses[200] = { description: 'Daftar quest berhasil diambil' }
 */
router.get("/user-quests", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), userQuest_controller_1.default.getAll);
/**
 * #swagger.tags = ['User Quests']
 * #swagger.summary = 'Selesaikan quest'
 * #swagger.description = 'Menandai quest tertentu sebagai selesai.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.parameters = [{ name: 'userQuestId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'questId', in: 'path', required: true, schema: { type: 'string' } }]
 * #swagger.responses[200] = { description: 'Quest berhasil diselesaikan' }
 */
router.patch("/user-quests/:userQuestId/:questId", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), userQuest_controller_1.default.finishedQuest);
// Custom Routine Exercise
/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Ambil atau buat custom routine exercise user'
 * #swagger.description = 'Mengambil custom routine exercise milik user login. Jika belum ada, akan dibuat default. Setiap user hanya memiliki 1 custom routine exercise (eksklusif per user).'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise berhasil diambil' }
 */
router.get("/custom-routine-exercise", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), customRoutineExercise_controller_1.default.getOrCreate);
/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Perbarui custom routine exercise user'
 * #swagger.description = 'Memperbarui nama dan daftar exercise custom routine exercise milik user login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.requestBody = { required: true, schema: { type: 'object', properties: { name: { type: 'string' }, exercises: { type: 'array', items: { type: 'string' } } } } }
 * #swagger.responses[200] = { description: 'Custom routine exercise berhasil diperbarui' }
 */
router.patch("/custom-routine-exercise", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), customRoutineExercise_controller_1.default.update);
/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Tandai custom routine exercise selesai'
 * #swagger.description = 'Menandai custom routine exercise milik user login sebagai selesai.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise selesai' }
 */
router.patch("/custom-routine-exercise/complete", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), customRoutineExercise_controller_1.default.complete);
/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Buka kembali custom routine exercise'
 * #swagger.description = 'Menghapus tanda selesai pada custom routine exercise milik user login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise dibuka kembali' }
 */
router.patch("/custom-routine-exercise/reopen", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), customRoutineExercise_controller_1.default.reopen);
/**
 * #swagger.tags = ['Custom Routine Exercise']
 * #swagger.summary = 'Hapus custom routine exercise user'
 * #swagger.description = 'Menghapus custom routine exercise milik user login.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Custom routine exercise berhasil dihapus' }
 */
router.delete("/custom-routine-exercise", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), customRoutineExercise_controller_1.default.remove);
/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Buat sesi AI coach baru'
 * #swagger.description = 'Membuat sesi percakapan AI coach untuk user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Sesi berhasil dibuat' }
 */
router.post("/ai-coach/sessions", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), aiCoach_controller_1.default.createSession);
/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil semua sesi AI coach user'
 * #swagger.description = 'Menampilkan semua sesi AI coach milik user.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Sesi berhasil diambil' }
 */
router.get("/ai-coach/sessions", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), aiCoach_controller_1.default.listSessions);
/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Kirim pesan ke AI coach'
 * #swagger.description = 'Mengirim pesan user ke AI coach dan menyimpan balasan AI.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Pesan berhasil dikirim' }
 */
router.post("/ai-coach/sessions/:sessionId/messages", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), aiCoach_controller_1.default.sendMessage);
/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Ambil chat history sesi AI coach'
 * #swagger.description = 'Mengambil semua pesan yang ada di sesi tertentu.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Chat berhasil diambil' }
 */
router.get("/ai-coach/sessions/:sessionId/messages", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), aiCoach_controller_1.default.getMessages);
/**
 * #swagger.tags = ['AI Coach']
 * #swagger.summary = 'Jalankan reminder AI coach otomatis'
 * #swagger.description = 'Memproses user yang menunggak quest dan membuat reminder otomatis.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Reminder berhasil diproses' }
 */
router.post("/ai-coach/reminders/process", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), aiCoach_controller_1.default.processReminders);
// Workout Sessions
/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Simpan sesi workout'
 * #swagger.description = 'Menyimpan sesi latihan secara idempotent berdasarkan user dan clientId.'
 * #swagger.security = [{ "bearerAuth": [] }]
 * #swagger.responses[200] = { description: 'Sesi tersimpan' }
 */
router.post("/workouts/sessions", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), workout_controller_1.default.createSession);
/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Ambil riwayat sesi workout'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get("/workouts/sessions", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), workout_controller_1.default.listSessions);
/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Ambil detail sesi workout'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get("/workouts/sessions/:id", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), workout_controller_1.default.getSession);
/**
 * #swagger.tags = ['Workout']
 * #swagger.summary = 'Hapus sesi workout'
 * #swagger.description = 'Menghapus sesi tanpa mengembalikan XP atau streak. Personal record dihitung ulang.'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.delete("/workouts/sessions/:id", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), workout_controller_1.default.deleteSession);
/**
 * #swagger.tags = ['Exercise']
 * #swagger.summary = 'Ambil performa latihan terakhir'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get("/exercises/:exerciseId/last-performance", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), workout_controller_1.default.lastPerformance);
/**
 * #swagger.tags = ['Exercise']
 * #swagger.summary = 'Ambil progres latihan'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get("/exercises/:exerciseId/progress", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), workout_controller_1.default.progress);
/**
 * #swagger.tags = ['Streak']
 * #swagger.summary = 'Ambil status streak efektif'
 * #swagger.description = 'Mengembalikan streak saat ini, longest streak, freeze, at-risk, todayDone, dan tanggal aktif 28 hari.'
 * #swagger.security = [{ "bearerAuth": [] }]
 */
router.get("/streak", auth_middleware_1.default, (0, acl_middleware_1.default)(["ADMIN", "MEMBER"]), streak_controller_1.default.getStatus);
exports.default = router;
