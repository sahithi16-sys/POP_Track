import { useEffect, useState, useCallback } from "react";
import { Eye } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { toast } from "sonner";
import { listPOPs, type ApiPopSummary } from "../../../services/users.service";
import { listLectures, type ApiLecture } from "../../../services/lectures.service";
import { listPayments, type ApiPayment } from "../../../services/payments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type PopRow = ApiPopSummary & {
  lectureCount: number;
  totalPaid: number;
  pending: number;
};

function buildPopRows(pops: ApiPopSummary[], lectures: ApiLecture[], payments: ApiPayment[]): PopRow[] {
  const lectureCountByPop = new Map<string, number>();
  for (const lec of lectures) {
    const pid = String(lec.popId);
    lectureCountByPop.set(pid, (lectureCountByPop.get(pid) ?? 0) + 1);
  }
  const paidByPop = new Map<string, number>();
  const pendingByPop = new Map<string, number>();
  for (const pay of payments) {
    const pid = String(pay.popId);
    if (pay.paymentStatus === "COMPLETED") {
      paidByPop.set(pid, (paidByPop.get(pid) ?? 0) + pay.amount);
    } else if (pay.paymentStatus !== "CANCELLED") {
      pendingByPop.set(pid, (pendingByPop.get(pid) ?? 0) + pay.amount);
    }
  }
  return pops.map((p) => ({
    ...p,
    lectureCount: lectureCountByPop.get(p._id) ?? 0,
    totalPaid: paidByPop.get(p._id) ?? 0,
    pending: pendingByPop.get(p._id) ?? 0,
  }));
}

export default function HODPOPOverview() {
  const [rows, setRows] = useState<PopRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPOP, setSelectedPOP] = useState<PopRow | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pops, lecRes, payRes] = await Promise.all([
        listPOPs(),
        listLectures({ limit: 100, sortOrder: "desc" }),
        listPayments({ limit: 100, sortOrder: "desc" }),
      ]);
      setRows(buildPopRows(pops, lecRes.items, payRes.items));
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load POP overview"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleViewDetails = (pop: PopRow) => {
    setSelectedPOP(pop);
    setDetailsOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">POP Overview</h1>
        <p className="text-gray-500 mt-1">Professors of Practice in your department (read-only)</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Profile</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Lectures</TableHead>
                <TableHead>Total paid (₹)</TableHead>
                <TableHead>Pending (₹)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No POPs found for your department.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((pop) => (
                  <TableRow key={pop._id}>
                    <TableCell>
                      <Avatar className="h-10 w-10">
                        <AvatarImage src="" alt={pop.name} />
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {pop.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium">{pop.name}</TableCell>
                    <TableCell className="text-gray-500">{pop.department}</TableCell>
                    <TableCell>{pop.lectureCount}</TableCell>
                    <TableCell className="font-medium">
                      ₹{pop.totalPaid.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell>
                      {pop.pending > 0 ? (
                        <span className="text-orange-600 font-medium">
                          ₹{pop.pending.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-gray-400">₹0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" type="button" onClick={() => handleViewDetails(pop)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>POP details</DialogTitle>
          </DialogHeader>
          {selectedPOP && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src="" alt={selectedPOP.name} />
                  <AvatarFallback className="bg-blue-100 text-blue-600 text-2xl">
                    {selectedPOP.name.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{selectedPOP.name}</h3>
                  <p className="text-sm text-gray-500">Professor of Practice</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">POP ID</p>
                  <p className="font-medium text-gray-900">{selectedPOP.popId}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Phone</p>
                  <p className="font-medium text-gray-900">{selectedPOP.phone || "—"}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Department</p>
                  <p className="font-medium text-gray-900">{selectedPOP.department}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Lectures (in scope)</p>
                  <p className="font-medium text-gray-900">{selectedPOP.lectureCount}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-900 mb-3">Payment summary (your department)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Completed</p>
                    <p className="text-lg font-semibold text-green-600">
                      ₹{selectedPOP.totalPaid.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Pending</p>
                    <p className="text-lg font-semibold text-orange-600">
                      ₹{selectedPOP.pending.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Total</p>
                    <p className="text-lg font-semibold text-blue-600">
                      ₹{(selectedPOP.totalPaid + selectedPOP.pending).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
