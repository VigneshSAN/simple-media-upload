const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const modulePath = require.resolve("../dist/config/environment.js");

function loadEnvironment({ platform, uploadDir, resolveDownloads }) {
  const platformDescriptor = Object.getOwnPropertyDescriptor(process, "platform");
  const originalUploadDir = process.env.UPLOAD_DIR;
  const originalExec = childProcess.execFileSync;
  try {
    Object.defineProperty(process, "platform", { value: platform });
    if (uploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = uploadDir;
    if (resolveDownloads) childProcess.execFileSync = resolveDownloads;
    delete require.cache[modulePath];
    return require(modulePath);
  } finally {
    Object.defineProperty(process, "platform", platformDescriptor);
    if (originalUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = originalUploadDir;
    childProcess.execFileSync = originalExec;
    delete require.cache[modulePath];
  }
}

test("defaults to MediaUploads inside Downloads", () => {
  const env = loadEnvironment({ platform: "darwin" });
  assert.equal(env.UPLOAD_DIR, path.join(os.homedir(), "Downloads", "MediaUploads"));
});

test("uses the system Downloads location on Windows", () => {
  const env = loadEnvironment({
    platform: "win32",
    resolveDownloads: (command) => {
      assert.equal(command, "powershell.exe");
      return "/relocated/Downloads\n";
    },
  });
  assert.equal(env.UPLOAD_DIR, path.join("/relocated/Downloads", "MediaUploads"));
});

test("honors a custom upload directory without resolving Windows Downloads", () => {
  const env = loadEnvironment({
    platform: "win32",
    uploadDir: "/custom/uploads",
    resolveDownloads: () => { throw new Error("should not be called"); },
  });
  assert.equal(env.UPLOAD_DIR, path.resolve("/custom/uploads"));
});

test("reports failure to locate Windows Downloads", () => {
  assert.throws(() => loadEnvironment({
    platform: "win32",
    resolveDownloads: () => { throw new Error("PowerShell unavailable"); },
  }), /Could not locate the Windows Downloads folder/);
});
