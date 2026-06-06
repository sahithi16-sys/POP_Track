import type { AuthUser } from "../lib/authStorage";
import { api } from "./api/client";

export type ApiPopSummary = {
  _id: string;
  name: string;
  popId: string;
  department: string;
  phone?: string;
};

type Paginated<T> = {
  success: boolean;
  data: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
};

export type ApiUserRow = AuthUser & {
  status?: string;
  createdAt?: string;
};

export async function listPOPs(params?: { department?: string }): Promise<ApiPopSummary[]> {
  const { data } = await api.get<{ success: boolean; data: ApiPopSummary[] }>("/users/pops", {
    params,
  });
  if (!data.success || !data.data) throw new Error("Failed to load POPs");
  return data.data;
}

export async function listUsers(params?: Record<string, string | number>): Promise<{
  items: ApiUserRow[];
  pagination: Paginated<ApiUserRow>["pagination"];
}> {
  const { data } = await api.get<Paginated<ApiUserRow & { password?: string }>>("/users", {
    params,
  });
  const items = data.data.map((u) => {
    const { password: _, ...rest } = u as ApiUserRow & { password?: string };
    return rest;
  });
  return { items, pagination: data.pagination };
}

export async function createUser(body: {
  name: string;
  email?: string;
  role: string;
  department: string;
  phone: string;
  designation?: string;
  employeeId?: string;
}): Promise<{
  user: AuthUser;
  credentials: { identifier: string; password: string; loginUrl: string };
}> {
  const { data } = await api.post<{
    success: boolean;
    data: {
      user: AuthUser;
      credentials: { identifier: string; password: string; loginUrl: string };
    };
  }>("/users", body);
  if (!data.success || !data.data) throw new Error("Failed to create user");
  return data.data;
}

export async function updateUser(
  id: string,
  body: { name?: string; email?: string; department?: string; phone?: string; designation?: string }
): Promise<void> {
  const { data } = await api.put<{ success: boolean }>(`/users/${id}`, body);
  if (!data.success) throw new Error("Failed to update user");
}

export async function activateUser(id: string): Promise<void> {
  const { data } = await api.patch<{ success: boolean }>(`/users/${id}/activate`);
  if (!data.success) throw new Error("Failed to activate user");
}

export async function deactivateUser(id: string): Promise<void> {
  const { data } = await api.patch<{ success: boolean }>(`/users/${id}/deactivate`);
  if (!data.success) throw new Error("Failed to deactivate user");
}

export async function resetUserPassword(id: string): Promise<string> {
  const { data } = await api.post<{ success: boolean; data: { newPassword: string } }>(
    `/users/${id}/reset-password`
  );
  if (!data.success || !data.data?.newPassword) throw new Error("Failed to reset password");
  return data.data.newPassword;
}
