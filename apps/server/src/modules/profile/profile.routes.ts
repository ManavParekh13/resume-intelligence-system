import { Router } from 'express';
import { profileController } from './profile.controller';
import resumeImportRoutes from './resume-import.routes';

const router = Router();

// Resume Import → Master Profile Bootstrap
router.use('/import-resume', resumeImportRoutes);

router.get('/', (req, res) => profileController.getProfile(req, res));
router.put('/personal', (req, res) => profileController.updatePersonal(req, res));
router.get('/completeness', (req, res) => profileController.getCompleteness(req, res));

// Education
router.post('/education', (req, res) => profileController.addEducation(req, res));
router.put('/education/:id', (req, res) => profileController.updateEducation(req, res));
router.delete('/education/:id', (req, res) => profileController.deleteEducation(req, res));

// Skills
router.post('/skills', (req, res) => profileController.addSkill(req, res));
router.put('/skills/:id', (req, res) => profileController.updateSkill(req, res));
router.delete('/skills/:id', (req, res) => profileController.deleteSkill(req, res));

// Experience
router.post('/experience', (req, res) => profileController.addExperience(req, res));
router.put('/experience/:id', (req, res) => profileController.updateExperience(req, res));
router.delete('/experience/:id', (req, res) => profileController.deleteExperience(req, res));

// Projects
router.post('/projects', (req, res) => profileController.addProject(req, res));
router.put('/projects/:id', (req, res) => profileController.updateProject(req, res));
router.delete('/projects/:id', (req, res) => profileController.deleteProject(req, res));

// Achievements
router.post('/achievements', (req, res) => profileController.addAchievement(req, res));
router.put('/achievements/:id', (req, res) => profileController.updateAchievement(req, res));
router.delete('/achievements/:id', (req, res) => profileController.deleteAchievement(req, res));

// Certifications
router.post('/certifications', (req, res) => profileController.addCertification(req, res));
router.put('/certifications/:id', (req, res) => profileController.updateCertification(req, res));
router.delete('/certifications/:id', (req, res) => profileController.deleteCertification(req, res));

// Leadership
router.post('/leadership', (req, res) => profileController.addLeadership(req, res));
router.put('/leadership/:id', (req, res) => profileController.updateLeadership(req, res));
router.delete('/leadership/:id', (req, res) => profileController.deleteLeadership(req, res));

// Evidence & Verified Claims
router.get('/evidence', (req, res) => profileController.getEvidence(req, res));
router.post('/verified-claims', (req, res) => profileController.addVerifiedClaim(req, res));
router.delete('/verified-claims/:id', (req, res) => profileController.deleteVerifiedClaim(req, res));

export default router;

