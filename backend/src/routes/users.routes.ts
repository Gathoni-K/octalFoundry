import { Router } from 'express';
import * as controller from '../controllers/users.controller.js';
import { requireSupabaseAuth } from '../middlewares/authMiddleware.js';
import { requireRole, requireOwnerOrRole } from '../middlewares/roles.js';
import { validate } from '../middlewares/validate.js';
import { updateUserSchema, createUserSchema } from '../validations/users.validate.js';

const router = Router();

// admin only
router.get('/', requireSupabaseAuth, requireRole('admin'), controller.getAllUsers);
router.get('/email/:email', requireSupabaseAuth, requireRole('admin'), controller.getUserByEmail);
router.post('/', requireSupabaseAuth, requireRole('admin'), validate(createUserSchema), controller.createUser);

// owner or admin
router.get('/:id', requireSupabaseAuth, requireOwnerOrRole('admin'), controller.getUserById);
router.patch('/:id', requireSupabaseAuth, requireOwnerOrRole('admin'), validate(updateUserSchema), controller.updateUser);

// admin only — hard delete
router.delete('/:id', requireSupabaseAuth, requireRole('admin'), controller.deleteUser);

export default router;