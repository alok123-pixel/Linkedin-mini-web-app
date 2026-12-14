import mongoose from "mongoose";
import User from "../models/user.model.js";
import Connection from "../models/connection.model.js";
import CandidateProfile from "../models/candidateprofile.model.js";
import CompanyProfile from "../models/companyprofile.model.js";
import Post from "../models/post.model.js";
import Job from "../models/job/job.model.js";
import { createNotification } from "../utils/createNotification.js";
import { getCompanyHierarchy } from "../utils/companyHierarchy.js";

async function loadProfilesMap(users) {
  const candidateIds = users
    .filter((u) => u.role === "candidate")
    .map((u) => u._id);
  const companyIds = users
    .filter((u) => u.role === "company")
    .map((u) => u._id);

  const [candidateProfiles, companyProfiles] = await Promise.all([
    candidateIds.length
      ? CandidateProfile.find({ user: { $in: candidateIds } })
          .select("user headline location profileImage skills")
          .lean()
      : Promise.resolve([]),
    companyIds.length
      ? CompanyProfile.find({ user: { $in: companyIds } })
          .select("user companyName industry location logo")
          .lean()
      : Promise.resolve([]),
  ]);

  const map = new Map();
  candidateProfiles.forEach((p) => map.set(p.user.toString(), p));
  companyProfiles.forEach((p) => map.set(p.user.toString(), p));
  return map;
}

