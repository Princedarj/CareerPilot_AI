const fs = require("fs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Resume = require("../models/Resume");
const Job = require("../models/Job");
const Interview = require("../models/Interview");
const { deleteGridFSFile } = require("../services/gridfsService");
const { findLegacyDiskPath, streamResumeFile } = require("../services/resumeStreamHelper");

const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalAccounts,
      totalResumes,
      totalJobs,
      totalInterviews,
      resumes,
      jobs,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments(),
      Resume.countDocuments(),
      Job.countDocuments(),
      Interview.countDocuments(),
      Resume.find().select("score atsCompatibility").lean(),
      Job.find().select("status").lean(),
      User.find().select("-password").sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    const scoredResumes = resumes.filter((r) => typeof r.score === "number" && r.score > 0);
    const avgScore =
      scoredResumes.length > 0
        ? Math.round(scoredResumes.reduce((sum, r) => sum + r.score, 0) / scoredResumes.length)
        : 0;

    const jobStatusBreakdown = {
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    for (const job of jobs) {
      if (jobStatusBreakdown[job.status] !== undefined) {
        jobStatusBreakdown[job.status] += 1;
      }
    }

    return res.status(200).json({
      message: "Admin dashboard data loaded successfully.",
      admin: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
      },
      statistics: {
        totalUsers,
        totalAdmins,
        totalAccounts,
        totalResumes,
        totalJobs,
        totalInterviews,
        avgScore,
      },
      jobStatusBreakdown,
      recentUsers,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      message: "Server error while loading admin dashboard.",
    });
  }
};

const getAdminUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      message: "Users loaded successfully.",
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return res.status(500).json({
      message: "Server error while loading users.",
    });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }
    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'user' or 'admin'." });
    }
    if (id === String(req.user.id) && role !== "admin") {
      return res.status(400).json({ message: "You cannot demote your own admin account." });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { role } },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(200).json({ message: "User role updated.", user });
  } catch (error) {
    console.error("Admin update role error:", error);
    return res.status(500).json({ message: "Failed to update user role." });
  }
};

const deleteAdminUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }
    if (id === String(req.user.id)) {
      return res.status(400).json({ message: "You cannot delete your own active account." });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const resumes = await Resume.find({ userId: id });
    for (const r of resumes) {
      if (r.gridFsFileId) await deleteGridFSFile(r.gridFsFileId);
      const diskPath = findLegacyDiskPath(r);
      if (diskPath && fs.existsSync(diskPath)) {
        try {
          fs.unlinkSync(diskPath);
        } catch {
          // Non-fatal
        }
      }
    }

    await Promise.all([
      Resume.deleteMany({ userId: id }),
      Job.deleteMany({ user: id }),
      Interview.deleteMany({ user: id }),
      User.deleteOne({ _id: id }),
    ]);

    return res.status(200).json({ message: "User and associated records deleted." });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return res.status(500).json({ message: "Failed to delete user." });
  }
};

const getAdminResumes = async (req, res) => {
  try {
    const resumes = await Resume.find()
      .populate("userId", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      message: "Resumes loaded successfully.",
      count: resumes.length,
      resumes,
    });
  } catch (error) {
    console.error("Admin resumes error:", error);
    return res.status(500).json({
      message: "Server error while loading resumes.",
    });
  }
};

const viewAdminResume = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid resume ID." });
    }
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }
    return streamResumeFile(resume, res);
  } catch (error) {
    console.error("Admin view resume error:", error);
    return res.status(500).json({ message: "Server error while opening resume." });
  }
};

const deleteAdminResume = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid resume ID." });
    }
    const resume = await Resume.findById(id);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }
    if (resume.gridFsFileId) await deleteGridFSFile(resume.gridFsFileId);
    const diskPath = findLegacyDiskPath(resume);
    if (diskPath && fs.existsSync(diskPath)) {
      try {
        fs.unlinkSync(diskPath);
      } catch {
        // Non-fatal
      }
    }
    await Resume.deleteOne({ _id: id });
    return res.status(200).json({ message: "Resume deleted successfully." });
  } catch (error) {
    console.error("Admin delete resume error:", error);
    return res.status(500).json({ message: "Failed to delete resume." });
  }
};

const getAdminJobs = async (req, res) => {
  try {
    const jobs = await Job.find()
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      message: "Job applications loaded successfully.",
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    console.error("Admin jobs error:", error);
    return res.status(500).json({
      message: "Server error while loading job applications.",
    });
  }
};

const deleteAdminJob = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid job ID." });
    }
    const job = await Job.findByIdAndDelete(id);
    if (!job) {
      return res.status(404).json({ message: "Job application not found." });
    }
    return res.status(200).json({ message: "Job application deleted." });
  } catch (error) {
    console.error("Admin delete job error:", error);
    return res.status(500).json({ message: "Failed to delete job application." });
  }
};

module.exports = {
  getAdminDashboard,
  getAdminUsers,
  updateUserRole,
  deleteAdminUser,
  getAdminResumes,
  viewAdminResume,
  deleteAdminResume,
  getAdminJobs,
  deleteAdminJob,
};
