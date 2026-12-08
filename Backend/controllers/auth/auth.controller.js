
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../../models/user.model.js";
import CandidateProfile from "../../models/candidateprofile.model.js";
import CompanyProfile from "../../models/companyprofile.model.js";
import { sendEmail } from "../../utils/sendEmail.js";

const getUserProfileImage = async (user) => {
  if (!user?._id) return "";

  if (user.role === "candidate") {
    const profile = await CandidateProfile.findOne({ user: user._id })
      .select("profileImage")
      .lean();
    return profile?.profileImage || "";
  }

  if (user.role === "company") {
    const profile = await CompanyProfile.findOne({ user: user._id })
      .select("logo")
      .lean();
    return profile?.logo || "";
  }

  return "";
};

const buildAuthUserPayload = async (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isVerified: Boolean(user.isVerified),
  profileImage: await getUserProfileImage(user),
});

// Generate access and refresh tokens
const generateTokens = (user) => {
  const payload = {
    id: user._id,
    role: user.role,
  };

  const accessToken = jwt.sign(
    payload,
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m" }
  );

  const refreshToken = jwt.sign(
    payload,
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d" }
  );

  return { accessToken, refreshToken };
};

// Hash refresh token before saving in database
const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Set authentication cookies
const setTokenCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 15 * 60 * 1000,
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// REGISTER
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const role = req.body.role || "candidate";

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (!["candidate", "company"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: Boolean(user.isVerified),
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    next(error);
  }
};

// Shared credential verification helper with role enforcement
const authenticateUser = async (
  req,
  res,
  next,
  { allowedRoles, roleErrorMessage }
) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password +refreshTokenHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is restricted",
      });
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: roleErrorMessage,
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    setTokenCookies(res, accessToken, refreshToken);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: await buildAuthUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// LOGIN (Candidate / Company)
export const login = (req, res, next) =>
  authenticateUser(req, res, next, {
    allowedRoles: ["candidate", "company"],
    roleErrorMessage: "Admins must sign in via the Admin Portal",
  });

// ADMIN LOGIN (Admin only)
export const adminLogin = (req, res, next) =>
  authenticateUser(req, res, next, {
    allowedRoles: ["admin"],
    roleErrorMessage: "Access denied. Admin privileges required.",
  });

// GET CURRENT USER
export const getCurrentUser = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: await buildAuthUserPayload(req.user),
    });
  } catch (error) {
    next(error);
  }
};

// REFRESH ACCESS TOKEN
export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not found",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.REFRESH_TOKEN_SECRET
    );

    const user = await User.findById(decoded.id)
      .select("+refreshTokenHash");

    if (!user || user.status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Invalid or restricted account",
      });
    }

    const tokenHash = hashToken(token);

    if (user.refreshTokenHash !== tokenHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token",
      });
    }

    // Rotate tokens
    const tokens = generateTokens(user);

    user.refreshTokenHash = hashToken(tokens.refreshToken);
    await user.save();

    setTokenCookies(res, tokens.accessToken, tokens.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
    });
  } catch (error) {
    if (error.name === "TokenExpiredError" ||
        error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token",
      });
    }

    next(error);
  }
};

// LOGOUT
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;

    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          process.env.REFRESH_TOKEN_SECRET
        );

        await User.findByIdAndUpdate(decoded.id, {
          $unset: { refreshTokenHash: 1 },
        });
      } catch {
        // Even if token is invalid or expired, clear cookies.
      }
    }

    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
};

// FORGOT PASSWORD (Candidate / Company)
export const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const genericResponse = {
      success: true,
      message:
        "If an account with that email exists, a password reset link has been sent.",
    };

    const user = await User.findOne({
      email,
      status: "active",
      role: { $in: ["candidate", "company"] },
    });

    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const clientBase = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");
    const resetUrl = `${clientBase}/reset-password/${rawToken}`;

    const text = [
      `Hi ${user.name},`,
      "",
      "We received a request to reset your Brighter password.",
      `Reset your password using this link (valid for 15 minutes): ${resetUrl}`,
      "",
      "If you didn't request this, you can safely ignore this email.",
    ].join("\n");

    const safeName = String(user.name || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #f8fafc; color: #1f2937; border-radius: 12px;">
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="margin: 0 0 8px; color: #1d4ed8; font-size: 20px;">Reset Your Password</h2>
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.5;">
            Hi <strong>${safeName}</strong>, we received a request to reset your <strong>Brighter</strong> account password.
          </p>
          <p style="margin: 0 0 18px; font-size: 13px; color: #475569;">
            Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
          </p>
          <a href="${resetUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 11px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">
            Reset Password
          </a>
          <p style="margin: 18px 0 0; font-size: 12px; color: #64748b; word-break: break-all;">
            Or copy this link: <a href="${resetUrl}" style="color: #2563eb;">${resetUrl}</a>
          </p>
          <p style="margin: 14px 0 0; font-size: 12px; color: #94a3b8;">
            If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      </div>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your Brighter password",
        text,
        html,
      });
    } catch (emailError) {
      user.resetPasswordTokenHash = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      if (emailError.statusCode) {
        return res.status(emailError.statusCode).json({
          success: false,
          message: emailError.message,
        });
      }
      throw emailError;
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    next(error);
  }
};

// RESET PASSWORD USING TOKEN
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Reset token is required",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const tokenHash = hashToken(token);

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
      status: "active",
    }).select("+resetPasswordTokenHash +resetPasswordExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired",
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    user.refreshTokenHash = undefined;
    await user.save();

    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");

    return res.status(200).json({
      success: true,
      message: "Password reset successful! You can now sign in.",
    });
  } catch (error) {
    next(error);
  }
};
