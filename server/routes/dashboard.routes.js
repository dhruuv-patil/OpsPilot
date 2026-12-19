import { Router } from 'express';
import {
  getOverview,
  getMetrics,
  generateDemoMetrics,
} from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/overview', getOverview);
router.get('/metrics', getMetrics);
router.post('/metrics/demo', authorize('Admin', 'Engineer'), generateDemoMetrics);

export default router;
