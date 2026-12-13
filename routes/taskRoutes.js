const express = require('express');
const Task = require('../models/Task');
const { protect } = require('../middleware/authMiddleware');
const { evaluateOverdueTasks, emitTaskCompleted } = require('../services/notificationService');

const router = express.Router();

router.use(protect);

// Get all tasks for the authenticated user (evaluates overdue state first)
router.get('/', async (req, res) => {
  try {
    await evaluateOverdueTasks(req.userId);
    const tasks = await Task.find({ user: req.userId }).sort({ dueDate: 1, createdAt: -1 });
    return res.json(tasks);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch tasks', error: err.message });
  }
});

// Create a task with a dueDate
router.post('/', async (req, res) => {
  try {
    const { title, dueDate } = req.body;
    if (!title || !dueDate) {
      return res.status(400).json({ message: 'Title and dueDate are required' });
    }

    const parsedDate = new Date(dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid dueDate format' });
    }

    const isAlreadyPast = parsedDate < new Date();
    const task = await Task.create({
      title: title.trim(),
      dueDate: parsedDate,
      completed: false,
      status: isAlreadyPast ? 'overdue' : 'pending',
      user: req.userId
    });

    if (isAlreadyPast) {
      await evaluateOverdueTasks(req.userId);
    }

    return res.status(201).json(task);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create task', error: err.message });
  }
});

// Mark a task as completed and notify the task owner via WebSocket
router.patch('/:id/complete', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.completed = true;
    task.status = 'completed';
    await task.save();

    emitTaskCompleted(req.userId, task);

    return res.json(task);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to complete task', error: err.message });
  }
});

// Delete a task owned by the authenticated user
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) {
      return res.status(404).json({ message: 'Task not found' });
    }
    return res.json({ message: 'Task deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete task', error: err.message });
  }
});

module.exports = router;