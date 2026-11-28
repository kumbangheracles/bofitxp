import path from "path";
import multer from "multer";
import { AppValidationError } from "../utils/otpGuard";

const storage = multer.memoryStorage();

const ALLOWED_EXT = /jpeg|jpg|png|webp/;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const extname = ALLOWED_EXT.test(
    path.extname(file.originalname).toLowerCase(),
  );
  const mimetype = ALLOWED_EXT.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(
      new AppValidationError(
        "Only image files (jpg, jpeg, png, webp) are allowed",
        "INVALID_FILE_TYPE",
      ),
    );
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

export const uploadSingle = (fieldName: string) => upload.single(fieldName);
