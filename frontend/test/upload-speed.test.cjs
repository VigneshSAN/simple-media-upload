const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");

function loadTypescript(file, dependencies) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const context = { exports: {}, ...dependencies };
  vm.runInNewContext(code, context);
  return context.exports;
}

test("reports average transfer speed and resets it when the transfer finishes", async () => {
  let now = 1000;
  let xhr;
  class MockRequest {
    constructor() { this.upload = {}; xhr = this; }
    open() {}
    send() {}
  }
  const service = loadTypescript("services/upload.service.ts", {
    XMLHttpRequest: MockRequest,
    FormData: class { append() {} },
    performance: { now: () => now },
  });

  const updates = [];
  const result = service.uploadMedia([], (percentage, speed) => updates.push([percentage, speed]));
  xhr.upload.onprogress({ lengthComputable: true, loaded: 0, total: 4096 });
  now = 3000;
  xhr.upload.onprogress({ lengthComputable: true, loaded: 2048, total: 4096 });
  now = 5000;
  xhr.upload.onprogress({ lengthComputable: false, loaded: 4096, total: 0 });
  xhr.upload.onprogress({ lengthComputable: true, loaded: 4095, total: 4096 });
  xhr.upload.onload();
  xhr.status = 200;
  xhr.responseText = JSON.stringify({ success: true, uploadedFiles: [], failedFiles: [] });
  xhr.onload();
  await result;

  assert.deepEqual(updates, [[0, null], [50, 1024], [null, 1024], [99, 1023.75], [null, null]]);
});

test("shows average speed only during a transfer", () => {
  const format = loadTypescript("lib/format-file-size.ts", {});
  const { default: UploadProgress } = loadTypescript("components/UploadProgress.tsx", {
    require: (id) => id === "../lib/format-file-size" ? format : require(id),
  });
  const render = (props) => renderToStaticMarkup(UploadProgress(props));

  assert.match(render({ active: true, progress: 50, uploadSpeed: 2 * 1024 * 1024 }), /Average upload speed:.*2\.0 MB\/s/);
  assert.match(render({ active: true, progress: 50, uploadSpeed: 0.5 }), /&lt;1 B\/s/);
  assert.doesNotMatch(render({ active: true, progress: 100, uploadSpeed: 1024 }), /upload speed/);
  assert.doesNotMatch(render({ active: false, progress: 50, uploadSpeed: 1024 }), /upload speed/);
});
