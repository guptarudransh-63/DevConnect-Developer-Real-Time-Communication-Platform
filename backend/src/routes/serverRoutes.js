import { Router } from 'express';
import * as serverController from '../controllers/serverController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createServerSchema,
  updateServerSchema,
  createRoleSchema,
  updateRoleSchema,
  createInviteSchema,
} from '../validation/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', serverController.getServers);
router.post('/', validate(createServerSchema), serverController.createServer);
router.get('/:id', serverController.getServerById);
router.patch('/:id', validate(updateServerSchema), serverController.updateServer);
router.delete('/:id', serverController.deleteServer);
router.post('/:id/leave', serverController.leaveServer);
router.get('/:id/members', serverController.getMembers);

// Invitations
router.post('/:id/invitations', validate(createInviteSchema), serverController.createInvitation);
router.post('/invitations/:code/redeem', serverController.redeemInvitation);

// Roles
router.get('/:id/roles', serverController.getRoles);
router.post('/:id/roles', validate(createRoleSchema), serverController.createRole);
router.patch('/roles/:id', validate(updateRoleSchema), serverController.updateRole);
router.patch('/:id/members/:userId/roles', serverController.updateMemberRoles);

export default router;
