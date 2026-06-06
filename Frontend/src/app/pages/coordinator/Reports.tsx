import { useEffect, useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { listPOPs, type ApiPopSummary } from "../../../services/users.service";
import {
  downloadCoordinatorReport,
  type CoordinatorReportType,
} from "../../../services/reports.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type ReportOption = {
  value: CoordinatorReportType;
  label: string;
};

const REPORT_OPTIONS: ReportOption[] = [
  { value: "activities", label: "Activities Report" },
  { value: "honorarium", label: "Honorarium Report" },
];

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

export default function Reports() {
  const [reportType, setReportType] = useState<CoordinatorReportType | "">("");
  const [popId, setPopId] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [pops, setPops] = useState<ApiPopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const popList = await listPOPs();
        if (!cancelled) setPops(popList);
      } catch (e) {
        toast.error(getApiErrorMessage(e, "Failed to load POPs"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedPop = useMemo(
    () => pops.find((pop) => pop._id === popId) || null,
    [popId, pops]
  );

  const monthNumber = Number(month);
  const yearNumber = Number(year);
  const isValidMonth = /^\d{1,2}$/.test(month) && monthNumber >= 1 && monthNumber <= 12;
  const isValidYear = /^\d{4}$/.test(year) && yearNumber >= 2000 && yearNumber <= 2100;
  const canGenerate = Boolean(reportType && popId && isValidMonth && isValidYear);

  const handleGenerate = async () => {
    if (!canGenerate || !reportType) return;

    setGenerating(true);
    try {
      const { blob, filename } = await downloadCoordinatorReport(reportType, {
        popId,
        month: monthNumber,
        year: yearNumber,
      });
      triggerBlobDownload(blob, filename);
      toast.success("Report downloaded.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to generate report"));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-500 mt-1">Generate coordinator reports for completed lectures</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label>Select Report Type *</Label>
              <Select
                value={reportType}
                onValueChange={(value) => setReportType(value as CoordinatorReportType)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Report Type" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Select POP *</Label>
              <Select value={popId} onValueChange={setPopId} disabled={loading}>
                <SelectTrigger>
                  <SelectValue placeholder={loading ? "Loading POPs..." : "Select POP"} />
                </SelectTrigger>
                <SelectContent>
                  {pops.map((pop) => (
                    <SelectItem key={pop._id} value={pop._id}>
                      {pop.name} ({pop.popId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-month">Select Month (MM) *</Label>
              <Input
                id="report-month"
                inputMode="numeric"
                maxLength={2}
                placeholder="03"
                value={month}
                onChange={(e) => setMonth(e.target.value.replace(/\D/g, "").slice(0, 2))}
              />
              {month && !isValidMonth && (
                <p className="text-sm text-red-600">Enter a month from 01 to 12.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-year">Select Year (YYYY) *</Label>
              <Input
                id="report-year"
                inputMode="numeric"
                maxLength={4}
                placeholder="2026"
                value={year}
                onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />
              {year && !isValidYear && (
                <p className="text-sm text-red-600">Enter a valid four-digit year.</p>
              )}
            </div>
          </div>

          {selectedPop && (
            <div className="mt-5 flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
              <FileText className="h-5 w-5 text-blue-600" />
              <div className="text-sm">
                <p className="font-medium text-gray-900">{selectedPop.name}</p>
                <p className="text-gray-500">
                  {selectedPop.popId} | {selectedPop.department}
                </p>
              </div>
            </div>
          )}

          {canGenerate && (
            <div className="mt-6 flex justify-end">
              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Download className="w-4 h-4 mr-2" />
                {generating ? "Generating..." : "Generate Report"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
