const Task = require('../models/Task');
const logger = require('../config/logger');

// Get all tasks for the logged-in user with status filtering
exports.getTasks = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = { userId: req.user.id };

    // Filter logic: pending, completed, or default to all non-deleted tasks
    if (status === 'pending' || status === 'completed') {
      query.status = status;
    } else {
      query.status = { $ne: 'deleted' };
    }

    const tasks = await Task.find(query).sort({ createdAt: -1 });

    res.render('tasks', {
      tasks,
      currentFilter: status || 'all',
      user: req.user
    });
  } catch (err) {
    next(err);
  }
};

// Create a new task
exports.createTask = async (req, res, next) => {
  try {
    const { title } = req.body;

    if (!title || !title.trim()) {
      return res.redirect('/tasks');
    }

    const task = await Task.create({
      title: title.trim(),
      userId: req.user.id
    });

    logger.info(`Task created by ${req.user.username}: ${task._id}`);
    res.redirect('/tasks');
  } catch (err) {
    next(err);
  }
};

// Update task status (e.g., mark as completed or pending)
exports.updateTaskStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'completed', 'deleted'].includes(status)) {
      return res.status(400).send('Invalid status');
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { status },
      { new: true }
    );

    if (!task) {
      return res.status(404).send('Task not found');
    }

    logger.info(`Task ${id} status updated to '${status}' by ${req.user.username}`);
    res.redirect('/tasks');
  } catch (err) {
    next(err);
  }
};

// Soft delete a task (set status to 'deleted')
exports.deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await Task.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { status: 'deleted' },
      { new: true }
    );

    if (!task) {
      return res.status(404).send('Task not found');
    }

    logger.info(`Task ${id} marked as deleted by ${req.user.username}`);
    res.redirect('/tasks');
  } catch (err) {
    next(err);
  }
};