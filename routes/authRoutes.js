const express = require('express');
const router = express.Router();
const {
  getRegister,
  registerUser,
  getLogin,
  loginUser,
  logoutUser
} = require('../controllers/authController');
const { forwardAuthenticated } = require('../middleware/authMiddleware');

router.get('/register', forwardAuthenticated, getRegister);
router.post('/register', forwardAuthenticated, registerUser);

router.get('/login', forwardAuthenticated, getLogin);
router.post('/login', forwardAuthenticated, loginUser);

router.get('/logout', logoutUser);

module.exports = router;