const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const http = require("node:http");
const path = require("node:path");
const { Readable } = require("node:stream");
const { test } = require("node:test");

const frontend = path.resolve(__dirname, "..");

function listen(server) {
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
}

function close(server) {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

test("streams large multipart uploads and forwards backend errors", { timeout: 60000 }, async (t) => {
  let received;
  let replyStatus = 200;
  let responseDelay = 0;
  const backend = http.createServer((request, response) => {
    const hash = createHash("sha256");
    let size = 0;
    request.on("data", (chunk) => { size += chunk.length; hash.update(chunk); });
    request.on("end", () => {
      received = { size, hash: hash.digest("hex"), contentType: request.headers["content-type"] };
      setTimeout(() => {
        response.writeHead(replyStatus, { "content-type": "application/json" });
        response.end(JSON.stringify({ message: replyStatus === 200 ? "ok" : "Too large" }));
      }, responseDelay);
    });
  });
  const backendPort = await listen(backend);
  t.after(() => backend.listening ? close(backend) : undefined);

  const portReservation = http.createServer();
  const frontendPort = await listen(portReservation);
  await close(portReservation);
  let output = "";
  const frontendProcess = spawn(process.execPath, ["server.cjs"], {
    cwd: frontend,
    env: { ...process.env, FRONTEND_PORT: String(frontendPort), UPLOAD_BACKEND_URL: `http://127.0.0.1:${backendPort}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  frontendProcess.stdout.on("data", (chunk) => { output += chunk; });
  frontendProcess.stderr.on("data", (chunk) => { output += chunk; });
  t.after(async () => {
    if (frontendProcess.exitCode === null) {
      frontendProcess.kill("SIGTERM");
      await new Promise((resolve) => frontendProcess.once("exit", resolve));
    }
  });

  const url = `http://127.0.0.1:${frontendPort}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (frontendProcess.exitCode !== null) break;
    try {
      const response = await fetch(url);
      if (response.ok) { ready = true; break; }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.ok(ready, `Frontend did not start: ${output}`);

  const boundary = "test-media-boundary";
  const photo = Buffer.alloc(6 * 1024 * 1024, 42);
  const chunks = [
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="one.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
    photo,
    Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="two.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
    photo,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ];
  const size = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const hash = createHash("sha256");
  chunks.forEach((chunk) => hash.update(chunk));
  const response = await fetch(`${url}/api/upload`, {
    method: "POST",
    headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "content-length": String(size) },
    body: Readable.from(chunks),
    duplex: "half",
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).message, "ok");
  assert.deepEqual(received, { size, hash: hash.digest("hex"), contentType: `multipart/form-data; boundary=${boundary}` });

  responseDelay = 2500;
  const slowResponse = await fetch(`${url}/api/upload`, { method: "POST", body: "test" });
  assert.equal(slowResponse.status, 200);
  assert.equal((await slowResponse.json()).message, "ok");
  responseDelay = 0;

  replyStatus = 413;
  const errorResponse = await fetch(`${url}/api/upload`, { method: "POST", body: "test" });
  assert.equal(errorResponse.status, 413);
  assert.equal((await errorResponse.json()).message, "Too large");

  await close(backend);
  const unavailable = await fetch(`${url}/api/upload`, { method: "POST", body: "test" });
  assert.equal(unavailable.status, 502);
  assert.match((await unavailable.json()).message, /upload server/);
});
