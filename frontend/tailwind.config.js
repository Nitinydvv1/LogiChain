/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#020617', // slate-950
          card: '#0f172a', // slate-900
          border: '#1e293b', // slate-800
          emerald: '#34d399', // emerald-400 (neon)
          amber: '#fbbf24', // amber-400 (alert)
          rose: '#f43f5e', // rose-500 (disconnect / delete)
          blue: '#38bdf8', // sky-400
        }
      },
      boxShadow: {
        'glow-emerald': '0 0 15px rgba(52, 211, 153, 0.35)',
        'glow-amber': '0 0 15px rgba(251, 191, 36, 0.35)',
        'glow-rose': '0 0 15px rgba(244, 63, 94, 0.35)',
        'glow-blue': '0 0 15px rgba(56, 189, 248, 0.35)',
      }
    },
  },
  plugins: [],
}
