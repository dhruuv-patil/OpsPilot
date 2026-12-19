import { Router } from 'express';
import {
  listDeployments,
  createDeployment,
  getDeployment,
  updateDeploymentStatus,
  rollbackDeployment,
} from '../controllers/deployment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createDeploymentSchema,
  updateDeploymentStatusSchema,
  rollbackDeploymentSchema,
} from '../validators/deployment.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', listDeployments);
router.post('/', authorize('Admin', 'Engineer'), validate(createDeploymentSchema), createDeployment);
router.get('/:id', validateObjectId('id'), getDeployment);
router.patch(
  '/:id/status',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(updateDeploymentStatusSchema),
  updateDeploymentStatus
);
router.post(
  '/:id/rollback',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(rollbackDeploymentSchema),
  rollbackDeployment
);

export default router;
