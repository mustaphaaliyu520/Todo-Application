require('dotenv').config();
const http = require('http');
const express = require('express');
const session = require('express-session');
const connectMongoModule = require('connect-mongo');
const MongoStore = connectMongoModule.MongoStore || connectMongoModule.default || connectMongoModule;
const cron = require('node-cron');
const path = require('path');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const { protect } = require('./middleware/authMiddleware');
const { initSocket, evaluateOverdueTasks } = require('./services/notificationService');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URI })
  })
);

// Page Routes
app.get('/login', (req, res) => res.render('login'));
app.get('/register', (req, res) => res.render('register'));
app.get('/', protect, (req, res) => {
  res.render('dashboard', { token: req.session?.jwtToken || '' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

const startServer = async () => {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  // Run overdue evaluation every minute for all users (handles offline users + email alerts)
  cron.schedule('* * * * *', async () => {
    try {
      console.log('Running scheduled overdue task evaluation');
      await evaluateOverdueTasks();
    } catch (err) {
      console.error('Cron overdue evaluation error:', err.message);
    }
  });

  httpServer.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

startServer();
