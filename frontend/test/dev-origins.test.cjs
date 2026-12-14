const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test } = require("node:test");

test("allows current external IPv4 addresses for Next.js development resources", async (t) => {
  t.mock.method(os, "networkInterfaces", () => ({
    loopback: [{ family: "IPv4", internal: true, address: "127.0.0.1" }],
    wifi: [
      { family: "IPv4", internal: false, address: "192.168.1.4" },
      { family: "IPv6", internal: false, address: "fe80::1" },
    ],
    ethernet: [{ family: "IPv4", internal: false, address: "10.0.0.2" }],
  }));
  const { default: config } = await import(pathToFileURL(path.resolve(__dirname, "../next.config.mjs")));
  assert.deepEqual(config.allowedDevOrigins, ["192.168.1.4", "10.0.0.2"]);
});
