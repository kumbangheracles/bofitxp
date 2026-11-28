import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { Readable } from "stream";
import {
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_CLOUD_NAME,
} from "./env";
import logger from "./pino";

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});

export type CloudinaryUploadResult = Pick<
  UploadApiResponse,
  "secure_url" | "public_id" | "width" | "height" | "format" | "bytes"
>;

/**
 * Upload image buffer (dari multer.memoryStorage) ke Cloudinary.
 * Hasil dikembalikan sebagai secure_url yang bisa disimpan ke avatarUrl user.
 */
export const uploadBufferToCloudinary = (
  buffer: Buffer,
  originalname: string,
  folder = "bofitxp/avatars",
): Promise<CloudinaryUploadResult> => {
  return new Promise((resolve, reject) => {
    const safeName = originalname
      .replace(/[^a-zA-Z0-9.\-_]/g, "_")
      .slice(0, 60);
    const publicId = `${folder}/${Date.now()}-${safeName}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
        transformation: [
          { width: 500, height: 500, crop: "fill", gravity: "face" },
          { quality: "auto", fetch_format: "auto" },
        ],
      },
      (error, result) => {
        if (error || !result) {
          logger.error({ err: error, publicId }, "Cloudinary upload failed");
          return reject(
            error ?? new Error("Cloudinary upload returned no result"),
          );
        }
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      },
    );

    Readable.from(buffer).pipe(uploadStream);
  });
};

/**
 * Hapus gambar dari Cloudinary berdasarkan public_id (opsional, untuk ganti avatar lama).
 */
export const deleteFromCloudinary = async (
  publicId: string,
): Promise<unknown> => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    logger.info({ publicId, result }, "Cloudinary image deleted");
    return result;
  } catch (error) {
    logger.error({ err: error, publicId }, "Failed delete cloudinary image");
    throw error;
  }
};

export { cloudinary };
