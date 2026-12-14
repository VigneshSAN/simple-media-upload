const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const express = require("express");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "media-upload-test-"));
process.env.UPLOAD_DIR = root;
const { validateMediaFile } = require("../dist/utils/file-validation.util.js");
const { processUploadedFiles } = require("../dist/services/upload.service.js");
const { ensureStorageDirectories } = require("../dist/utils/storage.util.js");
const { uploadRouter } = require("../dist/routes/upload.routes.js");
const { errorMiddleware } = require("../dist/middleware/error.middleware.js");
ensureStorageDirectories();
after(() => fs.rmSync(root, { recursive: true, force: true }));

function makeFile(tempName, originalname, content) {
  const filePath = path.join(root, "Temp", tempName);
  fs.writeFileSync(filePath, content);
  return { path: filePath, originalname, size: content.length };
}

test("accepts HEIC and HEIF file type brands used by phones", () => {
  const heic = makeFile("heic", "photo.HEIC", Buffer.from("000000186674797068656963000000006d696631", "hex"));
  const heif = makeFile("heif", "photo.heif", Buffer.from("00000018667479706d6966310000000068656963", "hex"));
  assert.equal(validateMediaFile(heic), null);
  assert.equal(validateMediaFile(heif), null);
  fs.unlinkSync(heic.path);
  fs.unlinkSync(heif.path);
});

test("checks free space before receiving files, not again after writing them", async () => {
  const originalStatfs = fs.statfsSync;
  let checks = 0;
  fs.statfsSync = () => ({ bavail: ++checks === 1 ? 256 * 1024 * 1024 : 0, bsize: 1 });
  const app = express();
  app.use("/api", uploadRouter);
  app.use(errorMiddleware);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const form = new FormData();
    form.append("files", new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" }), "space.jpg");
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/upload`, { method: "POST", body: form });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.uploadedFiles.length, 1);
    assert.equal(checks, 1);
  } finally {
    fs.statfsSync = originalStatfs;
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("reports insufficient space before writing a file", async () => {
  const originalStatfs = fs.statfsSync;
  fs.statfsSync = () => ({ bavail: 0, bsize: 1 });
  const app = express();
  app.use("/api", uploadRouter);
  app.use(errorMiddleware);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const form = new FormData();
    form.append("files", new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" }), "full.jpg");
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/upload`, { method: "POST", body: form });
    assert.equal(response.status, 507);
    assert.match((await response.json()).message, /disk space/i);
    assert.deepEqual(fs.readdirSync(path.join(root, "Temp")), []);
  } finally {
    fs.statfsSync = originalStatfs;
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("removes the temporary file when an upload is interrupted", async () => {
  const app = express();
  app.use("/api", uploadRouter);
  app.use(errorMiddleware);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const request = http.request({
    hostname: "127.0.0.1",
    port: server.address().port,
    path: "/api/upload",
    method: "POST",
    headers: { "content-type": "multipart/form-data; boundary=test-boundary" },
  });
  request.on("error", () => {});
  try {
    request.write('--test-boundary\r\nContent-Disposition: form-data; name="files"; filename="interrupted.mp4"\r\nContent-Type: video/mp4\r\n\r\n');
    request.write(Buffer.alloc(1024 * 1024));
    const tempDirectory = path.join(root, "Temp");
    for (let attempt = 0; attempt < 100 && fs.readdirSync(tempDirectory).length === 0; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert.equal(fs.readdirSync(tempDirectory).length, 1);
    request.destroy();
    for (let attempt = 0; attempt < 100 && fs.readdirSync(tempDirectory).length > 0; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert.deepEqual(fs.readdirSync(tempDirectory), []);
  } finally {
    request.destroy();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("returns distinct indexes for files with the same name and different outcomes", () => {
  const valid = makeFile("valid", "photo.jpg", Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  const invalid = makeFile("invalid", "photo.jpg", Buffer.from("not a photo"));
  const result = processUploadedFiles([valid, invalid]);
  assert.deepEqual(result.uploadedFiles.map((file) => file.index), [0]);
  assert.deepEqual(result.failedFiles.map((file) => file.index), [1]);
  assert.equal(fs.existsSync(invalid.path), false);
  assert.deepEqual(fs.readFileSync(result.uploadedFiles[0].path), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
});

test("stores photos and videos together in the current year folder", () => {
  const photo = makeFile("year-photo", "year-photo.jpg", Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  const video = makeFile("year-video", "year-video.mp4", Buffer.from("00000018667479706d703432", "hex"));
  const result = processUploadedFiles([photo, video]);
  const year = String(new Date().getFullYear());

  assert.equal(result.failedFiles.length, 0);
  assert.equal(result.uploadedFiles.length, 2);
  for (const uploaded of result.uploadedFiles) {
    assert.equal(path.dirname(uploaded.path), path.join(root, year));
  }
  assert.equal(fs.existsSync(path.join(root, "Photos")), false);
  assert.equal(fs.existsSync(path.join(root, "Videos")), false);
});
