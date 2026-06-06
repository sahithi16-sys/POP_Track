import { api } from "./api/client";

export async function getSettingByKey(key: string): Promise<{ key: string; value: unknown } | null> {
  try {
    const { data } = await api.get<{ success: boolean; data: { key: string; value: unknown } }>(
      `/settings/${encodeURIComponent(key)}`
    );
    if (!data.success || !data.data) return null;
    return data.data;
  } catch {
    return null;
  }
}
