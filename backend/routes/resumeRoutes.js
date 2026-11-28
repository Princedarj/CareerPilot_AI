const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const Resume = require("../models/Resume");
const authMiddleware = require("../middleware/authMiddleware");
const { analyzeResume } = require("../controllers/resumeController");
const { uploadBufferToGridFS, deleteGridFSFile } = require("../services/gridfsService");
const { findLegacyDiskPath, streamResumeFile } = require("../services/resumeStreamHelper");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = [".pdf", ".doc", ".docx"];

    if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, and DOCX files are allowed."));
    }
  },
});

async function extractTextFromBuffer(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (file.mimetype === "application/pdf" || extension === ".pdf") {
    const parser = new PDFParse({ data: file.buffer });
    const pdfData = await parser.getText();
    const text = pdfData.text || "";
    await parser.destroy();
    return text;
  }

  if (
    file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    extension === ".docx"
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value || "";
  }

  throw new Error(
    "Legacy .doc files are not supported for text extraction. Please upload PDF or DOCX."
  );
}

async function cleanupResumeBinary(resume) {
  if (resume.gridFsFileId) {
    await deleteGridFSFile(resume.gridFsFileId);
  }
  const diskPath = findLegacyDiskPath(resume);
  if (diskPath && fs.existsSync(diskPath)) {
    try {
      fs.unlinkSync(diskPath);
    } catch (err) {
      console.warn("Disk resume cleanup warning:", err.message);
    }
  }
}

router.post("/upload", authMiddleware, upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume file was not received by the server." });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User authentication information is missing." });
    }

    let extractedText = "";
    try {
      extractedText = await extractTextFromBuffer(req.file);
    } catch (extractErr) {
      return res.status(400).json({ message: extractErr.message });
    }

    extractedText = extractedText.replace(/\s+/g, " ").trim();
    if (!extractedText) {
      return res.status(400).json({
        message: "Could not extract text from this resume. Please upload a PDF with selectable text.",
      });
    }

    const extension = path.extname(req.file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    const gridFsFileId = await uploadBufferToGridFS(
      req.file.buffer,
      uniqueName,
      req.file.mimetype,
      { userId, originalName: req.file.originalname }
    );

    const { replaceId, title } = req.body;
    let resume = null;

    if (replaceId && mongoose.isValidObjectId(replaceId)) {
      const existing = await Resume.findOne({ _id: replaceId, userId });
      if (existing) {
        await cleanupResumeBinary(existing);
        existing.fileName = uniqueName;
        existing.originalName = req.file.originalname;
        existing.title = title?.trim() || existing.title || req.file.originalname;
        existing.filePath = "";
        existing.gridFsFileId = gridFsFileId;
        existing.fileType = req.file.mimetype;
        existing.fileSize = req.file.size;
        existing.extractedText = extractedText;
        existing.score = 0;
        existing.atsCompatibility = "Unknown";
        existing.summary = "";
        existing.skills = [];
        existing.strengths = [];
        existing.weaknesses = [];
        existing.suggestions = [];
        existing.jdMatchScore = null;
        existing.matchedKeywords = [];
        existing.missingKeywords = [];
        existing.jdRecommendations = [];
        existing.analyzedAt = null;
        resume = await existing.save();
      }
    }

    if (!resume) {
      const existingCount = await Resume.countDocuments({ userId });
      const makePrimary = existingCount === 0 || req.body.setAsPrimary !== "false";

      if (makePrimary && existingCount > 0) {
        await Resume.updateMany({ userId }, { $set: { isPrimary: false } });
      }

      resume = await Resume.create({
        userId,
        title: title?.trim() || req.file.originalname.replace(/\.[^.]+$/, ""),
        isPrimary: makePrimary,
        fileName: uniqueName,
        originalName: req.file.originalname,
        filePath: "",
        gridFsFileId,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        extractedText,
      });
    }

    return res.status(200).json({
      message: replaceId ? "Resume version replaced successfully." : "Resume uploaded to cloud storage.",
      resumeId: resume._id,
      fileName: resume.originalName,
      textLength: extractedText.length,
      extractedText,
      resume,
      replaced: Boolean(replaceId),
    });
  } catch (error) {
    console.error("Resume upload error:", error);
    return res.status(500).json({
      message: "Failed to process resume.",
      error: error.message,
    });
  }
});

router.post("/analyze", authMiddleware, analyzeResume);

router.get("/list", authMiddleware, async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id })
      .sort({ isPrimary: -1, updatedAt: -1 })
      .lean();
    return res.status(200).json({ resumes });
  } catch (error) {
    console.error("List resumes error:", error);
    return res.status(500).json({ message: "Failed to load resume versions." });
  }
});

router.get("/current", authMiddleware, async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user.id })
      .sort({ isPrimary: -1, updatedAt: -1 })
      .lean();
    if (!resume) {
      return res.status(404).json({ message: "No resume found for this user." });
    }
    return res.status(200).json({
      message: "Current resume retrieved successfully.",
      resume,
    });
  } catch (error) {
    console.error("Get current resume error:", error);
    return res.status(500).json({ message: "Failed to retrieve current resume." });
  }
});

router.put("/:id/primary", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid resume ID." });
    }
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user.id });
    if (!resume) {
      return res.status(404).json({ message: "Resume version not found." });
    }

    await Resume.updateMany({ userId: req.user.id }, { $set: { isPrimary: false } });
    resume.isPrimary = true;
    await resume.save();

    return res.status(200).json({ message: "Primary resume updated.", resume });
  } catch (error) {
    console.error("Set primary resume error:", error);
    return res.status(500).json({ message: "Failed to set primary resume." });
  }
});

router.get("/:id/view", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid resume ID." });
    }
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user.id });
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }
    return streamResumeFile(resume, res);
  } catch (error) {
    console.error("User view resume error:", error);
    return res.status(500).json({ message: "Failed to open resume file." });
  }
});

router.delete("/current", authMiddleware, async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user.id }).sort({
      isPrimary: -1,
      updatedAt: -1,
    });
    if (!resume) {
      return res.status(404).json({ message: "No resume found for this user." });
    }
    await cleanupResumeBinary(resume);
    await Resume.deleteOne({ _id: resume._id });

    const remaining = await Resume.findOne({ userId: req.user.id }).sort({ updatedAt: -1 });
    if (remaining && !remaining.isPrimary) {
      remaining.isPrimary = true;
      await remaining.save();
    }

    return res.status(200).json({ message: "Resume deleted successfully." });
  } catch (error) {
    console.error("Delete resume error:", error);
    return res.status(500).json({ message: "Failed to delete resume." });
  }
});

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid resume ID." });
    }
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user.id });
    if (!resume) {
      return res.status(404).json({ message: "Resume version not found." });
    }
    const wasPrimary = resume.isPrimary;
    await cleanupResumeBinary(resume);
    await Resume.deleteOne({ _id: resume._id });

    if (wasPrimary) {
      const nextResume = await Resume.findOne({ userId: req.user.id }).sort({ updatedAt: -1 });
      if (nextResume) {
        nextResume.isPrimary = true;
        await nextResume.save();
      }
    }

    return res.status(200).json({ message: "Resume version deleted." });
  } catch (error) {
    console.error("Delete resume version error:", error);
    return res.status(500).json({ message: "Failed to delete resume version." });
  }
});

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Resume file must be smaller than 10 MB." });
    }
    return res.status(400).json({ message: error.message || "Resume upload error." });
  }
  if (error) {
    return res.status(400).json({ message: error.message || "Resume upload error." });
  }
  next();
});

module.exports = router;
