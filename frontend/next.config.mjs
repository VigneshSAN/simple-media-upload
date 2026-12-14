import os from "node:os";

/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  allowedDevOrigins: Object.values(os.networkInterfaces())
    .flat()
    .filter((address) => address && address.family === "IPv4" && !address.internal)
    .map((address) => address.address),
  experimental: {
    agentUpgrade: false,
    // Keep hydration working if a LAN browser cannot connect to the dev WebSocket.
    reactDebugChannel: false,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
