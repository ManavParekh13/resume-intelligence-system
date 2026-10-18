import { Router } from 'express';
import { templatesController } from './templates.controller';

const router = Router();

router.get('/', (req, res) => templatesController.getTemplates(req, res));
router.get('/active', (req, res) => templatesController.getActiveTemplate(req, res));
router.put('/:id', (req, res) => templatesController.updateTemplate(req, res));
router.post('/:id/activate', (req, res) => templatesController.activateTemplate(req, res));

export default router;
