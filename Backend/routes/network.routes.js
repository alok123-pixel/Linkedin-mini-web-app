import express from "express";
import {
  getPeople,
  getMyConnections,
  getPendingRequests,
  sendConnectionRequest,
  respondToRequest,
  removeConnection,
} from "../controllers/network.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/people", protect, getPeople);
router.get("/connections", protect, getMyConnections);
router.get("/requests", protect, getPendingRequests);
router.post("/request/:userId", protect, sendConnectionRequest);
router.patch("/requests/:id", protect, respondToRequest);
router.delete("/connections/:id", protect, removeConnection);

export default router;
