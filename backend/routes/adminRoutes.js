const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
  getAdminDashboard,
  getAdminUsers,
  updateUserRole,
  deleteAdminUser,
  getAdminResumes,
  viewAdminResume,
  deleteAdminResume,
  getAdminJobs,
  deleteAdminJob,
} = require("../controllers/adminController");

router.use(authMiddleware, adminMiddleware);
router.get("/dashboard", getAdminDashboard);
router.get("/users", getAdminUsers);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteAdminUser);
router.get("/resumes", getAdminResumes);
router.get("/resumes/:id/view", viewAdminResume);
router.delete("/resumes/:id", deleteAdminResume);
router.get("/jobs", getAdminJobs);
router.delete("/jobs/:id", deleteAdminJob);

module.exports = router;
