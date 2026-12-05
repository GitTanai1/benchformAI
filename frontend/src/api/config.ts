// Deployment is explicit: the inherited production URL must never receive
// Benchform traffic. Vercel sets VITE_API_BASE_URL at build time; local Vite
// can use the same variable. A relative API path is safe for same-origin demos.
export const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
