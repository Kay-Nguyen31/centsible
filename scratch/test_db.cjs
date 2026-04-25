
const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/financial-manager";

async function testConnection() {
  console.log("Connecting to:", MONGODB_URI.split('@')[1] || MONGODB_URI); // Log URI without password
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB connected successfully");
    process.exit(0);
  } catch (error) {
    console.error("MongoDB connection error details:", error);
    process.exit(1);
  }
}

testConnection();
