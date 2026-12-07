/**
 * Resolves a public-folder path (e.g. "memories/photos/photo-01.webp") so the site works
 * from the domain root, a subfolder, or a subdomain. Vite is built with base "./".
 */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '')
