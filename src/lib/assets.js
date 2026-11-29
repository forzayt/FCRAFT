// Resolves a file from /public in both dev (served by Vite) and production
// (served from the app:// protocol root).
export const asset = (name) => `${import.meta.env.BASE_URL}${name}`
