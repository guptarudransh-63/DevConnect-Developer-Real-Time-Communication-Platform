import { Router } from 'express';
import * as uploadController from '../controllers/uploadController.js';
import { authenticate } from '../middleware/auth.js';
import { uploadAttachment } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);

router.post('/', uploadAttachment.single('file'), uploadController.uploadFile);

export default router;
