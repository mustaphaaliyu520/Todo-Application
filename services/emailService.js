const logger = require('../config/logger');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const sendOverdueEmail = async ({ to, username, task }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.EMAIL_USER;

  if (!to || !apiKey || !senderEmail) {
    const missing = [
      !to && 'to',
      !apiKey && 'BREVO_API_KEY',
      !senderEmail && 'EMAIL_USER'
    ].filter(Boolean);
    console.warn(`Skipping overdue email; missing required value(s): ${missing.join(', ')}`);
    return;
  }

  const formattedDueDate = new Date(task.dueDate).toLocaleString();
  const displayName = username || 'there';

  const payload = {
    sender: {
      name: 'Todo App',
      email: senderEmail
    },
    to: [
      {
        email: to,
        name: displayName
      }
    ],
    subject: `Task Overdue: "${task.title}"`,
    textContent: `Hi ${displayName},\n\nYour task "${task.title}" was due on ${formattedDueDate} and is now overdue.\n\nPlease complete it when ready.`,
    htmlContent: `
      <p>Hi <strong>${displayName}</strong>,</p>
      <p>Your task <strong>${task.title}</strong> was due on <strong>${formattedDueDate}</strong> and is now <span style="color: #dc2626; font-weight: bold;">overdue</span>.</p>
      <p>Log in to your Todo App to review or complete it.</p>
    `
  };

  try {
    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log(`Brevo overdue email response status: ${response.status}`);

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Brevo API ${response.status}: ${errorBody}`);
    }
  } catch (err) {
    if (logger && logger.error) {
      logger.error(`Failed to send overdue email to ${to}: ${err.message}`);
    } else {
      console.error(`Failed to send overdue email to ${to}:`, err.message);
    }
  }
};

module.exports = { sendOverdueEmail };
