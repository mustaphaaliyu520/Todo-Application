const express = require('express');
const router = express.Router();
const {
  getTasks,
  createTask,
  updateTaskStatus,
  deleteTask
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

// Protect all task routes
router.use(protect);

router.get('/', getTasks);
router.post('/', createTask);
router.post('/:id/status', updateTaskStatus);
router.post('/:id/delete', deleteTask);

module.exports = router;