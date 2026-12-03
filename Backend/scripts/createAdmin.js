import bcrypt from "bcrypt";
import mongoose from "mongoose";
import "../config/env.js";
import connectDB from "../config/db.js";
import User from "../models/user.model.js";

/**
 * CLI helper to create a new admin or promote an existing user to admin.
 * Usage: node scripts/createAdmin.js <email> [password] [name]
 */
async function main() {
  const [, , rawEmail, password, ...nameParts] = process.argv;

  if (!rawEmail) {
    console.error("Usage: node scripts/createAdmin.js <email> [password] [name]");
    process.exit(1);
  }

  const email = rawEmail.trim().toLowerCase();
  const name = nameParts.join(" ").trim() || "Platform Admin";

  await connectDB();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    existingUser.role = "admin";
    existingUser.status = "active";
    if (password) {
      if (password.length < 8) {
        console.error("Password must be at least 8 characters");
        await mongoose.disconnect();
        process.exit(1);
      }
      existingUser.password = await bcrypt.hash(password, 12);
    }
    await existingUser.save();
    console.log(`Promoted existing user ${email} to active admin.`);
  } else {
    if (!password || password.length < 8) {
      console.error(
        "New admin account requires a password of at least 8 characters."
      );
      await mongoose.disconnect();
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
      status: "active",
    });
    console.log(`Created new admin account: ${email}`);
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error("Admin script error:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
