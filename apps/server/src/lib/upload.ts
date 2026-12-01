import fs from 'fs';
import path from 'path';
import multer from 'multer';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Max upload size for resumes / job descriptions. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function getUploadDir(): string {
  const storageDir = process.env.STORAGE_DIR
    ? path.resolve(process.env.STORAGE_DIR)
    : path.resolve(process.cwd(), 'storage');
  const dir = path.join(storageDir, 'temp', 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Error with an HTTP status, understood by the global error handler. */
export function httpError(statusCode: number, code: string, message: string): Error {
  return Object.assign(new Error(message), { statusCode, code });
}

interface UploadOptions {
  /** Lower-case extensions including the dot, e.g. ['.pdf', '.docx'] */
  allowedExtensions: string[];
  /** Optional MIME allow-list (any `text/*` is accepted when allowText is true). */
  allowedMimeTypes?: string[];
  allowText?: boolean;
  filePrefix: string;
}

/**
 * Single-file upload middleware for field "file".
 * Uploaded files are personal data: the temp file is deleted as soon as the response finishes
 * (success, error or client disconnect), so nothing uploaded is ever kept on disk.
 */
export function singleFileUpload(options: UploadOptions): RequestHandler[] {
  const allowedExt = new Set(options.allowedExtensions);
  const allowedMime = new Set(options.allowedMimeTypes || []);

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, getUploadDir()),
      filename: (_req, file, cb) => {
        const rawExt = path.extname(file.originalname).toLowerCase();
        const safeExt = allowedExt.has(rawExt) ? rawExt : options.allowedExtensions[0];
        const cleanBase = path.basename(file.originalname, rawExt).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50);
        cb(null, `${options.filePrefix}-${cleanBase}-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
      },
    }),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!allowedExt.has(ext)) {
        return cb(httpError(400, 'INVALID_UPLOAD', `Invalid file extension '${ext}'. Allowed: ${options.allowedExtensions.join(', ')}.`));
      }
      const mime = file.mimetype.toLowerCase();
      if (allowedMime.size > 0 && !allowedMime.has(mime) && !(options.allowText && mime.startsWith('text/'))) {
        return cb(httpError(400, 'INVALID_UPLOAD', `Invalid MIME type '${mime}'.`));
      }
      cb(null, true);
    },
  }).single('file');

  const deleteAfterResponse = (req: Request, res: Response, next: NextFunction) => {
    res.on('close', () => {
      const filePath = req.file?.path;
      if (filePath) fs.rm(filePath, { force: true }, () => undefined);
    });
    next();
  };

  const translateMulterErrors = (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        return next(
          err.code === 'LIMIT_FILE_SIZE'
            ? httpError(413, 'FILE_TOO_LARGE', `File exceeds the ${MAX_UPLOAD_BYTES / 1024 / 1024} MB limit.`)
            : httpError(400, 'INVALID_UPLOAD', err.message)
        );
      }
      next(err as Error | undefined);
    });
  };

  return [deleteAfterResponse, translateMulterErrors];
}
