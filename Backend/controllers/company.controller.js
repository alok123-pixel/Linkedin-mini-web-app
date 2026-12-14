import mongoose from "mongoose";
import CompanyProfile from "../models/companyprofile.model.js";
import User from "../models/user.model.js";
import { getCompanyHierarchy } from "../utils/companyHierarchy.js";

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

const normalizeBranches = (rawBranches) => {
  if (!Array.isArray(rawBranches)) return undefined;

  let mainAssigned = false;
  return rawBranches
    .map((branch) => {
      if (!branch || typeof branch !== "object") return null;
      const branchName =
        typeof branch.branchName === "string" ? branch.branchName.trim() : "";
      if (!branchName) return null;

      const location =
        typeof branch.location === "string" ? branch.location.trim() : "";
      let isMainBranch = Boolean(branch.isMainBranch);
      if (isMainBranch && mainAssigned) {
        isMainBranch = false;
      } else if (isMainBranch) {
        mainAssigned = true;
      }

      return { branchName, location, isMainBranch };
    })
    .filter(Boolean);
};

const validateParentCompanyId = async (rawParentId, selfUserId) => {
  if (rawParentId === null || rawParentId === "") {
    return { valid: true, value: null };
  }

  if (typeof rawParentId !== "string" && !mongoose.Types.ObjectId.isValid(rawParentId)) {
    return { valid: false, status: 400, message: "Invalid parent company ID" };
  }

  const candidateId = rawParentId.toString();
  if (!mongoose.Types.ObjectId.isValid(candidateId)) {
    return { valid: false, status: 400, message: "Invalid parent company ID" };
  }

  if (candidateId === selfUserId.toString()) {
    return {
      valid: false,
      status: 400,
      message: "A company cannot be its own parent company",
    };
  }

  const parentUser = await User.findOne({
    _id: candidateId,
    role: "company",
    status: "active",
  })
    .select("_id")
    .lean();

  if (!parentUser) {
    return {
      valid: false,
      status: 404,
      message: "Selected parent company account was not found",
    };
  }

  // Prevent circular parent -> branch cycles (walk up at most 10 ancestors)
  const visited = new Set([selfUserId.toString(), candidateId]);
  let cursor = candidateId;
  for (let depth = 0; depth < 10; depth += 1) {
    const ancestor = await CompanyProfile.findOne({ user: cursor })
      .select("parentCompany")
      .lean();
    const nextParent = ancestor?.parentCompany?.toString();
    if (!nextParent) break;
    if (visited.has(nextParent)) {
      return {
        valid: false,
        status: 400,
        message: "Circular parent-branch relationship is not allowed",
      };
    }
    visited.add(nextParent);
    cursor = nextParent;
  }

  return { valid: true, value: candidateId };
};

export const getCompanyDirectory = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const userFilter = {
      _id: { $ne: req.user._id },
      role: "company",
      status: "active",
    };

    const companyUsers = await User.find(userFilter)
      .select("_id name isVerified")
      .lean();

    if (!companyUsers.length) {
      return res.status(200).json({ success: true, companies: [] });
    }

    const userIds = companyUsers.map((u) => u._id);
    const profiles = await CompanyProfile.find({ user: { $in: userIds } })
      .select("user companyName industry location logo")
      .lean();

    const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));
    const searchLower = search.toLowerCase();

    const companies = companyUsers
      .map((u) => {
        const cp = profileMap.get(u._id.toString());
        return {
          userId: u._id,
          companyName: cp?.companyName || u.name,
          industry: cp?.industry || "",
          location: cp?.location || "",
          logo: cp?.logo || "",
          isVerified: Boolean(u.isVerified),
        };
      })
      .filter((item) => {
        if (!searchLower) return true;
        return (
          item.companyName.toLowerCase().includes(searchLower) ||
          item.industry.toLowerCase().includes(searchLower) ||
          item.location.toLowerCase().includes(searchLower)
        );
      })
      .sort((a, b) => a.companyName.localeCompare(b.companyName))
      .slice(0, 20);

    return res.status(200).json({ success: true, companies });
  } catch (error) {
    next(error);
  }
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
      parentCompany,
      branches,
    } = req.body;

    if (!companyName || !companyName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company name is required",
      });
    }

    let resolvedParentId = null;
    if (parentCompany !== undefined) {
      const parentCheck = await validateParentCompanyId(
        parentCompany,
        req.user._id
      );
      if (!parentCheck.valid) {
        return res.status(parentCheck.status).json({
          success: false,
          message: parentCheck.message,
        });
      }
      resolvedParentId = parentCheck.value;
    }

    const normalizedBranches = normalizeBranches(branches);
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
      parentCompany: resolvedParentId,
      ...(normalizedBranches !== undefined ? { branches: normalizedBranches } : {}),
    });

    await profile.populate("user", "name email role isVerified verifiedAt");
    const companyHierarchy = await getCompanyHierarchy(req.user._id, profile);

    return res.status(201).json({
      success: true,
      message: "Company profile created successfully",
      profile,
      companyHierarchy,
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

    const companyHierarchy = await getCompanyHierarchy(req.user._id, profile);

    return res.status(200).json({
      success: true,
      profile,
      companyHierarchy,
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
      "parentCompany",
      "branches",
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

    if (updates.parentCompany !== undefined) {
      const parentCheck = await validateParentCompanyId(
        updates.parentCompany,
        req.user._id
      );
      if (!parentCheck.valid) {
        return res.status(parentCheck.status).json({
          success: false,
          message: parentCheck.message,
        });
      }
      updates.parentCompany = parentCheck.value;
    }

    if (updates.branches !== undefined) {
      const normalizedBranches = normalizeBranches(updates.branches);
      if (normalizedBranches) {
        updates.branches = normalizedBranches;
      } else {
        delete updates.branches;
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
    ).populate("user", "name email role isVerified verifiedAt");

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found. Create it first.",
      });
    }

    const companyHierarchy = await getCompanyHierarchy(req.user._id, profile);

    return res.status(200).json({
      success: true,
      message: "Company profile updated successfully",
      profile,
      companyHierarchy,
    });

  } catch (error) {
    next(error);
  }
};
