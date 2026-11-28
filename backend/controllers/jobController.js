const mongoose = require("mongoose");
const Job = require("../models/Job");

const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      message: "Jobs fetched successfully.",
      jobs,
    });
  } catch (error) {
    console.error("Get jobs error:", error);
    return res.status(500).json({
      message: "Failed to fetch jobs.",
    });
  }
};

const createJob = async (req, res) => {
  try {
    const {
      company,
      jobTitle,
      location,
      jobType,
      priority,
      jobUrl,
      salary,
      applicationDate,
      status,
      jobDescription,
      notes,
    } = req.body;

    if (!company?.trim() || !jobTitle?.trim()) {
      return res.status(400).json({
        message: "Company and job title are required.",
      });
    }

    const job = await Job.create({
      user: req.user.id,
      company: company.trim(),
      jobTitle: jobTitle.trim(),
      location: location?.trim() || "",
      jobType: jobType || "Full-time",
      priority: priority || "Medium",
      jobUrl: jobUrl?.trim() || "",
      salary: salary?.trim() || "",
      applicationDate: applicationDate || null,
      status: status || "Saved",
      jobDescription: jobDescription?.trim() || "",
      notes: notes?.trim() || "",
    });

    return res.status(201).json({
      message: "Job application added successfully.",
      job,
    });
  } catch (error) {
    console.error("Create job error:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({
      message: "Failed to add job application.",
    });
  }
};

const updateJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid job ID." });
    }

    const allowedFields = [
      "company",
      "jobTitle",
      "location",
      "jobType",
      "priority",
      "jobUrl",
      "salary",
      "applicationDate",
      "status",
      "jobDescription",
      "notes",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!job) {
      return res.status(404).json({
        message: "Job application not found.",
      });
    }

    return res.status(200).json({
      message: "Job application updated successfully.",
      job,
    });
  } catch (error) {
    console.error("Update job error:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({
      message: "Failed to update job application.",
    });
  }
};

const deleteJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid job ID." });
    }

    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!job) {
      return res.status(404).json({
        message: "Job application not found.",
      });
    }

    return res.status(200).json({
      message: "Job application deleted successfully.",
    });
  } catch (error) {
    console.error("Delete job error:", error);
    return res.status(500).json({
      message: "Failed to delete job application.",
    });
  }
};

module.exports = {
  getJobs,
  createJob,
  updateJob,
  deleteJob,
};
