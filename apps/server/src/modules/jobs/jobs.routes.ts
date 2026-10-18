import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { jobsController } from './jobs.controller';

const router = Router();

// Configure safe temporary file upload directory using central storage path
const storageDir = process.env.STORAGE_DIR
  ? path.resolve(process.env.STORAGE_DIR)
  : path.resolve(process.cwd(), 'storage');
const uploadDir = path.join(storageDir, 'temp', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.txt';
    const cleanBase = path.basename(file.originalname, rawExt)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${cleanBase}-${uniqueSuffix}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error(`Invalid file extension '${ext}'. Only PDF, DOCX, and TXT files are allowed.`));
    }

    if (!ALLOWED_MIME_TYPES.has(mime) && !mime.startsWith('text/')) {
      return cb(new Error(`Invalid MIME type '${mime}'. Only PDF, DOCX, and text files are allowed.`));
    }

    cb(null, true);
  },
});

// Routes
router.post('/extract-file', upload.single('file'), (req, res) => jobsController.extractFromFile(req, res));
router.post('/save-jd', (req, res) => jobsController.saveJobDescription(req, res));
router.post('/analyze-jd', (req, res) => jobsController.analyzeJD(req, res));
router.post('/strategy', (req, res) => jobsController.getResumeStrategy(req, res));
router.post('/rank-projects', (req, res) => jobsController.rankProjects(req, res));
router.post('/optimize-bullets', (req, res) => jobsController.optimizeBullets(req, res));
router.post('/verify', (req, res) => jobsController.verifyContent(req, res));
router.post('/generate-resume', (req, res) => jobsController.generateResume(req, res));
router.post('/tailor-resume', (req, res) => jobsController.tailorResume(req, res));
router.get('/resumes', (req, res) => jobsController.getResumes(req, res));
router.get('/resumes/:id', (req, res) => jobsController.getResumeById(req, res));
router.get('/download/:type/:fileName', (req, res) => jobsController.downloadFile(req, res));
router.get('/providers', (req, res) => jobsController.getProviders(req, res));

// V2 Job Workspace Routes
router.get('/list', (req, res) => jobsController.getAllJobs(req, res));
router.get('/:id/workspace', (req, res) => jobsController.getJobWorkspace(req, res));
router.get('/:id/coverage', (req, res) => jobsController.getJobCoverage(req, res));
router.get('/:id/ats-history', (req, res) => jobsController.getJobAtsHistory(req, res));

export default router;
