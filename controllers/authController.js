const bcrypt = require('bcryptjs');
const User = require('../models/User');
const logger = require('../config/logger');

// Render Register Page
exports.getRegister = (req, res) => {
  res.render('register', { error: null });
};

// Register User
exports.registerUser = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.render('register', { error: 'Please provide both username and password' });
    }

    const userExists = await User.findOne({ username: username.toLowerCase() });
    if (userExists) {
      return res.render('register', { error: 'Username already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      username: username.toLowerCase(),
      password: hashedPassword
    });

    logger.info(`New user registered: ${user.username}`);

    req.session.user = { id: user._id, username: user.username };
    res.redirect('/tasks');
  } catch (err) {
    next(err);
  }
};

// Render Login Page
exports.getLogin = (req, res) => {
  res.render('login', { error: null });
};

// Login User
exports.loginUser = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.render('login', { error: 'Please provide both username and password' });
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.render('login', { error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.render('login', { error: 'Invalid credentials' });
    }

    req.session.user = { id: user._id, username: user.username };
    logger.info(`User logged in: ${user.username}`);

    res.redirect('/tasks');
  } catch (err) {
    next(err);
  }
};

// Logout User
exports.logoutUser = (req, res, next) => {
  const username = req.session.user ? req.session.user.username : 'Unknown';
  req.session.destroy((err) => {
    if (err) return next(err);
    logger.info(`User logged out: ${username}`);
    res.clearCookie('connect.sid');
    res.redirect('/login');
  });
};