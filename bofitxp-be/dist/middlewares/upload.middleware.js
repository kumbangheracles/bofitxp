"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadSingle = exports.upload = void 0;
const path_1 = __importDefault(require("path"));
const multer_1 = __importDefault(require("multer"));
const otpGuard_1 = require("../utils/otpGuard");
const storage = multer_1.default.memoryStorage();
const ALLOWED_EXT = /jpeg|jpg|png|webp/;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const fileFilter = (_req, file, cb) => {
    const extname = ALLOWED_EXT.test(path_1.default.extname(file.originalname).toLowerCase());
    const mimetype = ALLOWED_EXT.test(file.mimetype);
    if (extname && mimetype) {
        cb(null, true);
    }
    else {
        cb(new otpGuard_1.AppValidationError("Only image files (jpg, jpeg, png, webp) are allowed", "INVALID_FILE_TYPE"));
    }
};
exports.upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
});
const uploadSingle = (fieldName) => exports.upload.single(fieldName);
exports.uploadSingle = uploadSingle;
