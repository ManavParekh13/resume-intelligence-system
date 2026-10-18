import { Router } from 'express';
import { auditController } from './audit.controller';

const router = Router();

router.get('/', (req, res, next) => auditController.getLogs(req, res, next));

export default router;
