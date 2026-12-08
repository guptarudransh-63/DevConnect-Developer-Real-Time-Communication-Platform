import { Router } from 'express';
import * as messageController from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { editMessageSchema, reactionSchema } from '../validation/schemas.js';

const router = Router();

router.use(authenticate);

router.patch('/:id', validate(editMessageSchema), messageController.editMessage);
router.delete('/:id', messageController.deleteMessage);
router.post('/:id/reactions', validate(reactionSchema), messageController.toggleReaction);
router.post('/:id/pin', messageController.togglePin);

export default router;
