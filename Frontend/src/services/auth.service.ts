import type { AuthUser } from "../lib/authStorage";
import { api } from "./api/client";

type LoginBody = { identifier: string; password: string };

export type LoginResponseData = {
  token: string;
  refreshToken: string;
  user: AuthUser;
};

export async function login(body: LoginBody): Promise<LoginResponseData> {
  const { data } = await api.post<{ success: boolean; data: LoginResponseData; message?: string }>(
    "/auth/login",
    body
  );
  if (!data.success || !data.data?.token) {
    throw new Error("Invalid login response");
  }
  return data.data;
}

export async function logout(): Promise<void> {
  try {
    await api.post("/auth/logout");
  } catch {
    /* still clear client session */
  }
}

export async function fetchMe(): Promise<AuthUser> {
  const { data } = await api.get<{ success: boolean; data: AuthUser }>("/auth/me");
  if (!data.success || !data.data) throw new Error("Failed to load session");
  return data.data;
}
