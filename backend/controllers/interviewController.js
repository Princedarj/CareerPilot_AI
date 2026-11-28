const mongoose = require("mongoose");
const Interview = require("../models/Interview");

exports.getInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({
      user: req.user.id,
    }).sort({ interviewDate: 1 });

    return res.status(200).json(interviews);
  } catch (error) {
    console.error("Get interviews error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch interviews.",
    });
  }
};

exports.getInterviewReminders = async (req, res) => {
  try {
    const now = new Date();
    const horizon = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const scheduled = await Interview.find({
      user: req.user.id,
      status: "Scheduled",
    })
      .sort({ interviewDate: 1 })
      .lean();

    const dueSoon = scheduled.filter(
      (i) => new Date(i.interviewDate) >= now && new Date(i.interviewDate) <= horizon
    );
    const upcoming = scheduled.filter((i) => new Date(i.interviewDate) >= now);

    return res.status(200).json({
      dueSoonCount: dueSoon.length,
      dueSoon,
      upcoming: upcoming.slice(0, 8),
    });
  } catch (error) {
    console.error("Interview reminders error:", error.message);
    return res.status(500).json({
      message: "Failed to load interview reminders.",
    });
  }
};

exports.createInterview = async (req, res) => {
  try {
    const {
      company,
      jobTitle,
      round,
      interviewDate,
      interviewType,
      meetingLink,
      location,
      status,
      notes,
    } = req.body;

    if (!company?.trim() || !jobTitle?.trim() || !interviewDate) {
      return res.status(400).json({
        message: "Company, job title, and interview date are required.",
      });
    }

    const parsedDate = new Date(interviewDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        message: "Please provide a valid interview date and time.",
      });
    }

    const interview = await Interview.create({
      user: req.user.id,
      company: company.trim(),
      jobTitle: jobTitle.trim(),
      round: round?.trim() || "Technical Round",
      interviewDate: parsedDate,
      interviewType: interviewType || "Online",
      meetingLink: meetingLink?.trim() || "",
      location: location?.trim() || "",
      status: status || "Scheduled",
      notes: notes?.trim() || "",
    });

    return res.status(201).json({
      message: "Interview scheduled successfully.",
      interview,
    });
  } catch (error) {
    console.error("Create interview error:", error.message);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({
      message: "Failed to schedule interview.",
    });
  }
};

exports.updateInterview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid interview ID." });
    }

    const allowedFields = [
      "company",
      "jobTitle",
      "round",
      "interviewDate",
      "interviewType",
      "meetingLink",
      "location",
      "status",
      "notes",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.company !== undefined) {
      if (typeof updates.company !== "string" || !updates.company.trim()) {
        return res.status(400).json({ message: "Company name cannot be empty." });
      }
      updates.company = updates.company.trim();
    }

    if (updates.jobTitle !== undefined) {
      if (typeof updates.jobTitle !== "string" || !updates.jobTitle.trim()) {
        return res.status(400).json({ message: "Job title cannot be empty." });
      }
      updates.jobTitle = updates.jobTitle.trim();
    }

    if (updates.interviewDate !== undefined) {
      const parsedDate = new Date(updates.interviewDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          message: "Please provide a valid interview date and time.",
        });
      }
      updates.interviewDate = parsedDate;
    }

    const interview = await Interview.findOneAndUpdate(
      { _id: id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    return res.status(200).json({
      message: "Interview updated successfully.",
      interview,
    });
  } catch (error) {
    console.error("Update interview error:", error.message);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({
      message: "Failed to update interview.",
    });
  }
};

exports.deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid interview ID." });
    }

    const interview = await Interview.findOneAndDelete({
      _id: id,
      user: req.user.id,
    });

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    return res.status(200).json({
      message: "Interview deleted successfully.",
    });
  } catch (error) {
    console.error("Delete interview error:", error.message);
    return res.status(500).json({
      message: "Failed to delete interview.",
    });
  }
};