// DISCOVER PEOPLE WITH CONNECTION STATUS
export const getPeople = async (req, res, next) => {
  try {
    const filter = {
      _id: { $ne: req.user._id },
      status: "active",
      role: { $in: ["candidate", "company"] },
    };

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(req.query.search.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select("name email role isVerified")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const [profilesMap, connections] = await Promise.all([
      loadProfilesMap(users),
      Connection.find({
        $or: [{ requester: req.user._id }, { recipient: req.user._id }],
      }).lean(),
    ]);

    const connectionByPeer = new Map();
    const myId = req.user._id.toString();

    connections.forEach((conn) => {
      const reqId = conn.requester.toString();
      const recId = conn.recipient.toString();
      const peerId = reqId === myId ? recId : reqId;

      let relation = "none";
      if (conn.status === "accepted") {
        relation = "connected";
      } else if (conn.status === "pending") {
        relation = reqId === myId ? "pending_sent" : "pending_received";
      }

      connectionByPeer.set(peerId, {
        connectionId: conn._id,
        relation,
      });
    });

    const people = users.map((u) => {
      const peerId = u._id.toString();
      const connInfo = connectionByPeer.get(peerId) || {
        connectionId: null,
        relation: "none",
      };

      return {
        ...u,
        profile: profilesMap.get(peerId) || null,
        connectionId: connInfo.connectionId,
        connectionStatus: connInfo.relation,
      };
    });

    return res.status(200).json({
      success: true,
      people,
    });
  } catch (error) {
    next(error);
  }
};

// GET MY ACCEPTED CONNECTIONS
export const getMyConnections = async (req, res, next) => {
  try {
    const myId = req.user._id.toString();

    const connections = await Connection.find({
      status: "accepted",
      $or: [{ requester: req.user._id }, { recipient: req.user._id }],
    })
      .populate("requester", "name email role isVerified")
      .populate("recipient", "name email role isVerified")
      .sort({ updatedAt: -1 })
      .lean();

    const peers = connections
      .map((conn) =>
        conn.requester?._id?.toString() === myId
          ? conn.recipient
          : conn.requester
      )
      .filter(Boolean);

    const profilesMap = await loadProfilesMap(peers);

    const formatted = connections
      .map((conn) => {
        const peer =
          conn.requester?._id?.toString() === myId
            ? conn.recipient
            : conn.requester;
        if (!peer) return null;

        return {
          _id: conn._id,
          connectedAt: conn.updatedAt,
          user: {
            ...peer,
            profile: profilesMap.get(peer._id.toString()) || null,
          },
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      connections: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// GET PENDING CONNECTION REQUESTS (INCOMING & SENT)
export const getPendingRequests = async (req, res, next) => {
  try {
    const [incomingRaw, outgoingRaw] = await Promise.all([
      Connection.find({ recipient: req.user._id, status: "pending" })
        .populate("requester", "name email role isVerified")
        .sort({ createdAt: -1 })
        .lean(),
      Connection.find({ requester: req.user._id, status: "pending" })
        .populate("recipient", "name email role isVerified")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const allUsers = [
      ...incomingRaw.map((r) => r.requester).filter(Boolean),
      ...outgoingRaw.map((r) => r.recipient).filter(Boolean),
    ];

    const profilesMap = await loadProfilesMap(allUsers);

    const incoming = incomingRaw
      .filter((r) => r.requester)
      .map((r) => ({
        _id: r._id,
        createdAt: r.createdAt,
        user: {
          ...r.requester,
          profile: profilesMap.get(r.requester._id.toString()) || null,
        },
      }));

    const outgoing = outgoingRaw
      .filter((r) => r.recipient)
      .map((r) => ({
        _id: r._id,
        createdAt: r.createdAt,
        user: {
          ...r.recipient,
          profile: profilesMap.get(r.recipient._id.toString()) || null,
        },
      }));

    return res.status(200).json({
      success: true,
      incoming,
      outgoing,
    });
  } catch (error) {
    next(error);
  }
};

// SEND CONNECTION REQUEST
export const sendConnectionRequest = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot connect with yourself",
      });
    }

    const targetUser = await User.findOne({ _id: userId, status: "active" });

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const existing = await Connection.findOne({
      $or: [
        { requester: req.user._id, recipient: userId },
        { requester: userId, recipient: req.user._id },
      ],
    });

    if (existing) {
      if (existing.status === "accepted") {
        return res.status(409).json({
          success: false,
          message: "You are already connected",
        });
      }
      if (existing.status === "pending") {
        return res.status(409).json({
          success: false,
          message: "A connection request is already pending",
        });
      }

      // Re-open previously rejected request
      existing.requester = req.user._id;
      existing.recipient = userId;
      existing.status = "pending";
      await existing.save();

      await createNotification({
        recipient: userId,
        actor: req.user._id,
        type: "connection_request",
        message: `${req.user.name} sent you a connection request`,
        link: `/profile/${req.user._id}`,
        entityType: "connection",
        entityId: existing._id,
      });

      return res.status(201).json({
        success: true,
        message: "Connection request sent",
        connection: existing,
      });
    }

    const connection = await Connection.create({
      requester: req.user._id,
      recipient: userId,
      status: "pending",
    });

    await createNotification({
      recipient: userId,
      actor: req.user._id,
      type: "connection_request",
      message: `${req.user.name} sent you a connection request`,
      link: `/profile/${req.user._id}`,
      entityType: "connection",
      entityId: connection._id,
    });

    return res.status(201).json({
      success: true,
      message: "Connection request sent",
      connection,
    });
  } catch (error) {
    next(error);
  }
};

// ACCEPT OR REJECT CONNECTION REQUEST (Recipient only)
export const respondToRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID",
      });
    }

    if (!["accepted", "rejected"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be 'accepted' or 'rejected'",
      });
    }

    const connection = await Connection.findById(id);

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: "Connection request not found",
      });
    }

    if (connection.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only respond to requests sent to you",
      });
    }

    if (connection.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This request has already been handled",
      });
    }

    connection.status = action;
    await connection.save();

    if (action === "accepted") {
      await createNotification({
        recipient: connection.requester,
        actor: req.user._id,
        type: "connection_accepted",
        message: `${req.user.name} accepted your connection request`,
        link: `/profile/${req.user._id}`,
        entityType: "connection",
        entityId: connection._id,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        action === "accepted"
          ? "Connection request accepted"
          : "Connection request ignored",
      connection,
    });
  } catch (error) {
    next(error);
  }
};

