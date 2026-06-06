import { useState, useEffect, useCallback } from "react";
import { Search } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { listLectures, type ApiLecture } from "../../../services/lectures.service";
import { listPayments, type ApiPayment } from "../../../services/payments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type LectureStatus = "upcoming" | "completed" | "cancelled";
type PaymentStatusUI = "completed" | "to-be-paid" | "confirmation-pending" | "cancelled" | "none";

interface LectureRow {
  id: string;
  title: string;
  pop: string;
  dateLabel: string;
  department: string;
  attendees?: number;
  amount: number;
  status: LectureStatus;
  paymentLabel: PaymentStatusUI;
}

function apiStatusToUi(s: string): LectureStatus {
  if (s === "COMPLETED") return "completed";
  if (s === "CANCELLED") return "cancelled";
  return "upcoming";
}

function paymentStatusToUi(s?: string): PaymentStatusUI {
  if (!s) return "none";
  if (s === "COMPLETED") return "completed";
  if (s === "CONFIRMATION_PENDING") return "confirmation-pending";
  if (s === "CANCELLED") return "cancelled";
  return "to-be-paid";
}

function formatLectureDate(iso: string): string {
  try {
    return format(parseISO(iso), "dd/MM/yyyy");
  } catch {
    return iso;
  }
}

function buildRows(lectures: ApiLecture[], payments: ApiPayment[]): LectureRow[] {
  const payByLecture = new Map<string, ApiPayment>();
  for (const p of payments) {
    payByLecture.set(String(p.lectureId), p);
  }
  return lectures.map((lec) => {
    const pay = payByLecture.get(String(lec._id));
    const dateRaw =
      typeof lec.lectureDate === "string"
        ? lec.lectureDate
        : new Date(lec.lectureDate).toISOString();
    return {
      id: lec._id,
      title: lec.lectureName || "—",
      pop: lec.popName || "—",
      dateLabel: formatLectureDate(dateRaw),
      department: lec.department || "—",
      attendees: lec.attendeesCount,
      amount: lec.amountPerSession ?? 0,
      status: apiStatusToUi(lec.status),
      paymentLabel: pay ? paymentStatusToUi(pay.paymentStatus) : "none",
    };
  });
}

export default function HODLectureHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [rows, setRows] = useState<LectureRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [lecRes, payRes] = await Promise.all([
        listLectures({ limit: 100, sortOrder: "desc" }),
        listPayments({ limit: 100, sortOrder: "desc" }),
      ]);
      setRows(buildRows(lecRes.items, payRes.items));
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load lectures"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredLectures = rows.filter((lecture) => {
    const matchesSearch =
      lecture.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lecture.pop.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lecture.department.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || lecture.status === (statusFilter as LectureStatus);

    const matchesPayment =
      paymentFilter === "all" ||
      (paymentFilter === "completed" && lecture.paymentLabel === "completed") ||
      (paymentFilter === "pending" &&
        (lecture.paymentLabel === "confirmation-pending" ||
          lecture.paymentLabel === "to-be-paid")) ||
      (paymentFilter === "none" && lecture.paymentLabel === "none");

    return matchesSearch && matchesStatus && matchesPayment;
  });

  const getStatusBadge = (status: LectureStatus) => {
    if (status === "completed") {
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Completed</Badge>;
    }
    if (status === "upcoming") {
      return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">Upcoming</Badge>;
    }
    return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Cancelled</Badge>;
  };

  const getPaymentBadge = (p: PaymentStatusUI) => {
    if (p === "none") return <span className="text-gray-400">—</span>;
    if (p === "completed") {
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Payment received</Badge>;
    }
    if (p === "confirmation-pending") {
      return (
        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Confirmation pending</Badge>
      );
    }
    if (p === "cancelled") {
      return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Cancelled</Badge>;
    }
    return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">To be paid</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Lecture history</h1>
        <p className="text-gray-500 mt-1">Department-scoped lectures (read-only)</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search lecture, POP, department…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={paymentFilter} onValueChange={setPaymentFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All payments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                <SelectItem value="completed">Payment received</SelectItem>
                <SelectItem value="pending">Pending / to be paid</SelectItem>
                <SelectItem value="none">No payment row</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="bg-white rounded-lg border border-gray-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lecture</TableHead>
                  <TableHead>POP</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Dept</TableHead>
                  <TableHead>Attendees</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLectures.length > 0 ? (
                  filteredLectures.map((lecture) => (
                    <TableRow key={lecture.id}>
                      <TableCell className="font-medium">{lecture.title}</TableCell>
                      <TableCell className="text-gray-600">{lecture.pop}</TableCell>
                      <TableCell className="text-gray-600">{lecture.dateLabel}</TableCell>
                      <TableCell className="text-gray-500">{lecture.department}</TableCell>
                      <TableCell>
                        {lecture.attendees != null ? (
                          lecture.attendees
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        ₹{lecture.amount.toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell>{getStatusBadge(lecture.status)}</TableCell>
                      <TableCell>{getPaymentBadge(lecture.paymentLabel)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      No lectures found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
