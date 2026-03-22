import http from "http";
import type { AddressInfo } from "net";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./app.js";

test("GET /health returns ok", async () => {
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve, reject) => {
    server.listen(0, "127.0.0.1", () => resolve());
    server.on("error", reject);
  });

  const port = (server.address() as AddressInfo).port;
  const res = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);

  await new Promise<void>((resolve) => server.close(() => resolve()));
});
