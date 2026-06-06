import { useEffect, useState, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { Eye, CheckCircle, Search } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { toast } from "sonner";
import {
  listPayments,
  paymentSummary,
  confirmPaymentReceived,
  type ApiPayment,
} from "../../../services/payments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

function badgeForStatus(status: string) {
  if (status === "COMPLETED") {
    return { label: "Payment received", className: "bg-green-100 text-green-800" };
  }
  if (status === "CONFIRMATION_PENDING") {
    return { label: "Confirmation pending", className: "bg-blue-100 text-blue-800" };
  }
  if (status === "CANCELLED") {
    return { label: "Cancelled", className: "bg-red-100 text-red-800" };
  }
  return { label: "To be paid", className: "bg-yellow-100 text-yellow-800" };
}

export default function POPPaymentHistory() {
  const location = useLocation();
  const navigate = useNavigate();
  const processedConfirmId = useRef<string | null>(null);

  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [summary, setSummary] = useState<{
    totalAmount: number;
    completed: { count: number; amount: number };
    toBePaid: { count: number; amount: number };
    confirmationPending: { count: number; amount: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selected, setSelected] = useState<ApiPayment | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ApiPayment | null>(null);
  const [confirmRemarks, setConfirmRemarks] = useState("");
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, sum] = await Promise.all([
        listPayments({ limit: 100, sortOrder: "desc" }),
        paymentSummary(),
      ]);
      setPayments(listRes.items);
      setSummary({
        totalAmount: sum.totalAmount,
        completed: sum.completed,
        toBePaid: sum.toBePaid,
        confirmationPending: sum.confirmationPending,
      });
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load payments"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = (location.state as { openConfirmPaymentId?: string } | null)?.openConfirmPaymentId;
    if (!id || loading || processedConfirmId.current === id) return;
    const pay = payments.find((p) => p._id === id);
    if (pay && pay.paymentStatus === "CONFIRMATION_PENDING") {
      setConfirmTarget(pay);
      setConfirmRemarks("");
      setConfirmOpen(true);
      processedConfirmId.current = id;
      navigate(".", { replace: true, state: {} });
    }
  }, [loading, payments, location.state, navigate]);

  const filtered = payments.filter(
    (p) =>
      (p.lectureName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.popName || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPaymentBadge = (status: string) => {
    const b = badgeForStatus(status);
    return (
      <Badge className={b.className} variant="secondary">
        {b.label}
      </Badge>
    );
  };

  const runConfirm = async () => {
    if (!confirmTarget) return;
    setConfirming(true);
    try {
      await confirmPaymentReceived(confirmTarget._id, {
        remarks: confirmRemarks.trim() || undefined,
      });
      toast.success("Payment marked as received.");
      setConfirmOpen(false);
      setConfirmTarget(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not confirm payment"));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payment history</h1>
        <p className="text-gray-500 mt-1">
          Confirm only when status is <strong>Confirmation pending</strong> (coordinator marked paid)
        </p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 mb-1">Total recorded</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{(summary?.totalAmount ?? 0).toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 mb-1">Received</p>
                <p className="text-2xl font-bold text-green-600">{summary?.completed.count ?? 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 mb-1">Awaiting your confirmation</p>
                <p className="text-2xl font-bold text-blue-600">
                  {summary?.confirmationPending.count ?? 0}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by lecture or name…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          <div className="bg-white rounded-lg border border-gray-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lecture</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Dept</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((payment) => (
                  <TableRow
                    key={payment._id}
                    className={
                      payment.paymentStatus === "CONFIRMATION_PENDING" ? "bg-blue-50/50" : ""
                    }
                  >
                    <TableCell className="font-medium">{payment.lectureName || "—"}</TableCell>
                    <TableCell className="text-gray-600">
                      {payment.lectureDate
                        ? new Date(payment.lectureDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </TableCell>
                    <TableCell className="text-gray-500">{payment.department || "—"}</TableCell>
                    <TableCell className="font-medium">
                      ₹{payment.amount.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell>{getPaymentBadge(payment.paymentStatus)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelected(payment);
                            setDetailsOpen(true);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {payment.paymentStatus === "CONFIRMATION_PENDING" && (
                          <Button
                            type="button"
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={() => {
                              setConfirmTarget(payment);
                              setConfirmRemarks("");
                              setConfirmOpen(true);
                            }}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Confirm
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payment details</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Lecture</p>
                  <p className="font-medium text-gray-900">{selected.lectureName || "—"}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Amount</p>
                  <p className="font-medium text-gray-900">
                    ₹{selected.amount.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Status</p>
                  {getPaymentBadge(selected.paymentStatus)}
                </div>
                {selected.paymentMode && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Mode</p>
                    <p className="font-medium text-gray-900">{selected.paymentMode}</p>
                  </div>
                )}
                {selected.transactionReference && (
                  <div className="p-4 bg-gray-50 rounded-lg col-span-2">
                    <p className="text-sm text-gray-500 mb-1">Reference</p>
                    <p className="font-medium text-gray-900 break-all">{selected.transactionReference}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) processedConfirmId.current = null;
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm amount received</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">
            Matches <code className="text-xs bg-gray-100 px-1 rounded">PATCH /payments/:id/confirm-received</code>{" "}
            — optional remarks only.
          </p>
          {confirmTarget && (
            <div className="space-y-2 py-2">
              <p className="text-sm">
                <span className="text-gray-500">Lecture:</span>{" "}
                <span className="font-medium">{confirmTarget.lectureName}</span>
              </p>
              <p className="text-sm">
                <span className="text-gray-500">Amount:</span>{" "}
                <span className="font-medium">₹{confirmTarget.amount.toLocaleString("en-IN")}</span>
              </p>
              <div className="space-y-2 pt-2">
                <Label htmlFor="pop-pay-remarks">Remarks (optional)</Label>
                <Textarea
                  id="pop-pay-remarks"
                  value={confirmRemarks}
                  onChange={(e) => setConfirmRemarks(e.target.value)}
                  rows={2}
                  placeholder="e.g. Received via UPI"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)} disabled={confirming}>
              Cancel
            </Button>
            <Button type="button" className="bg-blue-600 hover:bg-blue-700" onClick={runConfirm} disabled={confirming}>
              {confirming ? "Confirming…" : "Confirm received"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
