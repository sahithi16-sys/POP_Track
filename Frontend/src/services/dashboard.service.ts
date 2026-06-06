import { api } from "./api/client";

export type CoordinatorDashboardData = {
  metrics: {
    totalPOPs: number;
    activePOPs: number;
    totalLectures: number;
    upcomingLectures: number;
    completedLectures: number;
    cancelledLectures: number;
    totalPayments: number;
    pendingPayments: number;
    completedPayments: number;
  };
  recentLectures: unknown[];
  pendingActions: {
    lecturesAwaitingCompletion: number;
    paymentsAwaitingConfirmation: number;
  };
  departmentWiseStats: { department: string; lectureCount: number; totalAmount: number }[];
  monthlyTrends: unknown[];
};

export async function fetchCoordinatorDashboard(params?: {
  fromDate?: string;
  toDate?: string;
}): Promise<CoordinatorDashboardData> {
  const { data } = await api.get<{ success: boolean; data: CoordinatorDashboardData }>(
    "/dashboard/coordinator",
    { params }
  );
  if (!data.success || !data.data) throw new Error("Failed to load dashboard");
  return data.data;
}

export type HodDashboardData = {
  department: string | null;
  metrics: {
    totalPOPs: number;
    totalLectures: number;
    completedLectures: number;
    upcomingLectures: number;
    totalPayments: number;
    completedPayments: number;
    pendingPayments: number;
  };
  recentLectures: {
    _id: string;
    lectureName?: string;
    popName?: string;
    lectureDate?: string;
    status?: string;
    attendeesCount?: number;
  }[];
  popPerformance: unknown[];
  monthlyTrends: unknown[];
};

export async function fetchHodDashboard(params?: {
  fromDate?: string;
  toDate?: string;
}): Promise<HodDashboardData> {
  const { data } = await api.get<{ success: boolean; data: HodDashboardData }>("/dashboard/hod", {
    params,
  });
  if (!data.success || !data.data) throw new Error("Failed to load dashboard");
  return data.data;
}

export type PopDashboardData = {
  metrics: {
    totalLectures: number;
    completedLectures: number;
    upcomingLectures: number;
    totalEarned: number;
    amountReceived: number;
    pendingConfirmation: number;
    avgAttendeesPerLecture: number;
  };
  recentLectures: unknown[];
  upcomingLectures: unknown[];
  pendingActions: {
    lecturesAwaitingCompletion: number;
    paymentsAwaitingConfirmation: number;
  };
  monthlyEarnings: unknown[];
};

export async function fetchPopDashboard(): Promise<PopDashboardData> {
  const { data } = await api.get<{ success: boolean; data: PopDashboardData }>("/dashboard/pop");
  if (!data.success || !data.data) throw new Error("Failed to load dashboard");
  return data.data;
}
