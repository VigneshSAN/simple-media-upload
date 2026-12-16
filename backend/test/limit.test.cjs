const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

test("enforces an explicitly configured maximum file size", { timeout: 15000 }, async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "media-upload-limit-"));
  const reservation = http.createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
  const server = spawn(process.execPath, [path.join(__dirname, "../dist/server.js")], {
    env: { ...process.env, PORT: String(port), UPLOAD_DIR: root, MAX_FILE_SIZE: "4" },
    stdio: "ignore",
  });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const exited = new Promise((resolve) => server.once("exit", resolve));
      server.kill("SIGTERM");
      await exited;
    }
    fs.rmSync(root, { recursive: true, force: true });
  });

  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) break;
    try {
      if ((await fetch(`${base}/api/health`)).ok) { ready = true; break; }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  assert.ok(ready, "Backend did not start");

  async function upload(bytes) {
    const form = new FormData();
    form.append("files", new Blob([Buffer.from(bytes)], { type: "image/jpeg" }), "photo.jpg");
    return fetch(`${base}/api/upload`, { method: "POST", body: form });
  }
  assert.equal((await upload([0xff, 0xd8, 0xff, 0xd9])).status, 200);
  const tooLarge = await upload([0xff, 0xd8, 0xff, 0xd9, 0]);
  assert.equal(tooLarge.status, 413);
  assert.match((await tooLarge.json()).message, /maximum allowed size/);
  assert.deepEqual(fs.readdirSync(path.join(root, "Temp")), []);
});

test("accepts more than 100 files in one upload", { timeout: 15000 }, async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "media-upload-count-"));
  const reservation = http.createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
  const server = spawn(process.execPath, [path.join(__dirname, "../dist/server.js")], {
    env: { ...process.env, PORT: String(port), UPLOAD_DIR: root },
    stdio: "ignore",
  });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const exited = new Promise((resolve) => server.once("exit", resolve));
      server.kill("SIGTERM");
      await exited;
    }
    fs.rmSync(root, { recursive: true, force: true });
  });

  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) break;
    try {
      if ((await fetch(`${base}/api/health`)).ok) { ready = true; break; }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  assert.ok(ready, "Backend did not start");

  const form = new FormData();
  for (let index = 0; index < 101; index++) {
    form.append("files", new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" }), `photo-${index}.jpg`);
  }
  const response = await fetch(`${base}/api/upload`, { method: "POST", body: form });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.uploadedFiles.length, 101);
});
