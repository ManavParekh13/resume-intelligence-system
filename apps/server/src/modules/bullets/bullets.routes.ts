import { Router } from 'express';
import { bulletsController } from './bullets.controller';

const router = Router();

router.get('/', (req, res, next) => bulletsController.searchBullets(req, res, next));
router.post('/', (req, res, next) => bulletsController.saveBullet(req, res, next));
router.post('/validate-reuse', (req, res, next) => bulletsController.validateForReuse(req, res, next));
router.get('/:id', (req, res, next) => bulletsController.getBulletById(req, res, next));
router.put('/:id', (req, res, next) => bulletsController.updateBullet(req, res, next));
router.delete('/:id', (req, res, next) => bulletsController.deleteBullet(req, res, next));

export default router;
