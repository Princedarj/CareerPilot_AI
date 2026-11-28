const User = require("../models/User");
const Resume = require("../models/Resume");
const Job = require("../models/Job");
const Interview = require("../models/Interview");
const { generateCopilotReply } = require("../services/aiService");

const chatWithAI = async (req, res) => {
  try {
    const { message, history = [], useWorkspaceContext = true } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a message.",
      });
    }

    let context = {};
    if (useWorkspaceContext && req.user?.id) {
      const [user, resume, jobs, interviews] = await Promise.all([
        User.findById(req.user.id).select("name targetRole skills").lean(),
        Resume.findOne({ userId: req.user.id }).lean(),
        Job.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(12).lean(),
        Interview.find({ user: req.user.id }).sort({ interviewDate: 1 }).limit(8).lean(),
      ]);
      context = { user, resume, jobs, interviews };
    }

    const result = await generateCopilotReply(message.trim(), history, context);

    return res.status(200).json({
      reply: result.reply,
      provider: result.provider,
    });
  } catch (error) {
    console.error("AI Assistant error:", error.message);
    return res.status(500).json({
      message: "Unable to process your request right now.",
    });
  }
};

module.exports = { chatWithAI };
