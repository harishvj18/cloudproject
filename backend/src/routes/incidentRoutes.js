import { Router } from 'express';
import {
  assignTeamToIncident,
  getIncidentDetail,
  getIncidents,
  getNearestTeamsForIncident,
  reportIncident,
  updateIncidentStatus,
} from '../controllers/incidentController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { reportRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Public citizen routes
router.post('/', reportRateLimiter, reportIncident);
router.get('/', getIncidents);
router.get('/:id', getIncidentDetail);

// Protected dispatcher / admin / team routes
router.get('/:id/nearest-teams', authenticate, authorizeRoles('admin', 'dispatcher'), getNearestTeamsForIncident);
router.post('/:id/assign', authenticate, authorizeRoles('admin', 'dispatcher'), assignTeamToIncident);
router.patch('/:id/status', authenticate, authorizeRoles('admin', 'dispatcher', 'team'), updateIncidentStatus);

export default router;
