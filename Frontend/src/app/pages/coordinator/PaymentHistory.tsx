import { useEffect, useState, useCallback } from "react";
import { Search, Eye } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { toast } from "sonner";
import { listPayments, paymentSummary, type ApiPayment } from "../../../services/payments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type PaymentRow = {
  id: string;
  lectureName: string;
  popName: string;
  lectureDate: string;
  department: string;
  amount: number;
  paymentStatus: string;
  paymentMode?: string;
  transactionReference?: string;
};

function mapRow(p: ApiPayment): PaymentRow {
  return {
    id: p._id,
    lectureName: p.lectureName || "—",
    popName: p.popName || "—",
    lectureDate: p.lectureDate ? String(p.lectureDate) : "",
    department: p.department || "—",
    amount: p.amount,
    paymentStatus: p.paymentStatus,
    paymentMode: p.paymentMode,
    transactionReference: p.transactionReference,
  };
}

function badgeForStatus(status: string) {
  if (status === "COMPLETED") {
    return { label: "Payment Received", className: "bg-green-100 text-green-800" };
  }
  if (status === "CONFIRMATION_PENDING") {
    return { label: "Confirmation Pending", className: "bg-blue-100 text-blue-800" };
  }
  if (status === "CANCELLED") {
    return { label: "Cancelled", className: "bg-red-100 text-red-800" };
  }
  return { label: "To Be Paid", className: "bg-yellow-100 text-yellow-800" };
}

export default function PaymentHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentRow | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [summary, setSummary] = useState<{
    totalAmount: number;
    completed: { count: number; amount: number };
    toBePaid: { count: number; amount: number };
    confirmationPending: { count: number; amount: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, sum] = await Promise.all([
        listPayments({ limit: 100, sortOrder: "desc" }),
        paymentSummary(),
      ]);
      setPayments(listRes.items.map(mapRow));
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

  const filteredPayments = payments.filter(
    (payment) =>
      payment.lectureName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.popName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleViewDetails = (payment: PaymentRow) => {
    setSelectedPayment(payment);
    setViewDialogOpen(true);
  };

  const getPaymentBadge = (status: string) => {
    const b = badgeForStatus(status);
    return (
      <Badge className={b.className} variant="secondary">
        {b.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payment History</h1>
        <p className="text-gray-500 mt-1">Track and manage all payments</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 mb-1">Total recorded amount</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{(summary?.totalAmount ?? 0).toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 mb-1">Completed</p>
                <p className="text-2xl font-bold text-green-600">
                  {summary?.completed.count ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 mb-1">Pending / awaiting confirmation</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {(summary?.toBePaid.count ?? 0) +
                    (summary?.confirmationPending.count ?? 0)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by lecture or POP name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lecture Name</TableHead>
                      <TableHead>POP Name</TableHead>
                      <TableHead>Lecture Date</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Payment Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPayments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">{payment.lectureName}</TableCell>
                        <TableCell>{payment.popName}</TableCell>
                        <TableCell>
                          {payment.lectureDate
                            ? new Date(payment.lectureDate).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "—"}
                        </TableCell>
                        <TableCell>{payment.department}</TableCell>
                        <TableCell>₹{payment.amount.toLocaleString()}</TableCell>
                        <TableCell>{getPaymentBadge(payment.paymentStatus)}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetails(payment)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-gray-600">Lecture Name</p>
                <p className="text-gray-900 font-medium text-right">
                  {selectedPayment.lectureName}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-gray-600">POP Name</p>
                <p className="text-gray-900 font-medium">{selectedPayment.popName}</p>
              </div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-gray-600">Amount</p>
                <p className="text-gray-900 font-medium">
                  ₹{selectedPayment.amount.toLocaleString()}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-gray-600">Payment Status</p>
                {getPaymentBadge(selectedPayment.paymentStatus)}
              </div>
              {selectedPayment.paymentMode && (
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm text-gray-600">Mode</p>
                  <p className="text-gray-900 font-medium">{selectedPayment.paymentMode}</p>
                </div>
              )}
              {selectedPayment.transactionReference && (
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm text-gray-600">Reference</p>
                  <p className="text-gray-900 font-medium break-all text-right">
                    {selectedPayment.transactionReference}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
