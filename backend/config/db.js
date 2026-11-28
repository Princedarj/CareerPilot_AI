const dns = require("dns");
const mongoose = require("mongoose");

function configureDnsIfNeeded() {
  try {
    const servers = dns.getServers();
    const onlyLoopback =
      servers.length === 0 ||
      servers.every((s) => s === "127.0.0.1" || s === "::1");
    if (onlyLoopback) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }
  } catch (err) {
    console.warn("DNS configuration warning:", err.message);
  }
}

async function ensureNonUniqueResumeUserIndex() {
  try {
    const collection = mongoose.connection.db.collection("resumes");
    const indexes = await collection.indexes();
    const uniqueUserIdx = indexes.find(
      (idx) => idx.key && idx.key.userId === 1 && idx.unique === true
    );
    if (uniqueUserIdx) {
      await collection.dropIndex(uniqueUserIdx.name);
      await collection.createIndex({ userId: 1 });
      console.log("Migrated resumes.userId index to support multiple versions.");
    }
  } catch (err) {
    if (err.codeName !== "NamespaceNotFound") {
      console.warn("Resume index migration check:", err.message);
    }
  }
}

async function connectDB() {
  configureDnsIfNeeded();
  const conn = await mongoose.connect(process.env.MONGO_URI);
  await ensureNonUniqueResumeUserIndex();
  return conn;
}

module.exports = connectDB;
