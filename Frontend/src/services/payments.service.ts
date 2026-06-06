import { api } from "./api/client";

export type ApiPayment = {
  _id: string;
  lectureId: string;
  popId: string;
  popName?: string;
  amount: number;
  paymentStatus: string;
  paymentMode?: string;
  transactionReference?: string;
  remarks?: string;
  lectureName?: string;
  lectureDate?: string;
  department?: string;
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

export async function listPayments(params?: Record<string, string | number>): Promise<{
  items: ApiPayment[];
  pagination: Paginated<ApiPayment>["pagination"];
}> {
  const { data } = await api.get<Paginated<ApiPayment>>("/payments", { params });
  return { items: data.data, pagination: data.pagination };
}

export type PaymentSummary = {
  totalAmount: number;
  toBePaid: { count: number; amount: number };
  confirmationPending: { count: number; amount: number };
  completed: { count: number; amount: number };
  cancelled: { count: number; amount: number };
};

export async function paymentSummary(): Promise<PaymentSummary> {
  const { data } = await api.get<{ success: boolean; data: PaymentSummary }>("/payments/summary");
  if (!data.success || !data.data) throw new Error("Failed to load payment summary");
  return data.data;
}

export async function getPaymentByLectureId(lectureId: string): Promise<ApiPayment | null> {
  try {
    const { data } = await api.get<{ success: boolean; data: ApiPayment }>(
      `/payments/lecture/${lectureId}`
    );
    if (!data.success || !data.data) return null;
    return data.data;
  } catch {
    return null;
  }
}

export async function markPaymentPaid(
  paymentId: string,
  body: { paymentMode?: string; transactionReference?: string; remarks?: string }
): Promise<void> {
  const { data } = await api.patch<{ success: boolean }>(`/payments/${paymentId}/mark-paid`, body);
  if (!data.success) throw new Error("Failed to mark payment");
}

/** POP only — `PATCH /payments/:id/confirm-received` (optional remarks) */
export async function confirmPaymentReceived(
  paymentId: string,
  body?: { remarks?: string | null }
): Promise<void> {
  const { data } = await api.patch<{ success: boolean }>(
    `/payments/${paymentId}/confirm-received`,
    body ?? {}
  );
  if (!data.success) throw new Error("Failed to confirm payment");
}
