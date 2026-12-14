import CompanyProfile from "../models/companyprofile.model.js";
import User from "../models/user.model.js";

/**
 * Resolve Parent Company, Linked Subsidiary Branches, and In-Profile Office Branches
 * for a company profile.
 */
export async function getCompanyHierarchy(companyUserId, companyProfile) {
  const officeBranches = Array.isArray(companyProfile?.branches)
    ? companyProfile.branches.map((branch) => ({
        _id: branch._id,
        branchName: branch.branchName || "",
        location: branch.location || "",
        isMainBranch: Boolean(branch.isMainBranch),
      }))
    : [];

  if (!companyUserId) {
    return {
      hierarchyRole: officeBranches.some((b) => b.isMainBranch)
        ? "Parent Company"
        : null,
      parentCompany: null,
      linkedBranches: [],
      officeBranches,
    };
  }

  const parentUserId = companyProfile?.parentCompany || null;

  const [parentProfile, parentUser, rawChildProfiles] = await Promise.all([
    parentUserId
      ? CompanyProfile.findOne({ user: parentUserId })
          .select("user companyName industry location logo employeeCount")
          .lean()
      : Promise.resolve(null),
    parentUserId
      ? User.findOne({ _id: parentUserId, role: "company", status: "active" })
          .select("_id name isVerified")
          .lean()
      : Promise.resolve(null),
    CompanyProfile.find({ parentCompany: companyUserId })
      .select("user companyName industry location logo employeeCount")
      .sort({ companyName: 1 })
      .lean(),
  ]);

  let parentCompany = null;
  if (parentUser) {
    parentCompany = {
      userId: parentUser._id,
      companyName: parentProfile?.companyName || parentUser.name || "Parent Company",
      industry: parentProfile?.industry || "",
      location: parentProfile?.location || "",
      logo: parentProfile?.logo || "",
      employeeCount: parentProfile?.employeeCount || "",
      isVerified: Boolean(parentUser.isVerified),
    };
  }

  const childUserIds = rawChildProfiles.map((item) => item.user).filter(Boolean);
  const activeChildUsers = childUserIds.length
    ? await User.find({
        _id: { $in: childUserIds },
        role: "company",
        status: "active",
      })
        .select("_id name isVerified")
        .lean()
    : [];

  const childUserMap = new Map(
    activeChildUsers.map((u) => [u._id.toString(), u])
  );

  const linkedBranches = rawChildProfiles
    .filter((item) => item.user && childUserMap.has(item.user.toString()))
    .map((item) => {
      const childUser = childUserMap.get(item.user.toString());
      return {
        userId: childUser._id,
        companyName: item.companyName || childUser.name || "Branch",
        industry: item.industry || "",
        location: item.location || "",
        logo: item.logo || "",
        employeeCount: item.employeeCount || "",
        isVerified: Boolean(childUser.isVerified),
      };
    });

  let hierarchyRole = null;
  if (parentCompany) {
    hierarchyRole = "Branch";
  } else if (
    linkedBranches.length > 0 ||
    officeBranches.some((b) => b.isMainBranch)
  ) {
    hierarchyRole = "Parent Company";
  }

  return {
    hierarchyRole,
    parentCompany,
    linkedBranches,
    officeBranches,
  };
}
