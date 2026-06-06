import { useMemo, useState } from "react";
import { CalendarDays, Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { downloadPopSummarySheet } from "../../../services/reports.service";
import { getApiErrorMessage } from "../../../lib/apiError";

function triggerPdfDownload(blob: Blob) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "POP_Summary_Sheet.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default function POPSummarySheet() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [generating, setGenerating] = useState(false);

  const validationMessage = useMemo(() => {
    if (!fromDate || !toDate) return "Select both start and end dates.";
    if (fromDate > toDate) return "Start date must be before or equal to end date.";
    return "";
  }, [fromDate, toDate]);

  const canGenerate = !validationMessage;

  const handleGenerate = async () => {
    if (!canGenerate) {
      toast.error(validationMessage);
      return;
    }

    setGenerating(true);
    try {
      const pdf = await downloadPopSummarySheet({ from: fromDate, to: toDate });
      triggerPdfDownload(pdf);
      toast.success("Summary sheet downloaded.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not generate summary sheet"));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Summary Sheet</h1>
        <p className="text-gray-500 mt-1">Generate your Professor of Practice teaching summary.</p>
      </div>

      <Card className="max-w-3xl">
        <CardContent className="p-6 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-blue-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">POP summary period</h2>
              <p className="text-sm text-gray-500 mt-1">
                The PDF includes lectures assigned to your POP account in the selected date range.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="fromDate">Start Date</Label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="fromDate"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="toDate">End Date</Label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="toDate"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          {validationMessage && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {validationMessage}
            </p>
          )}

          {canGenerate && (
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Download className="w-4 h-4 mr-2" />
                {generating ? "Generating..." : "Generate Summary Sheet"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
