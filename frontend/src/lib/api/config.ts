// ============================================================
// SMAS API Configuration - Fixed v2.1
// ============================================================
// ARCHITECTURE:
//   Backend (Express) → port 3001
//   Frontend (Next.js) → port 3000
//
// ALL API calls go directly to http://localhost:3001
// No XTransformPort gateway — it was intercepting calls at
// Next.js level (/api/*) instead of forwarding to port 3001.
// ============================================================

export const BACKEND_PORT = process.env.NEXT_PUBLIC_BACKEND_PORT || "3001";
export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || `http://localhost:${BACKEND_PORT}`;

export const API_CONFIG = {
  baseURL: BACKEND_URL,
  backendPort: BACKEND_PORT,
  timeout: 30000,
};

// Always build the full URL pointing at the Express backend
export const getApiUrl = (endpoint: string): string => {
  // Server-side (SSR/RSC) → direct call to backend
  if (typeof window === "undefined") {
    const base = process.env.BACKEND_URL || `http://localhost:${BACKEND_PORT}`;
    return `${base}${endpoint}`;
  }
  // Client-side → direct call to backend (no gateway tricks)
  return `${BACKEND_URL}${endpoint}`;
};

// ============================================================
// TOKEN KEY — unified across the whole app
// ============================================================
export const TOKEN_KEY = "smas_auth_token";
export const USER_KEY = "smas_auth_user";

// ============================================================
// API ENDPOINTS  (all relative, getApiUrl prepends the host)
// ============================================================
export const API_ENDPOINTS = {
  // Auth
  login: "/api/auth/login",
  me: "/api/auth/me",
  changePassword: "/api/auth/change-password",

  // Content
  contents: "/api/contents",
  publishedContents: "/api/contents/published",
  contentBySlug: (slug: string) => `/api/contents/published/${slug}`,
  contentById: (id: string) => `/api/contents/${id}`,

  // News
  news: "/api/news",
  newsAll: "/api/news/all",
  newsById: (id: string) => `/api/news/${id}`,

  // Map
  mapLayers: "/api/map/layers",
  mapLayerById: (id: string) => `/api/map/layers/${id}`,
  mapPoints: "/api/map/points",
  mapPointById: (id: string) => `/api/map/points/${id}`,

  // Categories & Tags
  categories: "/api/categories",
  tags: "/api/tags",

  // Other
  statistics: "/api/statistics",
  statisticsAll: "/api/statistics/all",
  partners: "/api/partners",
  partnersAll: "/api/partners/all",
  tenders: "/api/tenders",
  tendersById: (id: string) => `/api/tenders/${id}`,
  settings: "/api/settings",
  health: "/api/health",

  // Upload
  uploadPdf: "/api/upload/pdf",
  uploadImage: "/api/upload/image",
  deleteFile: (type: string, filename: string) =>
    `/api/upload/${type}/${filename}`,

  // Users
  users: "/api/users",
  userById: (id: string) => `/api/users/${id}`,
};
