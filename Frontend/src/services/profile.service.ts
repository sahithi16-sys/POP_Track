import { api } from "./api/client";

/** Dispatch on window after profile image upload so layouts can refetch avatar */
export const PROFILE_IMAGE_CHANGED_EVENT = "poptrack:profile-image-changed";

export type ProfileUser = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string | null;
  employeeId?: string | null;
  popId?: string | null;
  role?: string;
  profileImageUrl?: string | null;
};

export async function getProfile(): Promise<ProfileUser> {
  const { data } = await api.get<{ success: boolean; data: ProfileUser }>("/profile");
  if (!data.success || !data.data) throw new Error("Failed to load profile");
  return data.data;
}

export async function updateProfile(body: {
  name?: string;
  phone?: string;
  designation?: string | null;
}): Promise<void> {
  const { data } = await api.put<{ success: boolean }>("/profile", body);
  if (!data.success) throw new Error("Failed to update profile");
}

export async function uploadProfileImage(imageBase64: string): Promise<void> {
  const { data } = await api.post<{ success: boolean }>("/profile/image", { imageBase64 });
  if (!data.success) throw new Error("Failed to upload image");
}

/**
 * GET /profile/image — returns JSON { imageBase64, fileType } (see Postman).
 * Builds a data URL suitable for <img src> / Avatar.
 */
export async function getMyProfileImageDataUrl(): Promise<string | null> {
  try {
    const { data } = await api.get<{
      success: boolean;
      data?: { imageBase64?: string; fileType?: string };
    }>("/profile/image");
    if (!data.success || !data.data?.imageBase64) return null;
    const raw = data.data.imageBase64.trim();
    if (raw.startsWith("data:")) return raw;
    const ft = data.data.fileType || "image/jpeg";
    return `data:${ft};base64,${raw}`;
  } catch {
    return null;
  }
}
