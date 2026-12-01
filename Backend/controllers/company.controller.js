import CompanyProfile from "../models/companyprofile.model.js";




// CREATE COMPANY PROFILE
export const createCompanyProfile = async (req, res, next) => {
  try {
    if (req.user.role !== "company") {
      return res.status(403).json({
        success: false,
        message: "Only companies can create this profile",
      });
    }

    const existingProfile = await CompanyProfile.findOne({
      user: req.user._id,
    });

    if (existingProfile) {
      return res.status(409).json({
        success: false,
        message: "Company profile already exists",
      });
    }

    const {
      companyName,
      description,
      website,
      industry,
      location,
      logo,
      employeeCount,
    } = req.body;

    if (!companyName || !companyName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company name is required",
      });
    }

    const profile = await CompanyProfile.create({
      user: req.user._id,
      companyName: companyName.trim(),
      description,
      website,
      industry,
      location,
      logo,
      employeeCount,
    });

    return res.status(201).json({
      success: true,
      message: "Company profile created successfully",
      profile,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Company profile already exists",
      });
    }

    next(error);
  }
};


// GET MY COMPANY PROFILE
export const getMyCompanyProfile = async (req, res, next) => {
  try {
    if (req.user.role !== "company") {
      return res.status(403).json({
        success: false,
        message: "Only companies can access this profile",
      });
    }

    const profile = await CompanyProfile.findOne({
      user: req.user._id,
    }).populate("user", "name email role");

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });

  } catch (error) {
    next(error);
  }
};


// UPDATE MY COMPANY PROFILE
export const updateCompanyProfile = async (req, res, next) => {
  try {
    if (req.user.role !== "company") {
      return res.status(403).json({
        success: false,
        message: "Only companies can update this profile",
      });
    }

    const allowedFields = [
      "companyName",
      "description",
      "website",
      "industry",
      "location",
      "logo",
      "employeeCount",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (typeof updates.companyName === "string") {
      updates.companyName = updates.companyName.trim();

      if (!updates.companyName) {
        return res.status(400).json({
          success: false,
          message: "Company name cannot be empty",
        });
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    const profile = await CompanyProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found. Create it first.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Company profile updated successfully",
      profile,
    });

  } catch (error) {
    next(error);
  }
};
