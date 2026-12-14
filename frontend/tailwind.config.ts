import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        card: "0 12px 40px rgba(30, 64, 175, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
