import { Router } from 'express';
import { comparisonController } from './comparison.controller';

const router = Router();

router.post('/compare', (req, res, next) => comparisonController.compareProviders(req, res, next));
router.post('/consensus', (req, res, next) => comparisonController.generateConsensus(req, res, next));

export default router;
