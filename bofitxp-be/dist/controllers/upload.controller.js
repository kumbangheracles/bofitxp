"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_service_1 = require("../services/user.service");
const jwt_1 = require("../utils/jwt");
const response_1 = __importDefault(require("../utils/response"));
const pino_1 = __importDefault(require("../utils/pino"));
const cloudinary_1 = require("../utils/cloudinary");
const otpGuard_1 = require("../utils/otpGuard");
const userService = new user_service_1.UserService();
const buildUserToken = (user, sessionId) => (0, jwt_1.generateToken)({
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    isVerified: user.isVerified,
    gender: user.gender ?? null,
    age: user.age ?? null,
    level: user.level,
    streak: user.streak,
    avatarUrl: user.avatarUrl ?? null,
    xp: user.xp,
    target_final: user.target_final ?? null,
    createdAt: user.createdAt,
    body_height: user.body_height,
    body_weight: user.body_weight,
    body_mass_index: user.body_mass_index,
    sessionId,
});
exports.default = {
    async uploadAvatar(req, res) {
        const userId = req.user?.id;
        const file = req.file;
        if (!file) {
            return response_1.default.error(res, new otpGuard_1.AppValidationError("No file uploaded", "NO_FILE_UPLOADED"), "No file uploaded");
        }
        try {
            const uploaded = await (0, cloudinary_1.uploadBufferToCloudinary)(file.buffer, file.originalname);
            const { updatedUser } = await userService.update({ avatarUrl: uploaded.secure_url }, userId);
            const token = buildUserToken(updatedUser, req.user?.sessionId);
            pino_1.default.info({ userId, publicId: uploaded.public_id, secure_url: uploaded.secure_url }, "Avatar uploaded successfully");
            return response_1.default.success(res, {
                updatedUser,
                token,
                avatarUrl: uploaded.secure_url,
                public_id: uploaded.public_id,
            }, "Avatar uploaded successfully");
        }
        catch (error) {
            pino_1.default.error({ err: error, userId, filename: file.originalname }, "Failed upload avatar");
            return response_1.default.error(res, error, "Failed upload avatar");
        }
    },
};
