import { Router } from 'express';
import { listEvents, ingestEvent, getEventById } from '../controllers/event.controller.js';
import { authenticate, authenticateIngest } from '../middleware/auth.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import { ingestLimiter } from '../middleware/rateLimit.js';
import { ingestEventSchema } from '../validators/event.validator.js';

const router = Router();

router.post(
  '/ingest',
  ingestLimiter,
  authenticateIngest,
  validate(ingestEventSchema),
  ingestEvent
);

router.get('/', authenticate, listEvents);
router.get('/:id', authenticate, validateObjectId('id'), getEventById);

export default router;
