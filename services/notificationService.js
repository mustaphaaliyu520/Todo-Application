const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Task = require('../models/Task');
const { sendOverdueEmail } = require('./emailService');

let ioInstance = null;

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });

  // Authenticate WebSocket handshake using the same JWT token
  ioInstance.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return next(new Error('Authentication error: JWT token required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id || decoded.userId;
      return next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    // Isolate user notifications into their own private room
    socket.join(`user:${socket.userId}`);
  });

  return ioInstance;
};

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

// Evaluates overdue tasks for one user (on fetch) or all users (on cron schedule)
const evaluateOverdueTasks = async (userId = null) => {
  const now = new Date();
  const filter = {
    completed: false,
    dueDate: { $lt: now },
    status: { $ne: 'overdue' }
  };
  if (userId) filter.user = userId;

  const newlyOverdueTasks = await Task.find(filter).populate('user', 'username email');

  for (const task of newlyOverdueTasks) {
    task.status = 'overdue';
    await task.save();

    const ownerId = task.user?._id || task.user;

    // Emit real-time WebSocket event only to the task owner
    console.log(`Emitting task:overdue for task ${task._id} to user ${ownerId}`);
    emitToUser(ownerId, 'task:overdue', {
      taskId: task._id,
      title: task.title,
      dueDate: task.dueDate,
      status: task.status
    });

    // Send email alert once per overdue task
    if (!task.overdueNotified) {
      if (typeof task.user?.email === 'string' && task.user.email.trim()) {
        console.log(`Calling sendOverdueEmail for task ${task._id} with recipient email string`);
        await sendOverdueEmail({
          to: task.user.email,
          username: task.user.username,
          task
        });
        task.overdueNotified = true;
        await task.save();
      } else {
        console.warn(`Skipping overdue email for task ${task._id}; populated task owner has no recipient email`);
      }
    }
  }

  return newlyOverdueTasks;
};

const emitTaskCompleted = (userId, task) => {
  emitToUser(userId, 'task:completed', {
    taskId: task._id,
    title: task.title,
    status: task.status,
    completed: task.completed
  });
};

module.exports = {
  initSocket,
  evaluateOverdueTasks,
  emitTaskCompleted
};
