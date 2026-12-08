import { Router } from 'express';
import * as conversationController from '../controllers/conversationController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createConversationSchema,
  sendMessageSchema,
  markReadSchema,
} from '../validation/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', conversationController.getConversations);
router.post('/', validate(createConversationSchema), conversationController.getOrCreateConversation);
router.get('/:id/messages', conversationController.getConversationMessages);
router.post('/:id/messages', validate(sendMessageSchema), conversationController.sendConversationMessage);
router.post('/:id/read', validate(markReadSchema), conversationController.markConversationRead);

export default router;
