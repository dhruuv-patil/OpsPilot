import { Router } from 'express';
import {
  listRunbooks,
  createRunbook,
  getRunbookById,
  updateRunbook,
  deleteRunbook,
} from '../controllers/runbook.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import { createRunbookSchema, updateRunbookSchema } from '../validators/runbook.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', listRunbooks);
router.post('/', authorize('Admin', 'Engineer'), validate(createRunbookSchema), createRunbook);
router.get('/:id', validateObjectId('id'), getRunbookById);
router.put(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(updateRunbookSchema),
  updateRunbook
);
router.delete('/:id', validateObjectId('id'), authorize('Admin', 'Engineer'), deleteRunbook);

export default router;
