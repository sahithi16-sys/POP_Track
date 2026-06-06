import { api, getServerOrigin } from "./api/client";

export type CoordinatorReportType = "activities" | "honorarium";

export async function downloadPopSummarySheet(params: {
  from: string;
  to: string;
}): Promise<Blob> {
  const url = `${getServerOrigin()}/api/reports/pop-summary`;
  const { data } = await api.get<Blob>(url, {
    params,
    responseType: "blob",
  });
  return data;
}

export async function downloadCoordinatorReport(
  reportType: CoordinatorReportType,
  params: {
    popId: string;
    month: number;
    year: number;
  }
): Promise<{ blob: Blob; filename: string }> {
  const url = `${getServerOrigin()}/api/reports/${reportType}`;
  const response = await api.get<Blob>(url, {
    params,
    responseType: "blob",
  });

  const disposition = response.headers["content-disposition"];
  const match = /filename="?([^"]+)"?/i.exec(disposition || "");
  return {
    blob: response.data,
    filename:
      match?.[1] ||
      `${params.popId}_${String(params.month).padStart(2, "0")}${params.year}_${reportType}.pdf`,
  };
}
