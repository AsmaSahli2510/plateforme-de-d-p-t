/**
 * Creates (or resets) a default admin account for local testing.
 *
 * Usage:
 *   node seedAdmin.js
 *
 * Default credentials (override via .env if you want different ones):
 *   email:    admin@gmail.com
 *   password: admin123
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const { Admin } = require("./models/User");

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@gmail.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "admin123";
const ADMIN_NAME = process.env.SEED_ADMIN_NAME || "Admin";

async function run() {
  const dbName = process.env.DB || "ElectsyDB";
  await mongoose.connect(`mongodb://127.0.0.1/${dbName}`);
  console.log(`Connected to database "${dbName}"`);

  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

  const existing = await Admin.findOne({ email: ADMIN_EMAIL });

  if (existing) {
    existing.password = hashedPassword;
    existing.isActive = true;
    existing.shopName = existing.shopName || "Electsy";
    existing.failedLoginAttempts = 0;
    existing.lockUntil = undefined;
    await existing.save();
    console.log(`✅ Existing admin "${ADMIN_EMAIL}" updated / reactivated.`);
  } else {
    await Admin.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "admin",
      isActive: true,
      shopName: "Electsy",
    });
    console.log(`✅ Admin account created.`);
  }

  console.log("--------------------------------------------------");
  console.log(`Login with:  email: ${ADMIN_EMAIL}   password: ${ADMIN_PASSWORD}`);
  console.log("--------------------------------------------------");

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("❌ Failed to seed admin account:", err);
  process.exit(1);
});
