const http = require("node:http");
const https = require("node:https");
const dev = process.argv.includes("--dev");
process.env.NODE_ENV = dev ? "development" : "production";
const next = require("next");
const hostname = "0.0.0.0";
const port = Number(process.env.FRONTEND_PORT || 3000);
const backend = new URL("/api/upload", process.env.UPLOAD_BACKEND_URL || "http://127.0.0.1:4000");
if (backend.protocol !== "http:" && backend.protocol !== "https:") {
  throw new Error("UPLOAD_BACKEND_URL must use HTTP or HTTPS.");
}
const transport = backend.protocol === "https:" ? https : http;

function proxyUpload(request, response) {
  const headers = {};
  for (const name of ["content-type", "content-length"]) {
    if (request.headers[name]) headers[name] = request.headers[name];
  }
  const upstream = transport.request(backend, { method: "POST", headers, agent: false }, (upstreamResponse) => {
    response.writeHead(upstreamResponse.statusCode || 502, {
      "content-type": upstreamResponse.headers["content-type"] || "application/json",
    });
    upstreamResponse.on("error", (error) => response.destroy(error));
    upstreamResponse.pipe(response);
  });
  upstream.on("error", (error) => {
    if (request.aborted || response.destroyed) return;
    console.error("Could not forward upload to backend:", error);
    if (response.headersSent) {
      response.destroy(error);
    } else {
      response.writeHead(502, { "content-type": "application/json" });
      response.end(JSON.stringify({
        success: false,
        message: "Could not reach the upload server. Check that it is running.",
        uploadedFiles: [],
        failedFiles: [],
      }));
    }
  });
  request.on("aborted", () => upstream.destroy());
  request.on("error", (error) => upstream.destroy(error));
  response.on("close", () => {
    if (!response.writableFinished) upstream.destroy();
  });
  request.pipe(upstream);
}

const server = http.createServer((request, response) => {
  if (request.url.split("?", 1)[0] === "/api/upload" && request.method === "POST") {
    proxyUpload(request, response);
    return;
  }
  handle(request, response).catch((error) => {
    console.error("Frontend request failed:", error);
    if (response.headersSent) {
      response.destroy(error);
    } else {
      response.statusCode = 500;
      response.end("Internal server error");
    }
  });
});
server.requestTimeout = 0;
server.setTimeout(5 * 60 * 1000);
const app = next({ dev, hostname, port, httpServer: server });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  server.listen(port, hostname, () => {
    console.log(`Frontend listening on http://localhost:${port}`);
  });
}).catch((error) => {
  console.error("Could not start frontend:", error);
  process.exitCode = 1;
});
