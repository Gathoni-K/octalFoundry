import { Router } from 'express';
import * as controller from '../controllers/users.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole, requireOwnerOrRole } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { trackActivity } from '../middleware/trackActivity.js';
import { updateUserSchema, createUserSchema } from '../validations/users.validate.js';

const router = Router();

router.get('/', authMiddleware, requireRole('admin'), controller.getAllUsers);
router.get('/email/:email', authMiddleware, requireRole('admin'), controller.getUserByEmail);
router.post('/', authMiddleware, requireRole('admin'), validate(createUserSchema), controller.createUser);

router.get('/me', authMiddleware, trackActivity('view_dashboard'), controller.getMe as any);
router.patch('/me', authMiddleware, controller.updateMe as any);
router.get('/me/weaknesses', authMiddleware, controller.getMyWeaknesses as any);
router.get('/me/calendar-mode', authMiddleware, controller.getMyCalendarMode as any);
router.patch('/me/calendar-mode', authMiddleware, controller.updateMyCalendarMode as any);
router.patch('/me/onboarded', authMiddleware, controller.markOnboarded as any);

router.get('/:id', authMiddleware, requireOwnerOrRole('admin'), controller.getUserById);
router.patch('/:id', authMiddleware, requireOwnerOrRole('admin'), validate(updateUserSchema), controller.updateUser);

router.delete('/:id', authMiddleware, requireRole('admin'), controller.deleteUser);

export default router;