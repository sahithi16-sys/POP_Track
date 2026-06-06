import { api } from "./api/client";

export type ApiLecture = {
  _id: string;
  lectureName: string;
  popId: string;
  popName: string;
  department: string;
  lectureDate: string;
  status: string;
  amountPerSession: number;
  attendeesCount?: number;
  isDraft?: boolean;
  conceptsExplained?: string;
  attendeesList?: string[];
  isCompletedByPOP?: boolean;
  subject?: string;
  subjectCode?: string;
  teachingHours?: number;
  numberOfDays?: number;
};

type Paginated<T> = {
  success: boolean;
  data: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export async function listLectures(params?: Record<string, string | number | boolean>): Promise<{
  items: ApiLecture[];
  pagination: Paginated<ApiLecture>["pagination"];
}> {
  const { data } = await api.get<Paginated<ApiLecture>>("/lectures", { params });
  return { items: data.data, pagination: data.pagination };
}

export async function createLecture(body: {
  lectureName?: string;
  popId: string;
  department: string;
  lectureDate: string;
  amountPerSession?: number;
  isDraft?: boolean;
  subject?: string;
  subjectCode?: string;
}): Promise<ApiLecture> {
  const { data } = await api.post<{ success: boolean; data: ApiLecture }>("/lectures", body);
  if (!data.success || !data.data) throw new Error("Failed to create lecture");
  return data.data;
}

export async function updateLecture(
  id: string,
  body: Partial<{
    lectureName: string;
    popId: string;
    department: string;
    lectureDate: string;
    amountPerSession: number;
    attendeesCount: number;
    attendeesList: string[];
    subject: string;
    subjectCode: string;
    teachingHours: number;
    numberOfDays: number;
    conceptsExplained: string;
    coordinatorId: string;
  }>
): Promise<ApiLecture> {
  const { data } = await api.put<{ success: boolean; data: ApiLecture }>(`/lectures/${id}`, body);
  if (!data.success || !data.data) throw new Error("Failed to update lecture");
  return data.data;
}

/** POP only — matches Postman `PATCH /lectures/:id/complete` */
export async function completeLecture(
  id: string,
  body: {
    conceptsExplained: string;
    attendeesCount: number;
    attendeesList?: string[];
    lectureName?: string | null;
    subject?: string;
    subjectCode?: string;
    teachingHours?: number;
    numberOfDays?: number;
  }
): Promise<Partial<ApiLecture> & { _id: string; status?: string }> {
  const { data } = await api.patch<{
    success: boolean;
    data: Partial<ApiLecture> & { _id: string; status?: string };
  }>(`/lectures/${id}/complete`, body);
  if (!data.success || !data.data) throw new Error("Failed to complete lecture");
  return data.data;
}
