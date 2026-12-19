import { Router } from 'express';
import {
  listServices,
  createService,
  getService,
  updateService,
  deleteService,
} from '../controllers/service.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import { createServiceSchema, updateServiceSchema } from '../validators/service.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', listServices);
router.post('/', authorize('Admin', 'Engineer'), validate(createServiceSchema), createService);
router.get('/:id', validateObjectId('id'), getService);
router.put(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(updateServiceSchema),
  updateService
);
router.delete('/:id', validateObjectId('id'), authorize('Admin', 'Engineer'), deleteService);

export default router;
