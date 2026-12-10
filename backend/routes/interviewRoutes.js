const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getInterviews,
  getInterviewReminders,
  triggerReminderDispatch,
  createInterview,
  updateInterview,
  deleteInterview,
} = require("../controllers/interviewController");

router.post("/dispatch-reminders", (req, res, next) => {
  const cronSecret = process.env.REMINDER_CRON_SECRET?.trim();
  const provided = req.headers["x-cron-secret"] || req.query.secret;
  if (cronSecret && provided === cronSecret) {
    return triggerReminderDispatch(req, res);
  }
  return authMiddleware(req, res, () => triggerReminderDispatch(req, res));
});

router.use(authMiddleware);
router.get("/", getInterviews);
router.get("/reminders", getInterviewReminders);
router.post("/", createInterview);
router.put("/:id", updateInterview);
router.delete("/:id", deleteInterview);

module.exports = router;
