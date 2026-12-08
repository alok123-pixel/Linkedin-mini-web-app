import express from "express";
import {
  getPeople,
  getMyConnections,
  getPendingRequests,
  sendConnectionRequest,
  respondToRequest,
  removeConnection,
  getUserProfileDetails,
} from "../controllers/network.controller.js";
import { protect, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Network is strictly for candidates and companies; admins cannot send or manage connection requests
router.use(protect, authorize("candidate", "company"));

router.get("/people", getPeople);
router.get("/profile/:userId", getUserProfileDetails);
router.get("/connections", getMyConnections);
router.get("/requests", getPendingRequests);
router.post("/request/:userId", sendConnectionRequest);
router.patch("/requests/:id", respondToRequest);
router.delete("/connections/:id", removeConnection);

export default router;
