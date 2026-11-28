const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getInterviews,
  getInterviewReminders,
  createInterview,
  updateInterview,
  deleteInterview,
} = require("../controllers/interviewController");

router.use(authMiddleware);
router.get("/", getInterviews);
router.get("/reminders", getInterviewReminders);
router.post("/", createInterview);
router.put("/:id", updateInterview);
router.delete("/:id", deleteInterview);

module.exports = router;
