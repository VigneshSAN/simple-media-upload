/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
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
