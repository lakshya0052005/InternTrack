const express = require('express');
const {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
  getApplicationStats,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateRequest');
const {
  validateCreateApplication,
  validateUpdateApplication,
  validateListApplicationsQuery,
  validateObjectIdParam,
} = require('../validators/applicationValidator');

const router = express.Router();

// Every application endpoint requires an authenticated user
router.use(protect);

// Mount /stats before /:id so "stats" is not treated as an application ID
router.get('/stats', getApplicationStats);

router
  .route('/')
  .get(validateRequest(validateListApplicationsQuery), listApplications)
  .post(validateRequest(validateCreateApplication), createApplication);

router
  .route('/:id')
  .get(validateRequest(validateObjectIdParam), getApplicationById)
  .put(
    validateRequest(validateObjectIdParam),
    validateRequest(validateUpdateApplication),
    updateApplication
  )
  .delete(validateRequest(validateObjectIdParam), deleteApplication);

module.exports = router;
