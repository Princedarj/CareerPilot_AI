const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const User = require("./models/User");
const Job = require("./models/Job");
const Interview = require("./models/Interview");
const Resume = require("./models/Resume");
const { uploadBufferToGridFS } = require("./services/gridfsService");

function buildValidDemoPdfBuffer() {
  const lines = [
    "PRINCE DARJI - Full-Stack MERN Developer",
    "Ahmedabad, India | prince@careerpilot.com | +91 98765 43210",
    " ",
    "PROFESSIONAL SUMMARY",
    "Motivated MERN stack developer experienced in React, Node.js, Express,",
    "and MongoDB. Focused on building clean UI/UX and scalable REST APIs.",
    " ",
    "TECHNICAL SKILLS",
    "JavaScript, React, Node.js, Express.js, MongoDB, Mongoose, Material UI,",
    "REST API, Git, GitHub, Docker",
    " ",
    "EXPERIENCE",
    "Full-Stack Intern - TechNova Labs (6 months)",
    "- Developed REST APIs and optimized MongoDB queries by 30%.",
    " ",
    "PROJECTS",
    "CareerPilot AI - Resume Analyzer & Job Tracker",
    "- Built MERN app serving 200+ test records, improving workflow by 45%.",
    " ",
    "EDUCATION",
    "Bachelor of Computer Applications (BCA) - L.J. University",
  ];

  const escapePdfText = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const textOps = lines
    .map((line, i) => {
      const y = 760 - i * 24;
      const size = i === 0 ? 15 : 11;
      return `BT /F1 ${size} Tf 50 ${y} Td (${escapePdfText(line)}) Tj ET`;
    })
    .join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(textOps, "utf8")} >>\nstream\n${textOps}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

