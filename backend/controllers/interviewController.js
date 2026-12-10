const mongoose = require("mongoose");
const Interview = require("../models/Interview");
const User = require("../models/User");
const {
  isEmailConfigured,
  sendInterviewConfirmationEmail,
} = require("../services/emailService");
const {
  dispatchDueInterviewReminders,
} = require("../services/reminderScheduler");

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
    // Opportunistically dispatch any 24h reminders due while the server is active
    dispatchDueInterviewReminders().catch(() => {});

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

exports.triggerReminderDispatch = async (req, res) => {
  try {
    const result = await dispatchDueInterviewReminders();
    return res.status(200).json({
      message: "Reminder check completed.",
      ...result,
    });
  } catch (error) {
    console.error("Dispatch reminders error:", error.message);
    return res.status(500).json({ message: "Failed to dispatch reminders." });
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

    let emailNotificationSent = false;
    if (interview.status === "Scheduled" && isEmailConfigured()) {
      try {
        const user = await User.findById(req.user.id).select("name email").lean();
        if (user?.email) {
          await sendInterviewConfirmationEmail({
            to: user.email,
            name: user.name,
            interview,
          });
          interview.confirmationSent = true;
          await interview.save();
          emailNotificationSent = true;
        }
      } catch (mailErr) {
        console.warn("Interview confirmation email warning:", mailErr.message);
      }
    }

    return res.status(201).json({
      message: emailNotificationSent
        ? "Interview scheduled & calendar invite sent to your email."
        : "Interview scheduled successfully.",
      emailNotificationSent,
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
      updates.reminderSent = false;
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
