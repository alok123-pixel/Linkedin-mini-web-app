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
