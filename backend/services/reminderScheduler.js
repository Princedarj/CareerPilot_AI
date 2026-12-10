const Interview = require("../models/Interview");
const {
  isEmailConfigured,
  sendInterviewReminderEmail,
} = require("./emailService");

let isRunning = false;

async function dispatchDueInterviewReminders() {
  if (isRunning || !isEmailConfigured()) {
    return { checked: 0, sent: 0 };
  }

  isRunning = true;
  try {
    const now = new Date();
    const horizon = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const dueInterviews = await Interview.find({
      status: "Scheduled",
      reminderSent: { $ne: true },
      interviewDate: { $gte: now, $lte: horizon },
    }).populate("user", "name email");

    let sent = 0;
    for (const interview of dueInterviews) {
      const recipient = interview.user?.email;
      if (!recipient) continue;
      try {
        await sendInterviewReminderEmail({
          to: recipient,
          name: interview.user?.name,
          interview,
        });
        interview.reminderSent = true;
        await interview.save();
        sent += 1;
      } catch (err) {
        console.error(
          `Reminder email failed for interview ${interview._id}:`,
          err.message
        );
      }
    }

    return { checked: dueInterviews.length, sent };
  } finally {
    isRunning = false;
  }
}

function startReminderScheduler() {
  const FIVE_MINUTES = 5 * 60 * 1000;
  setTimeout(() => {
    dispatchDueInterviewReminders().catch((err) =>
      console.warn("Initial reminder check warning:", err.message)
    );
  }, 10000);

  setInterval(() => {
    dispatchDueInterviewReminders().catch((err) =>
      console.warn("Periodic reminder check warning:", err.message)
    );
  }, FIVE_MINUTES);
}

module.exports = {
  dispatchDueInterviewReminders,
  startReminderScheduler,
};
