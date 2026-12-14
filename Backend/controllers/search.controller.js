import User from "../models/user.model.js";
import CandidateProfile from "../models/candidateprofile.model.js";
import CompanyProfile from "../models/companyprofile.model.js";
import Job from "../models/job/job.model.js";
import Post from "../models/post.model.js";
import Connection from "../models/connection.model.js";
import { enrichPostsWithEngagement } from "../utils/postEnrichment.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getConnectionMap(myId, peerIds) {
  const map = new Map();
  if (!peerIds.length) return map;

  const connections = await Connection.find({
    $or: [
      { requester: myId, recipient: { $in: peerIds } },
      { recipient: myId, requester: { $in: peerIds } },
    ],
  })
    .select("requester recipient status")
    .lean();

  const myIdStr = myId.toString();

  connections.forEach((conn) => {
    const reqId = conn.requester.toString();
    const recId = conn.recipient.toString();
    const peerId = reqId === myIdStr ? recId : reqId;

    let relation = "none";
    if (conn.status === "accepted") {
      relation = "connected";
    } else if (conn.status === "pending") {
      relation = reqId === myIdStr ? "pending_sent" : "pending_received";
    }

    map.set(peerId, {
      connectionId: conn._id,
      connectionStatus: relation,
    });
  });

  return map;
}

