import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        card: "0 24px 70px rgba(37, 50, 102, 0.13)",
      },
    },
  },
  plugins: [],
};
export default config;
