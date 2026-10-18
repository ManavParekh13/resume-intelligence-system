import { Router } from 'express';
import { versionsController } from './versions.controller';

const router = Router();

router.get('/diff', (req, res, next) => versionsController.diffVersions(req, res, next));
router.get('/', (req, res, next) => versionsController.getAllVersions(req, res, next));
router.get('/:id', (req, res, next) => versionsController.getVersionById(req, res, next));

export default router;
