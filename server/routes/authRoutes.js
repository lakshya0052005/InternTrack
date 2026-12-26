const express = require('express');
const {
  register,
  login,
  getMe,
  logout,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validateRequest');
const {
  validateRegister,
  validateLogin,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authLimiter, validateRequest(validateRegister), register);
router.post('/login', authLimiter, validateRequest(validateLogin), login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
