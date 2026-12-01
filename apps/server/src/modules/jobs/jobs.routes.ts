import { Router } from 'express';
import { singleFileUpload } from '../../lib/upload';
import { jobsController } from './jobs.controller';

const router = Router();

// Job description uploads: deleted from disk as soon as the response finishes
const jdUpload = singleFileUpload({
  allowedExtensions: ['.pdf', '.docx', '.txt'],
  allowedMimeTypes: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
  allowText: true,
  filePrefix: 'jd',
});

// Routes
router.post('/extract-file', ...jdUpload, (req, res) => jobsController.extractFromFile(req, res));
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
