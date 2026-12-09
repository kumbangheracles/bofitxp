"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cloudinary = exports.deleteFromCloudinary = exports.uploadBufferToCloudinary = void 0;
const cloudinary_1 = require("cloudinary");
Object.defineProperty(exports, "cloudinary", { enumerable: true, get: function () { return cloudinary_1.v2; } });
const stream_1 = require("stream");
const env_1 = require("./env");
const pino_1 = __importDefault(require("./pino"));
cloudinary_1.v2.config({
    cloud_name: env_1.CLOUDINARY_CLOUD_NAME,
    api_key: env_1.CLOUDINARY_API_KEY,
    api_secret: env_1.CLOUDINARY_API_SECRET,
    secure: true,
});
/**
 * Upload image buffer (dari multer.memoryStorage) ke Cloudinary.
 * Hasil dikembalikan sebagai secure_url yang bisa disimpan ke avatarUrl user.
 */
const uploadBufferToCloudinary = (buffer, originalname, folder = "bofitxp/avatars") => {
    return new Promise((resolve, reject) => {
        const safeName = originalname
            .replace(/[^a-zA-Z0-9.\-_]/g, "_")
            .slice(0, 60);
        const publicId = `${folder}/${Date.now()}-${safeName}`;
        const uploadStream = cloudinary_1.v2.uploader.upload_stream({
            folder,
            public_id: publicId,
            resource_type: "image",
            transformation: [
                { width: 500, height: 500, crop: "fill", gravity: "face" },
                { quality: "auto", fetch_format: "auto" },
            ],
        }, (error, result) => {
            if (error || !result) {
                pino_1.default.error({ err: error, publicId }, "Cloudinary upload failed");
                return reject(error ?? new Error("Cloudinary upload returned no result"));
            }
            resolve({
                secure_url: result.secure_url,
                public_id: result.public_id,
                width: result.width,
                height: result.height,
                format: result.format,
                bytes: result.bytes,
            });
        });
        stream_1.Readable.from(buffer).pipe(uploadStream);
    });
};
exports.uploadBufferToCloudinary = uploadBufferToCloudinary;
/**
 * Hapus gambar dari Cloudinary berdasarkan public_id (opsional, untuk ganti avatar lama).
 */
const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary_1.v2.uploader.destroy(publicId);
        pino_1.default.info({ publicId, result }, "Cloudinary image deleted");
        return result;
    }
    catch (error) {
        pino_1.default.error({ err: error, publicId }, "Failed delete cloudinary image");
        throw error;
    }
};
exports.deleteFromCloudinary = deleteFromCloudinary;
