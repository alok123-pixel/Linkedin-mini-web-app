import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import helmet from "helmet";
import compression from "compression";
import { rateLimit } from "express-rate-limit";

import {
  clearCache,
  getCache,
  getOrSetCache,
  invalidateCachePrefix,
  setCache,
} from "../utils/ttlCache.js";
import { emitToPostRoom, initSocket } from "../config/socket.js";
import {
  errorHandler,
  healthCheckHandler,
  notFoundHandler,
} from "../middlewares/errorHandler.middleware.js";
import Notification from "../models/notification.model.js";
import CompanyProfile from "../models/companyprofile.model.js";
import { optimizeImageUrl } from "../../Frontend/src/utils/imageUrl.js";

test("ttlCache stores, expires, caches loaders, and invalidates prefixes", async () => {
  clearCache();

  setCache("templates:active", ["classic"], 5000);
  assert.deepEqual(getCache("templates:active"), ["classic"]);

  setCache("short:key", "temp", 15);
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(getCache("short:key"), undefined);

  let loaderCalls = 0;
  const first = await getOrSetCache("admin:stats", 5000, async () => {
    loaderCalls += 1;
    return { users: 10 };
  });
  const second = await getOrSetCache("admin:stats", 5000, async () => {
    loaderCalls += 1;
    return { users: 99 };
  });

  assert.equal(loaderCalls, 1);
  assert.deepEqual(first, { users: 10 });
  assert.deepEqual(second, { users: 10 });

  invalidateCachePrefix("admin:");
  assert.equal(getCache("admin:stats"), undefined);
  assert.deepEqual(getCache("templates:active"), ["classic"]);

  clearCache();
});

test("Express middleware applies helmet CORP, gzip compression, and rate limiting", async () => {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(compression());
  const limiter = rateLimit({
    windowMs: 60_000,
    limit: 2,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests" },
  });

  app.get("/health-payload", (_req, res) => {
    res.json({ payload: "a".repeat(2048) });
  });
  app.post("/auth-limited", limiter, (_req, res) => {
    res.json({ ok: true });
  });

  const server = http.createServer(app);
  const io = initSocket(server);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const compressedRes = await fetch(`${baseUrl}/health-payload`, {
      headers: { "Accept-Encoding": "gzip" },
    });
    assert.equal(compressedRes.status, 200);
    assert.equal(
      compressedRes.headers.get("cross-origin-resource-policy"),
      "cross-origin"
    );
    assert.equal(compressedRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(compressedRes.headers.get("content-encoding"), "gzip");

    const r1 = await fetch(`${baseUrl}/auth-limited`, { method: "POST" });
    const r2 = await fetch(`${baseUrl}/auth-limited`, { method: "POST" });
    const r3 = await fetch(`${baseUrl}/auth-limited`, { method: "POST" });
    assert.deepEqual([r1.status, r2.status, r3.status], [200, 200, 429]);

    emitToPostRoom("507f1f77bcf86cd799439011", "comment:new", {
      postId: "507f1f77bcf86cd799439011",
    });
  } finally {
    await io.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("optimizeImageUrl appends ImageKit transform safely without touching external URLs", () => {
  const ikUrl = "https://ik.imagekit.io/demo/avatars/user.png";
  assert.equal(
    optimizeImageUrl(ikUrl, { width: 160, height: 160, crop: "at_max" }),
    "https://ik.imagekit.io/demo/avatars/user.png?tr=f-auto%2Cq-80%2Cw-160%2Ch-160%2Cc-at_max"
  );

  const alreadyTransformed =
    "https://ik.imagekit.io/demo/post.png?tr=w-400";
  assert.equal(
    optimizeImageUrl(alreadyTransformed, { width: 1200 }),
    alreadyTransformed
  );

  const external = "https://example.com/photo.jpg";
  assert.equal(optimizeImageUrl(external, { width: 1200 }), external);
  assert.equal(optimizeImageUrl(""), "");
});

test("healthCheckHandler, notFoundHandler, and global errorHandler return structured JSON", async () => {
  const app = express();
  app.use(express.json());
  app.get("/api/health", healthCheckHandler);
  app.get("/api/boom", () => {
    const err = new Error("sensitive stack detail");
    err.statusCode = 500;
    throw err;
  });
  app.get("/api/dup", () => {
    const err = new Error("duplicate");
    err.code = 11000;
    err.keyPattern = { email: 1 };
    throw err;
  });
  app.get("/api/cast", () => {
    const err = new Error("bad id");
    err.name = "CastError";
    err.path = "jobId";
    throw err;
  });
  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  const prevNodeEnv = process.env.NODE_ENV;
  const origConsoleError = console.error;
  console.error = () => {};

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthJson = await healthRes.json();
    assert.equal(healthRes.status, 503);
    assert.equal(healthJson.status, "degraded");
    assert.equal(healthJson.database, "disconnected");

    const missingRes = await fetch(`${baseUrl}/api/does-not-exist`);
    const missingJson = await missingRes.json();
    assert.equal(missingRes.status, 404);
    assert.equal(missingJson.success, false);

    const dupRes = await fetch(`${baseUrl}/api/dup`);
    const dupJson = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(dupJson.message, "email already exists");

    const castRes = await fetch(`${baseUrl}/api/cast`);
    const castJson = await castRes.json();
    assert.equal(castRes.status, 400);
    assert.equal(castJson.message, "Invalid jobId");

    process.env.NODE_ENV = "production";
    const boomRes = await fetch(`${baseUrl}/api/boom`);
    const boomJson = await boomRes.json();
    assert.equal(boomRes.status, 500);
    assert.equal(boomJson.message, "Internal server error");
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    console.error = origConsoleError;
    await new Promise((resolve) => server.close(resolve));
  }
});

test("Notification schema supports post_created and job_created admin notification types", async () => {
  const recipientId = "507f1f77bcf86cd799439011";
  const actorId = "507f1f77bcf86cd799439012";
  const entityId = "507f1f77bcf86cd799439013";

  const postNotif = new Notification({
    recipient: recipientId,
    actor: actorId,
    type: "post_created",
    message: "Priya (Candidate) published a new post.",
    link: "/admin?tab=posts",
    entityType: "post",
    entityId,
  });
  await postNotif.validate();

  const jobNotif = new Notification({
    recipient: recipientId,
    actor: actorId,
    type: "job_created",
    message: "Acme Corp posted a new job: Backend Engineer",
    link: "/admin?tab=jobs",
    entityType: "job",
    entityId,
  });
  await jobNotif.validate();
});

test("CompanyProfile schema supports parentCompany and office branches", async () => {
  const selfUserId = "507f1f77bcf86cd799439021";
  const parentUserId = "507f1f77bcf86cd799439022";

  const parentProfile = new CompanyProfile({
    user: selfUserId,
    companyName: "Brighter Tech HQ",
    branches: [
      { branchName: "Bengaluru HQ", location: "Bengaluru, IN", isMainBranch: true },
      { branchName: "Pune Office", location: "Pune, IN", isMainBranch: false },
    ],
  });
  await parentProfile.validate();
  assert.equal(parentProfile.parentCompany, null);
  assert.equal(parentProfile.branches.length, 2);
  assert.equal(parentProfile.branches[0].isMainBranch, true);

  const branchProfile = new CompanyProfile({
    user: "507f1f77bcf86cd799439023",
    companyName: "Brighter Tech Pune",
    parentCompany: parentUserId,
  });
  await branchProfile.validate();
  assert.equal(branchProfile.parentCompany.toString(), parentUserId);
});
