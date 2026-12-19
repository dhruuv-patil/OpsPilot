import { Router } from 'express';
import {
  listIncidents,
  createIncident,
  getIncident,
  updateIncident,
  updateIncidentStatus,
  addIncidentNote,
} from '../controllers/incident.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  updateIncidentStatusSchema,
  addIncidentNoteSchema,
} from '../validators/incident.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', listIncidents);
router.post('/', authorize('Admin', 'Engineer'), validate(createIncidentSchema), createIncident);
router.get('/:id', validateObjectId('id'), getIncident);
router.put(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(updateIncidentSchema),
  updateIncident
);
router.patch(
  '/:id/status',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(updateIncidentStatusSchema),
  updateIncidentStatus
);
router.post(
  '/:id/notes',
  validateObjectId('id'),
  authorize('Admin', 'Engineer'),
  validate(addIncidentNoteSchema),
  addIncidentNote
);

export default router;
