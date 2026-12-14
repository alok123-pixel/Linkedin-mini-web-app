
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

// Authenticate user using access token
export const protect = async (req, res, next) => {
  try {
    // 1. Read access token from cookie
    const token = req.cookies?.accessToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. Please login first.",
      });
    }

    // 2. Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.ACCESS_TOKEN_SECRET
    );

    // 3. Find user in database
    const user = await User.findById(decoded.id)
      .select("-password -refreshTokenHash")
      .lean();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }

    // 4. Check account status
    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is restricted.",
      });
    }

    // 5. Attach user to request
    req.user = user;

    next();

  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token.",
      });
    }

    next(error);
  }
};

// Authorize user based on role
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};
