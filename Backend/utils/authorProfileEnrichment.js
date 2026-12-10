import CandidateProfile from "../models/candidateprofile.model.js";
import CompanyProfile from "../models/companyprofile.model.js";

/**
 * Attach current profileImage (and company displayName) onto populated `.author` objects.
 */
export async function attachAuthorProfileImages(items) {
  if (!Array.isArray(items) || items.length === 0) return [];

  const candidateIds = [];
  const companyIds = [];

  items.forEach((item) => {
    const author = item?.author;
    if (!author?._id) return;

    if (author.role === "candidate") {
      candidateIds.push(author._id);
    } else if (author.role === "company") {
      companyIds.push(author._id);
    }
  });

  const uniqueCandidateIds = [...new Set(candidateIds.map((id) => id.toString()))];
  const uniqueCompanyIds = [...new Set(companyIds.map((id) => id.toString()))];

  const [candidateProfiles, companyProfiles] = await Promise.all([
    uniqueCandidateIds.length > 0
      ? CandidateProfile.find({ user: { $in: uniqueCandidateIds } })
          .select("user profileImage")
          .lean()
      : Promise.resolve([]),
    uniqueCompanyIds.length > 0
      ? CompanyProfile.find({ user: { $in: uniqueCompanyIds } })
          .select("user logo companyName")
          .lean()
      : Promise.resolve([]),
  ]);

  const candidateImageMap = new Map(
    candidateProfiles.map((cp) => [cp.user.toString(), cp.profileImage || ""])
  );
  const companyProfileMap = new Map(
    companyProfiles.map((cp) => [cp.user.toString(), cp])
  );

  return items.map((item) => {
    if (!item?.author?._id) return item;

    const authorId = item.author._id.toString();
    let profileImage = "";
    let displayName = item.author.name;

    if (item.author.role === "candidate") {
      profileImage = candidateImageMap.get(authorId) || "";
    } else if (item.author.role === "company") {
      const cp = companyProfileMap.get(authorId);
      profileImage = cp?.logo || "";
      if (cp?.companyName) {
        displayName = cp.companyName;
      }
    }

    return {
      ...item,
      author: {
        ...item.author,
        name: displayName,
        profileImage,
      },
    };
  });
}
