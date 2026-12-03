import CandidateProfile from "../models/candidateprofile.model.js";
import CompanyProfile from "../models/companyprofile.model.js";

/**
 * Enrich notification objects with actor avatar/logo and company display name.
 */
export async function enrichNotificationsWithActors(notifications) {
  if (!notifications.length) return [];

  const actors = notifications.map((item) => item.actor).filter(Boolean);
  const candidateIds = actors
    .filter((actor) => actor?.role === "candidate")
    .map((actor) => actor._id);
  const companyIds = actors
    .filter((actor) => actor?.role === "company")
    .map((actor) => actor._id);

  const [candidateProfiles, companyProfiles] = await Promise.all([
    candidateIds.length
      ? CandidateProfile.find({ user: { $in: candidateIds } })
          .select("user profileImage")
          .lean()
      : Promise.resolve([]),
    companyIds.length
      ? CompanyProfile.find({ user: { $in: companyIds } })
          .select("user companyName logo")
          .lean()
      : Promise.resolve([]),
  ]);

  const avatarMap = new Map();

  candidateProfiles.forEach((profile) => {
    avatarMap.set(profile.user.toString(), {
      avatar: profile.profileImage || "",
      displayName: "",
    });
  });

  companyProfiles.forEach((profile) => {
    avatarMap.set(profile.user.toString(), {
      avatar: profile.logo || "",
      displayName: profile.companyName || "",
    });
  });

  return notifications.map((item) => {
    const plain = typeof item.toObject === "function" ? item.toObject() : item;
    const actorId = plain.actor?._id?.toString();
    const actorMeta = actorId ? avatarMap.get(actorId) : null;

    return {
      ...plain,
      actor: plain.actor
        ? {
            ...plain.actor,
            avatar: actorMeta?.avatar || "",
            displayName: actorMeta?.displayName || plain.actor.name,
          }
        : null,
    };
  });
}
