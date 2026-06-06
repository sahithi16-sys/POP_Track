const ACCESS = "accessToken";
const REFRESH = "refreshToken";
const AUTH_USER = "authUser";

export type AuthUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  phone?: string;
  popId?: string | null;
  employeeId?: string | null;
  designation?: string | null;
};

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH);
}

export function setSession(tokens: { accessToken: string; refreshToken: string }, user: AuthUser) {
  localStorage.setItem(ACCESS, tokens.accessToken);
  localStorage.setItem(REFRESH, tokens.refreshToken);
  localStorage.setItem(AUTH_USER, JSON.stringify(user));
  localStorage.removeItem("user");
}

export function updateAccessTokens(accessToken: string, refreshToken?: string) {
  localStorage.setItem(ACCESS, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH, refreshToken);
}

export function getAuthUser(): AuthUser | null {
  const raw = localStorage.getItem(AUTH_USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(ACCESS);
  localStorage.removeItem(REFRESH);
  localStorage.removeItem(AUTH_USER);
  localStorage.removeItem("user");
}
