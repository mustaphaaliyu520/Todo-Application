const nodemailer = require('nodemailer');
const logger = require('../config/logger');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true for 465, false for 587
  requireTLS: true,
  family: 4, // Force IPv4 to prevent Render IPv6 routing timeouts
  connectionTimeout: 10000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS ? process.env.EMAIL_PASS.replace(/\s+/g, '') : ''
  }
});

const sendOverdueEmail = async ({ to, username, task }) => {
  if (!to || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;

  try {
    await transporter.sendMail({
      from: `"Todo App" <${process.env.EMAIL_USER}>`,
      to,
      subject: `Task Overdue: "${task.title}"`,
      text: `Hi ${username},\n\nYour task "${task.title}" was due on ${new Date(task.dueDate).toLocaleString()} and is now overdue.\n\nPlease complete it when ready.`,
      html: `
        <p>Hi <strong>${username}</strong>,</p>
        <p>Your task <strong>${task.title}</strong> was due on <strong>${new Date(task.dueDate).toLocaleString()}</strong> and is now <span style="color: #dc2626; font-weight: bold;">overdue</span>.</p>
        <p>Log in to your Todo App to review or complete it.</p>
      `
    });
  } catch (err) {
    if (logger && logger.error) {
      logger.error(`Failed to send overdue email to ${to}: ${err.message}`);
    } else {
      console.error(`Failed to send overdue email to ${to}:`, err.message);
    }
  }
};

module.exports = { sendOverdueEmail };