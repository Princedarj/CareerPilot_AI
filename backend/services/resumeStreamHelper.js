const fs = require("fs");
const path = require("path");
const {
  findGridFSFile,
  openGridFSDownloadStream,
} = require("./gridfsService");

function resolveResumeContentType(resume) {
  if (resume.fileType) return resume.fileType;
  const extension = path.extname(resume.originalName || "").toLowerCase();
  if (extension === ".pdf") return "application/pdf";
  if (extension === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (extension === ".doc") return "application/msword";
  return "application/octet-stream";
}

function findLegacyDiskPath(resume) {
  const uploadsDirectory = path.resolve(__dirname, "../uploads");
  const candidateByField = resume.filePath
    ? path.isAbsolute(resume.filePath)
      ? path.resolve(resume.filePath)
      : path.resolve(__dirname, "..", resume.filePath)
    : null;
  const candidateByName = resume.fileName
    ? path.resolve(uploadsDirectory, path.basename(resume.fileName))
    : null;

  for (const candidate of [candidateByField, candidateByName]) {
    if (!candidate) continue;
    const relativePath = path.relative(uploadsDirectory, candidate);
    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      continue;
    }
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function streamResumeFile(resume, res) {
  const contentType = resolveResumeContentType(resume);
  const encodedName = encodeURIComponent(resume.originalName || "resume");

  if (resume.gridFsFileId) {
    const gridFile = await findGridFSFile(resume.gridFsFileId);
    if (gridFile) {
      res.setHeader("Content-Type", gridFile.contentType || contentType);
      res.setHeader("Content-Length", gridFile.length);
      res.setHeader("Content-Disposition", `inline; filename="${encodedName}"`);

      const stream = openGridFSDownloadStream(resume.gridFsFileId);
      stream.on("error", (err) => {
        console.error("GridFS stream error:", err.message);
        if (!res.headersSent) {
          res.status(500).json({ message: "Failed to stream resume file." });
        }
      });
      return stream.pipe(res);
    }
  }

  const diskPath = findLegacyDiskPath(resume);
  if (diskPath) {
    const stat = fs.statSync(diskPath);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", stat.size);
    res.setHeader("Content-Disposition", `inline; filename="${encodedName}"`);
    return res.sendFile(diskPath, { dotfiles: "allow" });
  }

  return res.status(404).json({
    message: "Resume file is not stored on the server. Extracted text and AI audit remain available.",
  });
}

module.exports = {
  findLegacyDiskPath,
  streamResumeFile,
};
