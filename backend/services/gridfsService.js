const mongoose = require("mongoose");
const { Readable } = require("stream");

const BUCKET_NAME = "resumeFiles";

function getBucket() {
  if (!mongoose.connection?.db) {
    throw new Error("MongoDB connection is not ready.");
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: BUCKET_NAME,
  });
}

function uploadBufferToGridFS(buffer, filename, contentType, metadata = {}) {
  return new Promise((resolve, reject) => {
    const bucket = getBucket();
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata,
    });
    const readable = Readable.from(buffer);
    readable.on("error", reject);
    uploadStream.on("error", reject);
    uploadStream.on("finish", () => resolve(uploadStream.id));
    readable.pipe(uploadStream);
  });
}

async function deleteGridFSFile(fileId) {
  if (!fileId) return;
  try {
    const bucket = getBucket();
    const objectId =
      typeof fileId === "string" ? new mongoose.Types.ObjectId(fileId) : fileId;
    await bucket.delete(objectId);
  } catch (err) {
    if (!String(err.message).includes("FileNotFound")) {
      console.warn("GridFS delete warning:", err.message);
    }
  }
}

async function findGridFSFile(fileId) {
  if (!fileId) return null;
  const bucket = getBucket();
  const objectId =
    typeof fileId === "string" ? new mongoose.Types.ObjectId(fileId) : fileId;
  const files = await bucket.find({ _id: objectId }).toArray();
  return files[0] || null;
}

function openGridFSDownloadStream(fileId) {
  const bucket = getBucket();
  const objectId =
    typeof fileId === "string" ? new mongoose.Types.ObjectId(fileId) : fileId;
  return bucket.openDownloadStream(objectId);
}

module.exports = {
  uploadBufferToGridFS,
  deleteGridFSFile,
  findGridFSFile,
  openGridFSDownloadStream,
};
