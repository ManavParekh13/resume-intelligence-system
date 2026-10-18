import { Router } from 'express';
import { resumeProfileController } from './resume-profile.controller';

const router = Router();

router.get('/', (req, res, next) => resumeProfileController.getAllProfiles(req, res, next));
router.post('/', (req, res, next) => resumeProfileController.createProfile(req, res, next));
router.get('/:id', (req, res, next) => resumeProfileController.getProfileById(req, res, next));
router.put('/:id', (req, res, next) => resumeProfileController.updateProfile(req, res, next));
router.delete('/:id', (req, res, next) => resumeProfileController.deleteProfile(req, res, next));
router.get('/:id/versions', (req, res, next) => resumeProfileController.getProfileVersions(req, res, next));

export default router;
