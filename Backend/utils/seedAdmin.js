import bcrypt from "bcrypt";
import User from "../models/user.model.js";

/**
 * Ensures the admin account defined in .env exists in MongoDB and stays synced.
 */
export async function seedAdminFromEnv() {
  try {
    const rawEmail = process.env.ADMIN_EMAIL;
    const rawPassword = process.env.ADMIN_PASSWORD;
    const adminName = (process.env.ADMIN_NAME || "Platform Admin").trim();

    if (!rawEmail || !rawPassword) {
      return;
    }

    const email = rawEmail.trim().toLowerCase();
    const password = String(rawPassword);

    if (password.length < 8) {
      console.warn(
        "ADMIN_PASSWORD must be at least 8 characters; skipping admin seed."
      );
      return;
    }

    const existingAdmin = await User.findOne({ email }).select("+password");

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(password, 12);
      await User.create({
        name: adminName,
        email,
        password: hashedPassword,
        role: "admin",
        status: "active",
      });
      console.log(`Seeded admin account from .env: ${email}`);
      return;
    }

    let needsSave = false;

    if (existingAdmin.role !== "admin") {
      existingAdmin.role = "admin";
      needsSave = true;
    }
    if (existingAdmin.status !== "active") {
      existingAdmin.status = "active";
      needsSave = true;
    }
    if (existingAdmin.name !== adminName && adminName) {
      existingAdmin.name = adminName;
      needsSave = true;
    }

    const passwordMatches = await bcrypt.compare(
      password,
      existingAdmin.password
    );
    if (!passwordMatches) {
      existingAdmin.password = await bcrypt.hash(password, 12);
      needsSave = true;
    }

    if (needsSave) {
      await existingAdmin.save();
      console.log(`Synced admin account from .env: ${email}`);
    }
  } catch (error) {
    console.error("Failed to seed admin from .env:", error.message);
  }
}
