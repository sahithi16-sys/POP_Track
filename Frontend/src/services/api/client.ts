import axios from "axios";
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  updateAccessTokens,
} from "../../lib/authStorage";

const baseURL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:5055/api/v1";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

const refreshAxios = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const rt = getRefreshToken();
  if (!rt) return null;
  const { data } = await refreshAxios.post<{
    success?: boolean;
    data?: { token?: string; refreshToken?: string };
  }>("/auth/refresh", { refreshToken: rt });
  if (data?.data?.token) {
    updateAccessTokens(data.data.token, data.data.refreshToken);
    return data.data.token;
  }
  return null;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    if (!original || axios.isCancel(error)) {
      return Promise.reject(error);
    }
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      if (!getRefreshToken()) {
        clearSession();
        return Promise.reject(error);
      }
      try {
        refreshPromise ??= refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
        const newToken = await refreshPromise;
        if (newToken) {
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      } catch {
        /* fall through */
      }
      clearSession();
    }
    return Promise.reject(error);
  }
);

export function getServerOrigin(): string {
  try {
    const u = new URL(baseURL);
    return `${u.protocol}//${u.host}`;
  } catch {
    return "";
  }
}
