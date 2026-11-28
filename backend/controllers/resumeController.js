const mongoose = require("mongoose");
const Resume = require("../models/Resume");
const { analyzeResumeWithAI } = require("../services/aiService");

const analyzeResume = async (req, res) => {
  try {
    const { resumeId, resumeText, jobDescription = "", targetRole = "" } = req.body;

    if (!req.user?.id) {
      return res.status(401).json({
        message: "User authentication required.",
      });
    }

    let resume = null;
    if (resumeId && mongoose.isValidObjectId(resumeId)) {
      resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
    }
    if (!resume) {
      resume = await Resume.findOne({ userId: req.user.id }).sort({
        isPrimary: -1,
        updatedAt: -1,
      });
    }

    const textToAnalyze = (resumeText && resumeText.trim()) || resume?.extractedText || "";
    if (!textToAnalyze) {
      return res.status(400).json({
        message: "Resume text is required. Please upload a resume first.",
      });
    }

    const analysis = await analyzeResumeWithAI(textToAnalyze, jobDescription, targetRole);

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found. Please upload your resume first.",
      });
    }

    resume.extractedText = textToAnalyze;
    resume.score = analysis.score;
    resume.atsCompatibility = analysis.atsCompatibility;
    resume.summary = analysis.summary;
    resume.skills = analysis.skills;
    resume.strengths = analysis.strengths;
    resume.weaknesses = analysis.weaknesses;
    resume.suggestions = analysis.suggestions;
    resume.analysisSource = analysis.analysisSource;
    resume.analyzedAt = new Date();

    if (jobDescription && jobDescription.trim()) {
      resume.lastTargetRole = targetRole.trim();
      resume.lastJobDescription = jobDescription.trim();
      resume.jdMatchScore = analysis.jdMatchScore;
      resume.matchedKeywords = analysis.matchedKeywords;
      resume.missingKeywords = analysis.missingKeywords;
      resume.jdRecommendations = analysis.jdRecommendations;
    }

    await resume.save();

    return res.status(200).json({
      message: "Resume analyzed successfully.",
      analysis,
      resume,
    });
  } catch (error) {
    console.error("Resume analysis error:", error);
    return res.status(500).json({
      message: "Failed to analyze resume.",
    });
  }
};

module.exports = {
  analyzeResume,
};
