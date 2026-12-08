import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/search', userController.searchUsers);
router.get('/:id/presence', userController.getUserPresence);
router.patch('/me/status', userController.updateStatus);

export default router;