// GLOBAL SEARCH ACROSS PEOPLE, COMPANIES, JOBS, AND POSTS
export const globalSearch = async (req, res, next) => {
  try {
    const rawQuery = String(req.query.q || "").trim();
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 25)
        : 5;

    if (!rawQuery) {
      return res.status(200).json({
        success: true,
        query: "",
        people: [],
        companies: [],
        jobs: [],
        posts: [],
      });
    }

    const regex = new RegExp(escapeRegex(rawQuery), "i");
    const myId = req.user._id;

    // 1. Find matching candidate & company profiles + matching users
    const [matchedCandidateProfiles, matchedCompanyProfiles, matchedUsers] =
      await Promise.all([
        CandidateProfile.find({
          $or: [{ headline: regex }, { location: regex }, { skills: regex }],
        })
          .select("user headline location profileImage skills")
          .limit(limit * 2)
          .lean(),
        CompanyProfile.find({
          $or: [{ companyName: regex }, { industry: regex }, { location: regex }],
        })
          .select("user companyName industry location logo")
          .limit(limit * 2)
          .lean(),
        User.find({
          _id: { $ne: myId },
          status: "active",
          role: { $in: ["candidate", "company"] },
          $or: [{ name: regex }, { email: regex }],
        })
          .select("name email role")
          .limit(limit * 2)
          .lean(),
      ]);

    const userIdSet = new Set(matchedUsers.map((u) => u._id.toString()));
    matchedCandidateProfiles.forEach((p) => {
      if (p.user.toString() !== myId.toString()) {
        userIdSet.add(p.user.toString());
      }
    });
    matchedCompanyProfiles.forEach((p) => {
      if (p.user.toString() !== myId.toString()) {
        userIdSet.add(p.user.toString());
      }
    });

    const allCandidateAndCompanyUsers = userIdSet.size
      ? await User.find({
          _id: { $in: Array.from(userIdSet) },
          status: "active",
          role: { $in: ["candidate", "company"] },
        })
          .select("name email role isVerified")
          .lean()
      : [];

    const verifiedCompanyIds =
      req.user.role === "admin"
        ? null
        : await User.find({
            role: "company",
            status: "active",
            isVerified: true,
          }).distinct("_id");

    const candidateUserIds = allCandidateAndCompanyUsers
      .filter((u) => u.role === "candidate")
      .map((u) => u._id);
    const companyUserIds = allCandidateAndCompanyUsers
      .filter((u) => u.role === "company")
      .map((u) => u._id);

    const [
      fullCandidateProfiles,
      fullCompanyProfiles,
      connectionMap,
      jobsRaw,
      postsRaw,
    ] = await Promise.all([
      candidateUserIds.length
        ? CandidateProfile.find({ user: { $in: candidateUserIds } })
            .select("user headline location profileImage skills")
            .lean()
        : Promise.resolve([]),
      companyUserIds.length
        ? CompanyProfile.find({ user: { $in: companyUserIds } })
            .select("user companyName industry location logo")
            .lean()
        : Promise.resolve([]),
      getConnectionMap(
        myId,
        allCandidateAndCompanyUsers.map((u) => u._id)
      ),
      Job.find({
        status: "active",
        ...(verifiedCompanyIds ? { company: { $in: verifiedCompanyIds } } : {}),
        $or: [
          { title: regex },
          { location: regex },
          { skills: regex },
          { employmentType: regex },
        ],
      })
        .populate("company", "name email isVerified")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      Post.find({
        status: "active",
        content: regex,
      })
        .populate("author", "name email role")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
    ]);

    const candidateProfileMap = new Map(
      fullCandidateProfiles.map((p) => [p.user.toString(), p])
    );
    const companyProfileMap = new Map(
      fullCompanyProfiles.map((p) => [p.user.toString(), p])
    );

    const people = allCandidateAndCompanyUsers
      .filter((u) => u.role === "candidate")
      .slice(0, limit)
      .map((u) => {
        const idStr = u._id.toString();
        const conn = connectionMap.get(idStr) || {
          connectionId: null,
          connectionStatus: "none",
        };
        return {
          ...u,
          profile: candidateProfileMap.get(idStr) || null,
          ...conn,
        };
      });

    const companies = allCandidateAndCompanyUsers
      .filter((u) => u.role === "company")
      .slice(0, limit)
      .map((u) => {
        const idStr = u._id.toString();
        const conn = connectionMap.get(idStr) || {
          connectionId: null,
          connectionStatus: "none",
        };
        return {
          ...u,
          profile: companyProfileMap.get(idStr) || null,
          ...conn,
        };
      });

    // Enrich jobs with company profiles
    const jobCompanyIds = [
      ...new Set(
        jobsRaw.map((j) => j.company?._id?.toString()).filter(Boolean)
      ),
    ];
    const jobCompanyProfiles = jobCompanyIds.length
      ? await CompanyProfile.find({ user: { $in: jobCompanyIds } })
          .select("user companyName logo industry location")
          .lean()
      : [];
    const jobCompanyMap = new Map(
      jobCompanyProfiles.map((cp) => [cp.user.toString(), cp])
    );

    const jobs = jobsRaw.map((job) => ({
      ...job,
      companyVerified: Boolean(job.company?.isVerified),
      companyProfile: job.company?._id
        ? jobCompanyMap.get(job.company._id.toString()) || null
        : null,
    }));

    // Enrich posts with engagement and author profile
    const enrichedPosts = await enrichPostsWithEngagement(postsRaw, myId);
    const postAuthorIds = [
      ...new Set(
        enrichedPosts.map((p) => p.author?._id?.toString()).filter(Boolean)
      ),
    ];
    const [postCandidateProfiles, postCompanyProfiles] = await Promise.all([
      postAuthorIds.length
        ? CandidateProfile.find({ user: { $in: postAuthorIds } })
            .select("user headline profileImage")
            .lean()
        : Promise.resolve([]),
      postAuthorIds.length
        ? CompanyProfile.find({ user: { $in: postAuthorIds } })
            .select("user companyName industry logo")
            .lean()
        : Promise.resolve([]),
    ]);

    const postAuthorProfileMap = new Map();
    postCandidateProfiles.forEach((p) =>
      postAuthorProfileMap.set(p.user.toString(), p)
    );
    postCompanyProfiles.forEach((p) =>
      postAuthorProfileMap.set(p.user.toString(), p)
    );

    const posts = enrichedPosts.map((post) => ({
      ...post,
      authorProfile: post.author?._id
        ? postAuthorProfileMap.get(post.author._id.toString()) || null
        : null,
    }));

    return res.status(200).json({
      success: true,
      query: rawQuery,
      people,
      companies,
      jobs,
      posts,
    });
  } catch (error) {
    next(error);
  }
};