// CANCEL SENT REQUEST OR REMOVE CONNECTION
export const removeConnection = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID",
      });
    }

    const connection = await Connection.findById(id);

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: "Connection not found",
      });
    }

    const myId = req.user._id.toString();
    if (
      connection.requester.toString() !== myId &&
      connection.recipient.toString() !== myId
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to remove this connection",
      });
    }

    await connection.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Connection removed",
    });
  } catch (error) {
    next(error);
  }
};

// GET PUBLIC PROFILE DETAILS + CONNECTION STATS FOR A CANDIDATE OR COMPANY
export const getUserProfileDetails = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const targetUser = await User.findOne({
      _id: userId,
      status: "active",
      role: { $in: ["candidate", "company"] },
    })
      .select("name email role isVerified verifiedAt createdAt")
      .lean();

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const myId = req.user._id.toString();
    const isSelf = targetUser._id.toString() === myId;

    const [
      profile,
      targetAcceptedConnections,
      myAcceptedConnections,
      directConnection,
      postsCount,
      activeJobs,
    ] = await Promise.all([
      targetUser.role === "candidate"
        ? CandidateProfile.findOne({ user: targetUser._id }).lean()
        : CompanyProfile.findOne({ user: targetUser._id }).lean(),
      Connection.find({
        status: "accepted",
        $or: [{ requester: targetUser._id }, { recipient: targetUser._id }],
      })
        .select("requester recipient")
        .lean(),
      isSelf
        ? Promise.resolve([])
        : Connection.find({
            status: "accepted",
            $or: [{ requester: req.user._id }, { recipient: req.user._id }],
          })
            .select("requester recipient")
            .lean(),
      isSelf
        ? Promise.resolve(null)
        : Connection.findOne({
            $or: [
              { requester: req.user._id, recipient: targetUser._id },
              { requester: targetUser._id, recipient: req.user._id },
            ],
          }).lean(),
      Post.countDocuments({ author: targetUser._id, status: "active" }),
      targetUser.role === "company" && (targetUser.isVerified || isSelf)
        ? Job.find({ company: targetUser._id, status: "active" })
            .select("title location employmentType department createdAt")
            .sort({ createdAt: -1 })
            .limit(6)
            .lean()
        : Promise.resolve([]),
    ]);

    const extractPeerIds = (rows, ownerId) =>
      new Set(
        rows.map((conn) =>
          conn.requester.toString() === ownerId
            ? conn.recipient.toString()
            : conn.requester.toString()
        )
      );

    const targetPeerIds = extractPeerIds(
      targetAcceptedConnections,
      targetUser._id.toString()
    );

    let mutualConnectionsCount = 0;
    if (!isSelf) {
      const myPeerIds = extractPeerIds(myAcceptedConnections, myId);
      targetPeerIds.forEach((peerId) => {
        if (myPeerIds.has(peerId)) mutualConnectionsCount += 1;
      });
    }

    let connectionStatus = isSelf ? "self" : "none";
    if (!isSelf && directConnection) {
      if (directConnection.status === "accepted") {
        connectionStatus = "connected";
      } else if (directConnection.status === "pending") {
        connectionStatus =
          directConnection.requester.toString() === myId
            ? "pending_sent"
            : "pending_received";
      }
    }

    const companyHierarchy =
      targetUser.role === "company"
        ? await getCompanyHierarchy(targetUser._id, profile)
        : null;

    return res.status(200).json({
      success: true,
      user: targetUser,
      profile: profile || null,
      companyHierarchy,
      stats: {
        connectionsCount: targetAcceptedConnections.length,
        mutualConnectionsCount,
        postsCount,
        activeJobsCount: activeJobs.length,
      },
      connection: {
        connectionId: directConnection?._id || null,
        connectionStatus,
      },
      activeJobs,
    });
  } catch (error) {
    next(error);
  }
};
