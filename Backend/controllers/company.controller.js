import CompanyProfile from "../models/companyprofile.model.js";

const parseCoordinate = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const normalizeLocationDetails = (details) => {
  if (!details || typeof details !== "object") return undefined;

  return {
    addressLine:
      typeof details.addressLine === "string" ? details.addressLine.trim() : "",
    city: typeof details.city === "string" ? details.city.trim() : "",
    state: typeof details.state === "string" ? details.state.trim() : "",
    country: typeof details.country === "string" ? details.country.trim() : "",
    postalCode:
      typeof details.postalCode === "string" ? details.postalCode.trim() : "",
    latitude: parseCoordinate(details.latitude),
    longitude: parseCoordinate(details.longitude),
  };
};

const formatLocationSummary = (details, fallbackLocation = "") => {
  if (typeof fallbackLocation === "string" && fallbackLocation.trim()) {
    return fallbackLocation.trim();
  }

  if (!details) return "";

  const primaryParts = [details.city, details.state, details.country].filter(
    Boolean
  );
  if (primaryParts.length > 0) {
    return primaryParts.join(", ");
  }

  return [details.addressLine, details.postalCode].filter(Boolean).join(", ");
};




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
      locationDetails,
      logo,
      employeeCount,
    } = req.body;

    if (!companyName || !companyName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company name is required",
      });
    }

    const normalizedDetails = normalizeLocationDetails(locationDetails);
    const resolvedLocation = formatLocationSummary(normalizedDetails, location);

    const profile = await CompanyProfile.create({
      user: req.user._id,
      companyName: companyName.trim(),
      description,
      website,
      industry,
      location: resolvedLocation,
      ...(normalizedDetails ? { locationDetails: normalizedDetails } : {}),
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
    }).populate("user", "name email role isVerified verifiedAt");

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
      "locationDetails",
      "logo",
      "employeeCount",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.locationDetails !== undefined) {
      const normalizedDetails = normalizeLocationDetails(
        updates.locationDetails
      );
      if (normalizedDetails) {
        updates.locationDetails = normalizedDetails;
        updates.location = formatLocationSummary(
          normalizedDetails,
          updates.location
        );
      } else {
        delete updates.locationDetails;
      }
    } else if (typeof updates.location === "string") {
      updates.location = updates.location.trim();
    }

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