const seedDemo = async () => {
  try {
    await connectDB();
    console.log("MongoDB connected.");

    // 1. Ensure Admin exists
    const adminEmail = "admin@careerpilot.com";
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: "CareerPilot Admin",
        email: adminEmail,
        password: await bcrypt.hash("Admin@123456", 10),
        role: "admin",
        targetRole: "Platform Administrator",
      });
      console.log("Created Admin:", adminEmail);
    }

    // 2. Ensure Demo Student/Job Seeker exists
    const demoEmail = "prince@careerpilot.com";
    let user = await User.findOne({ email: demoEmail });
    if (!user) {
      user = await User.create({
        name: "Prince Darji",
        email: demoEmail,
        password: await bcrypt.hash("Demo@123456", 10),
        role: "user",
        targetRole: "Full-Stack MERN Developer",
        location: "Ahmedabad, India",
        phone: "+91 98765 43210",
        bio: "BCA / Computer Applications student building scalable MERN web applications with AI integrations.",
        skills: ["React", "Node.js", "Express.js", "MongoDB", "JavaScript", "Material UI", "Git"],
      });
      console.log("Created Demo User:", demoEmail);
    }

    // 3. Seed Resume if none exists for demo user
    const uploadsDir = path.join(__dirname, "uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    const demoPdfPath = path.join(uploadsDir, "demo-prince-darji-resume.pdf");
    const pdfBuffer = buildValidDemoPdfBuffer();
    if (!fs.existsSync(demoPdfPath)) {
      fs.writeFileSync(demoPdfPath, pdfBuffer);
    }

    const existingResume = await Resume.findOne({ userId: user._id });
    if (!existingResume) {
      const gridFsFileId = await uploadBufferToGridFS(
        pdfBuffer,
        "demo-prince-darji-resume.pdf",
        "application/pdf",
        { userId: String(user._id), originalName: "Prince_Darji_MERN_Resume.pdf" }
      );
      await Resume.create({
        userId: user._id,
        title: "MERN Full-Stack Resume",
        isPrimary: true,
        fileName: "demo-prince-darji-resume.pdf",
        originalName: "Prince_Darji_MERN_Resume.pdf",
        filePath: "uploads/demo-prince-darji-resume.pdf",
        gridFsFileId,
        fileType: "application/pdf",
        fileSize: pdfBuffer.length,
        extractedText:
          "Prince Darji Full-Stack MERN Developer Ahmedabad India prince@careerpilot.com +91 9876543210 GitHub LinkedIn Summary: Motivated MERN stack developer experienced in React, Node.js, Express, and MongoDB. Technical Skills: JavaScript, React, Node.js, Express.js, MongoDB, Mongoose, Material UI, REST API, Git, GitHub, Docker. Projects: Built CareerPilot AI resume analyzer and job tracker serving 200+ test records and improving workflow efficiency by 45%. Experience: Full-Stack Intern at TechNova Labs (6 months) — developed REST APIs and optimized MongoDB queries by 30%. Education: Bachelor of Computer Applications (BCA), L.J. University.",
        score: 86,
        atsCompatibility: "High",
        summary:
          "Strong MERN developer resume with clear section hierarchy, quantified project outcomes, and solid technical skill coverage.",
        skills: [
          "JavaScript",
          "React",
          "Node.js",
          "Express.js",
          "MongoDB",
          "Mongoose",
          "Material UI",
          "REST API",
          "Git",
          "GitHub",
          "Docker",
        ],
        strengths: [
          "Strong technical coverage across 11 detected MERN & DevOps skills.",
          "Includes quantified impact metrics (45% efficiency gain, 30% query optimization).",
          "Dedicated project and internship sections with clear outcomes.",
        ],
        weaknesses: [
          "Consider adding automated testing frameworks (Jest / Cypress) if applicable.",
          "Tailor top keywords for each target role before submitting.",
        ],
        suggestions: [
          "Highlight live deployment URLs (Vercel / Render / AWS) next to each project.",
          "Add unit or integration testing experience if completed.",
          "Mirror exact phrasing from target job descriptions in your summary.",
        ],
        lastTargetRole: "Full-Stack MERN Developer",
        jdMatchScore: 84,
        matchedKeywords: ["React", "Node.js", "Express.js", "MongoDB", "REST API", "Git"],
        missingKeywords: ["TypeScript", "Redis"],
        jdRecommendations: [
          "Consider learning and adding TypeScript or Redis caching examples to projects.",
          "Place your MERN internship bullet points in the top half of page 1.",
        ],
        analysisSource: "built-in",
        analyzedAt: new Date(),
      });
      console.log("Seeded demo Resume.");
    }

    // 4. Seed Jobs if none exist for demo user
    const existingJobsCount = await Job.countDocuments({ user: user._id });
    if (existingJobsCount === 0) {
      await Job.insertMany([
        {
          user: user._id,
          company: "Razorpay",
          jobTitle: "Frontend Engineer (React)",
          location: "Bengaluru / Remote",
          jobType: "Full-time",
          priority: "High",
          salary: "10–14 LPA",
          status: "Interview",
          applicationDate: new Date(Date.now() - 8 * 86400000),
          jobUrl: "https://razorpay.com/jobs",
          jobDescription:
            "Looking for a React developer with strong JavaScript, REST API integration, performance optimization, and state management skills.",
          notes: "Cleared OA round; technical round scheduled.",
        },
        {
          user: user._id,
          company: "Zoho Corp",
          jobTitle: "Full-Stack Web Developer",
          location: "Chennai",
          jobType: "Full-time",
          priority: "High",
          salary: "8–11 LPA",
          status: "Applied",
          applicationDate: new Date(Date.now() - 5 * 86400000),
          notes: "Applied via campus placement portal.",
        },
        {
          user: user._id,
          company: "Postman",
          jobTitle: "Software Engineer Intern (MERN)",
          location: "Remote",
          jobType: "Internship",
          priority: "Medium",
          salary: "45k / month",
          status: "Offer",
          applicationDate: new Date(Date.now() - 18 * 86400000),
          notes: "Received internship offer! Reviewing joining date.",
        },
        {
          user: user._id,
          company: "Freshworks",
          jobTitle: "Junior Node.js Developer",
          location: "Hyderabad",
          jobType: "Full-time",
          priority: "Medium",
          salary: "7–9 LPA",
          status: "Saved",
          notes: "Need to tailor resume for Redis and microservices keywords.",
        },
        {
          user: user._id,
          company: "Infosys",
          jobTitle: "Systems Engineer",
          location: "Pune",
          jobType: "Full-time",
          priority: "Low",
          salary: "5 LPA",
          status: "Rejected",
          applicationDate: new Date(Date.now() - 25 * 86400000),
          notes: "Good practice for aptitude round.",
        },
      ]);
      console.log("Seeded 5 demo Jobs.");
    }

    // 5. Seed Interviews if none exist for demo user
    const existingIntCount = await Interview.countDocuments({ user: user._id });
    if (existingIntCount === 0) {
      await Interview.insertMany([
        {
          user: user._id,
          company: "Razorpay",
          jobTitle: "Frontend Engineer (React)",
          round: "Technical Round 1 (React & JS)",
          interviewDate: new Date(Date.now() + 2 * 86400000),
          interviewType: "Online",
          meetingLink: "https://meet.google.com/demo-careerpilot-room",
          status: "Scheduled",
          notes: "Revise React hooks, debouncing, virtual DOM, and CareerPilot project architecture.",
        },
        {
          user: user._id,
          company: "Zoho Corp",
          jobTitle: "Full-Stack Web Developer",
          round: "HR & Culture Fit",
          interviewDate: new Date(Date.now() + 5 * 86400000),
          interviewType: "Phone",
          status: "Scheduled",
          notes: "Prepare 60-second self introduction and relocation preferences.",
        },
        {
          user: user._id,
          company: "Postman",
          jobTitle: "Software Engineer Intern (MERN)",
          round: "Final Architecture Review",
          interviewDate: new Date(Date.now() - 4 * 86400000),
          interviewType: "Online",
          status: "Completed",
          notes: "Discussed REST API error handling and MongoDB indexing.",
        },
      ]);
      console.log("Seeded 3 demo Interviews.");
    }

    console.log("========================================");
    console.log("DEMO SEED COMPLETE!");
    console.log("User Login : prince@careerpilot.com / Demo@123456");
    console.log("Admin Login: admin@careerpilot.com / Admin@123456");
    console.log("========================================");

    await mongoose.disconnect();
  } catch (error) {
    console.error("Demo seed error:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDemo();
