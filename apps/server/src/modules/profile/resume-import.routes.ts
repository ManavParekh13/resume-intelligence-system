import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { resumeImportController } from './resume-import.controller';

const router = Router();

const storageDir = process.env.STORAGE_DIR
  ? path.resolve(process.env.STORAGE_DIR)
  : path.resolve(process.cwd(), 'storage');
const uploadDir = path.join(storageDir, 'temp', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.pdf';
    const cleanBase = path
      .basename(file.originalname, rawExt)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `resume-import-${cleanBase}-${uniqueSuffix}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error(`Invalid file extension '${ext}'. Only PDF and DOCX files are allowed.`));
    }
    cb(null, true);
  },
});

// Upload and parse resume
router.post('/', upload.single('file'), (req, res) => resumeImportController.importResume(req, res));

// List historical imports
router.get('/', (req, res) => resumeImportController.listImports(req, res));

// Confirmation endpoints (supports both /:id/confirm and /confirm with id in body)
router.post('/confirm', (req, res) => resumeImportController.confirmImport(req, res));
router.post('/:id/confirm', (req, res) => resumeImportController.confirmImport(req, res));

// Rejection endpoints
router.post('/reject', (req, res) => resumeImportController.rejectImport(req, res));
router.post('/:id/reject', (req, res) => resumeImportController.rejectImport(req, res));

// Review / View endpoints
router.get('/:id', (req, res) => resumeImportController.getImportReview(req, res));
router.get('/:id/review', (req, res) => resumeImportController.getImportReview(req, res));

export default router;
