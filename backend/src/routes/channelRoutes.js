import { Router } from 'express';
import * as channelController from '../controllers/channelController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createChannelSchema,
  updateChannelSchema,
  sendMessageSchema,
  markReadSchema,
} from '../validation/schemas.js';

const router = Router();

router.use(authenticate);

// Server-scoped channel creation and listing
router.get('/server/:id', channelController.getChannels);
router.post('/server/:id', validate(createChannelSchema), channelController.createChannel);

// Channel-scoped operations
router.patch('/:id', validate(updateChannelSchema), channelController.updateChannel);
router.delete('/:id', channelController.deleteChannel);

// Messages within channel
router.get('/:id/messages', channelController.getChannelMessages);
router.post('/:id/messages', validate(sendMessageSchema), channelController.sendChannelMessage);

// Unread tracking & pins
router.post('/:id/read', validate(markReadSchema), channelController.markChannelRead);
router.get('/:id/unread', channelController.getChannelUnread);
router.get('/:id/pins', channelController.getPinnedMessages);

// Permission Overrides
router.post('/:id/overrides', channelController.setPermissionOverride);

export default router;
