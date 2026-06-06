import { api } from "./api/client";

export type ApiDepartment = {
  _id: string;
  code: string;
  name: string;
  isActive?: boolean;
  hodName?: string | null;
};

export async function listDepartmentsActive(): Promise<ApiDepartment[]> {
  const { data } = await api.get<{ success: boolean; data: ApiDepartment[] }>("/departments", {
    params: { isActive: true },
  });
  if (!data.success || !data.data) throw new Error("Failed to load departments");
  return data.data;
}
