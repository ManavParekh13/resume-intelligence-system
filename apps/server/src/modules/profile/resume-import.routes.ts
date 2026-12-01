import { Router } from 'express';
import { singleFileUpload } from '../../lib/upload';
import { resumeImportController } from './resume-import.controller';

const router = Router();

// Resume uploads: PDF/DOCX only, deleted from disk as soon as the response finishes
const resumeUpload = singleFileUpload({ allowedExtensions: ['.pdf', '.docx'], filePrefix: 'resume-import' });

// Upload and parse resume
router.post('/', ...resumeUpload, (req, res) => resumeImportController.importResume(req, res));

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
