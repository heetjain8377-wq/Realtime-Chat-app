const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const SOCKET_URL = BASE_URL;
export const API_URL = `${BASE_URL}/api/messages`;
export const AUTH_URL = `${BASE_URL}/api/auth`;
export const CONTACT_URL = `${BASE_URL}/api/contacts`;