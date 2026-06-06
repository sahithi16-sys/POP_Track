import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { Search, Eye, CheckCircle } from "lucide-react";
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
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import {
  listLectures,
  updateLecture,
  completeLecture,
  type ApiLecture,
} from "../../../services/lectures.service";
import { listPayments, type ApiPayment } from "../../../services/payments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type LectureStatusUi = "upcoming" | "completed" | "cancelled";
type PaymentUi = "none" | "to-be-paid" | "confirmation-pending" | "completed" | "cancelled";

type Row = {
  lecture: ApiLecture;
  dateLabel: string;
  payment: PaymentUi;
};

function apiLectureStatus(s: string): LectureStatusUi {
  if (s === "COMPLETED") return "completed";
  if (s === "CANCELLED") return "cancelled";
  return "upcoming";
}

function paymentToUi(p?: ApiPayment): PaymentUi {
  if (!p) return "none";
  if (p.paymentStatus === "COMPLETED") return "completed";
  if (p.paymentStatus === "CONFIRMATION_PENDING") return "confirmation-pending";
  if (p.paymentStatus === "CANCELLED") return "cancelled";
  return "to-be-paid";
}

function buildRows(lectures: ApiLecture[], payments: ApiPayment[]): Row[] {
  const byLecture = new Map<string, ApiPayment>();
  for (const p of payments) {
    byLecture.set(String(p.lectureId), p);
  }
  return lectures.map((lec) => {
    const raw =
      typeof lec.lectureDate === "string"
        ? lec.lectureDate
        : new Date(lec.lectureDate).toISOString();
    let dateLabel = raw;
    try {
      dateLabel = format(parseISO(raw), "dd/MM/yyyy");
    } catch {
      /* keep raw */
    }
    return {
      lecture: lec,
      dateLabel,
      payment: paymentToUi(byLecture.get(String(lec._id))),
    };
  });
}

export default function POPLectureHistory() {
  const location = useLocation();
  const navigate = useNavigate();
  const processedOpenId = useRef<string | null>(null);

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const [viewOpen, setViewOpen] = useState(false);
  const [viewLec, setViewLec] = useState<ApiLecture | null>(null);

  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeLec, setCompleteLec] = useState<ApiLecture | null>(null);
  const [completeForm, setCompleteForm] = useState({
    lectureName: "",
    conceptsExplained: "",
    attendeesCount: "",
    attendeesList: "",
    subject: "",
    subjectCode: "",
    teachingHours: "1",
    numberOfDays: "1",
  });
  const [editOpen, setEditOpen] = useState(false);
  const [editLec, setEditLec] = useState<ApiLecture | null>(null);
  const [editForm, setEditForm] = useState({
    lectureName: "",
    conceptsExplained: "",
    attendeesCount: "",
    attendeesList: "",
    teachingHours: "1",
    numberOfDays: "1",
    subject: "",
    subjectCode: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [lecRes, payRes] = await Promise.all([
        listLectures({ limit: 100, sortOrder: "desc", isDraft: false }),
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

  useEffect(() => {
    const id = (location.state as { openCompleteLectureId?: string } | null)?.openCompleteLectureId;
    if (!id || loading || processedOpenId.current === id) return;
    const lec = rows.find((r) => r.lecture._id === id)?.lecture;
    if (lec && lec.status === "UPCOMING" && !lec.isDraft) {
      setCompleteLec(lec);
      setCompleteForm({
        lectureName: lec.lectureName || "",
        conceptsExplained: "",
        attendeesCount: "",
        attendeesList: "",
      });
      setCompleteOpen(true);
      processedOpenId.current = id;
      navigate(".", { replace: true, state: {} });
    }
  }, [loading, rows, location.state, navigate]);

  const filtered = rows.filter((row) => {
    const title = (row.lecture.lectureName || "").toLowerCase();
    const matchesSearch = title.includes(searchQuery.toLowerCase());
    const st = apiLectureStatus(row.lecture.status);
    const matchesStatus =
      statusFilter === "all" ||
      st === (statusFilter as LectureStatusUi);
    const matchesPayment =
      paymentFilter === "all" ||
      (paymentFilter === "received" && row.payment === "completed") ||
      (paymentFilter === "pending" && row.payment === "confirmation-pending") ||
      (paymentFilter === "to-be-paid" && row.payment === "to-be-paid") ||
      (paymentFilter === "none" && row.payment === "none");
    return matchesSearch && matchesStatus && matchesPayment;
  });

  const statusBadge = (st: LectureStatusUi) => {
    if (st === "completed")
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Completed</Badge>;
    if (st === "upcoming")
      return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">Upcoming</Badge>;
    return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Cancelled</Badge>;
  };

  const paymentBadge = (p: PaymentUi) => {
    if (p === "none") return <span className="text-gray-400">—</span>;
    if (p === "completed")
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Payment received</Badge>;
    if (p === "confirmation-pending")
      return (
        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Confirmation pending</Badge>
      );
    if (p === "cancelled")
      return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Cancelled</Badge>;
    return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">To be paid</Badge>;
  };

  const openComplete = (lec: ApiLecture) => {
    setCompleteLec(lec);
    setCompleteForm({
      lectureName: lec.lectureName || "",
      conceptsExplained: "",
      attendeesCount: "",
      attendeesList: "",
      subject: lec.subject || "",
      subjectCode: lec.subjectCode || "",
      teachingHours: lec.teachingHours?.toString() || "1",
      numberOfDays: lec.numberOfDays?.toString() || "1",
    });
    setCompleteOpen(true);
  };

  const openEdit = (lec: ApiLecture) => {
    setEditLec(lec);
    setEditForm({
      lectureName: lec.lectureName || "",
      conceptsExplained: lec.conceptsExplained || "",
      attendeesCount: lec.attendeesCount?.toString() || "",
      attendeesList: lec.attendeesList?.join(", ") || "",
      teachingHours: lec.teachingHours?.toString() || "1",
      numberOfDays: lec.numberOfDays?.toString() || "1",
      subject: lec.subject || "",
      subjectCode: lec.subjectCode || "",
    });
    setEditOpen(true);
  };

  const submitEdit = async () => {
    if (!editLec) return;
    const concepts = editForm.conceptsExplained.trim();
    const attendeesCount = editForm.attendeesCount.trim() === "" ? undefined : parseInt(editForm.attendeesCount, 10);
    if (editForm.attendeesCount.trim() !== "" && Number.isNaN(attendeesCount)) {
      toast.error("Enter a valid number of attendees.");
      return;
    }
    const attendeesList = editForm.attendeesList
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const teachingHours = parseInt(editForm.teachingHours, 10);
    const numberOfDays = parseInt(editForm.numberOfDays, 10);
    if (Number.isNaN(teachingHours) || teachingHours < 1) {
      toast.error("Teaching hours must be at least 1.");
      return;
    }
    if (Number.isNaN(numberOfDays) || numberOfDays < 1) {
      toast.error("Number of days must be at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      await updateLecture(editLec._id, {
        lectureName: editForm.lectureName.trim() || undefined,
        conceptsExplained: concepts || undefined,
        attendeesCount,
        attendeesList: attendeesList.length ? attendeesList : undefined,
        teachingHours,
        numberOfDays,
        subject: editForm.subject.trim() || undefined,
        subjectCode: editForm.subjectCode.trim() || undefined,
      });
      toast.success("Lecture updated successfully.");
      setEditOpen(false);
      setEditLec(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not update lecture"));
    } finally {
      setSubmitting(false);
    }
  };

  const submitComplete = async () => {
    if (!completeLec) return;
    const concepts = completeForm.conceptsExplained.trim();
    const n = parseInt(completeForm.attendeesCount, 10);
    if (!concepts) {
      toast.error("Concepts explained is required.");
      return;
    }
    if (Number.isNaN(n) || n < 0) {
      toast.error("Enter a valid number of attendees (0 or more).");
      return;
    }
    const attendeesList = completeForm.attendeesList
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const teachingHours = parseInt(completeForm.teachingHours, 10);
    const numberOfDays = parseInt(completeForm.numberOfDays, 10);
    if (Number.isNaN(teachingHours) || teachingHours < 1) {
      toast.error("Teaching hours must be at least 1.");
      return;
    }
    if (Number.isNaN(numberOfDays) || numberOfDays < 1) {
      toast.error("Number of days must be at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      await completeLecture(completeLec._id, {
        conceptsExplained: concepts,
        attendeesCount: n,
        attendeesList: attendeesList.length ? attendeesList : undefined,
        ...(completeForm.lectureName.trim() ? { lectureName: completeForm.lectureName.trim() } : {}),
        subject: completeForm.subject.trim() || undefined,
        subjectCode: completeForm.subjectCode.trim() || undefined,
        teachingHours,
        numberOfDays,
      });
      toast.success("Lecture marked complete. Payment will appear for the coordinator.");
      setCompleteOpen(false);
      setCompleteLec(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not complete lecture"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Lecture history</h1>
        <p className="text-gray-500 mt-1">Complete upcoming lectures here — payment confirmation is under Payment History</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search lectures…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Status" />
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
                <SelectValue placeholder="Payment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                <SelectItem value="received">Payment received</SelectItem>
                <SelectItem value="pending">Confirmation pending</SelectItem>
                <SelectItem value="to-be-paid">To be paid</SelectItem>
                <SelectItem value="none">No payment row</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="bg-white rounded-lg border border-gray-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lecture</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Attendees</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length > 0 ? (
                  filtered.map((row) => {
                    const lec = row.lecture;
                    const st = apiLectureStatus(lec.status);
                    const canComplete = st === "upcoming" && !lec.isDraft;
                    return (
                      <TableRow key={lec._id}>
                        <TableCell className="font-medium">
                          {lec.lectureName || "—"}
                          {lec.isDraft && (
                            <Badge className="ml-2 text-xs bg-gray-100 text-gray-700">Draft</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-gray-600">{row.dateLabel}</TableCell>
                        <TableCell>
                          {lec.attendeesCount != null ? (
                            lec.attendeesCount
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          ₹{(lec.amountPerSession ?? 0).toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell>{statusBadge(st)}</TableCell>
                        <TableCell>{paymentBadge(row.payment)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setViewLec(lec);
                                setViewOpen(true);
                              }}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {lec.status === "COMPLETED" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEdit(lec)}
                              >
                                Edit
                              </Button>
                            )}
                            {canComplete && (
                              <Button
                                type="button"
                                size="sm"
                                className="bg-yellow-600 hover:bg-yellow-700"
                                onClick={() => openComplete(lec)}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Complete
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No lectures found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lecture details</DialogTitle>
          </DialogHeader>
          {viewLec && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Lecture</p>
                  <p className="font-medium text-gray-900">{viewLec.lectureName || "—"}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Department</p>
                  <p className="font-medium text-gray-900">{viewLec.department}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Subject</p>
                  <p className="font-medium text-gray-900">{viewLec.subject || "N/A"}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Subject Code</p>
                  <p className="font-medium text-gray-900">{viewLec.subjectCode || "N/A"}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Amount</p>
                  <p className="font-medium text-gray-900">
                    ₹{(viewLec.amountPerSession ?? 0).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Status</p>
                  {statusBadge(apiLectureStatus(viewLec.status))}
                </div>
              </div>
              {viewLec.conceptsExplained && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Concepts explained</p>
                  <p className="text-gray-900 whitespace-pre-wrap">{viewLec.conceptsExplained}</p>
                </div>
              )}
              {viewLec.attendeesList && viewLec.attendeesList.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Attendees list</p>
                  <p className="text-gray-900">{viewLec.attendeesList.join(", ")}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={completeOpen}
        onOpenChange={(open) => {
          setCompleteOpen(open);
          if (!open) processedOpenId.current = null;
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Complete lecture</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Required fields match the API: <code className="text-xs bg-gray-100 px-1 rounded">conceptsExplained</code>,{" "}
            <code className="text-xs bg-gray-100 px-1 rounded">attendeesCount</code>. Optional: title update, attendees
            list.
          </p>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="pop-lec-name">Lecture name (optional)</Label>
              <Input
                id="pop-lec-name"
                value={completeForm.lectureName}
                onChange={(e) => setCompleteForm((f) => ({ ...f, lectureName: e.target.value }))}
                placeholder="If empty, existing name is kept"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-subject">Subject *</Label>
              <Input
                id="pop-subject"
                value={completeForm.subject}
                onChange={(e) => setCompleteForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="e.g., Data Structures"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-subject-code">Subject Code *</Label>
              <Input
                id="pop-subject-code"
                value={completeForm.subjectCode}
                onChange={(e) => setCompleteForm((f) => ({ ...f, subjectCode: e.target.value }))}
                placeholder="e.g., CS101"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-teaching-hours">Teaching hours *</Label>
              <Input
                id="pop-teaching-hours"
                type="number"
                min={1}
                value={completeForm.teachingHours}
                onChange={(e) => setCompleteForm((f) => ({ ...f, teachingHours: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-number-days">Number of days *</Label>
              <Input
                id="pop-number-days"
                type="number"
                min={1}
                value={completeForm.numberOfDays}
                onChange={(e) => setCompleteForm((f) => ({ ...f, numberOfDays: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-concepts">Concepts explained *</Label>
              <Textarea
                id="pop-concepts"
                value={completeForm.conceptsExplained}
                onChange={(e) => setCompleteForm((f) => ({ ...f, conceptsExplained: e.target.value }))}
                placeholder="Topics covered in this session"
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-attn">Number of attendees *</Label>
              <Input
                id="pop-attn"
                type="number"
                min={0}
                value={completeForm.attendeesCount}
                onChange={(e) => setCompleteForm((f) => ({ ...f, attendeesCount: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-list">Attendees list (optional, comma-separated)</Label>
              <Textarea
                id="pop-list"
                value={completeForm.attendeesList}
                onChange={(e) => setCompleteForm((f) => ({ ...f, attendeesList: e.target.value }))}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCompleteOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={submitComplete}
              disabled={submitting}
            >
              {submitting ? "Submitting…" : "Submit & complete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit completed lecture</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Update completed lecture details. Fields shown here can be edited by POP after completion.
          </p>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="pop-edit-name">Lecture name</Label>
              <Input
                id="pop-edit-name"
                value={editForm.lectureName}
                onChange={(e) => setEditForm((f) => ({ ...f, lectureName: e.target.value }))}
                placeholder="Lecture title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-subject">Subject</Label>
              <Input
                id="pop-edit-subject"
                value={editForm.subject}
                onChange={(e) => setEditForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="e.g., Data Structures"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-subject-code">Subject Code</Label>
              <Input
                id="pop-edit-subject-code"
                value={editForm.subjectCode}
                onChange={(e) => setEditForm((f) => ({ ...f, subjectCode: e.target.value }))}
                placeholder="e.g., CS101"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-teaching-hours">Teaching hours</Label>
              <Input
                id="pop-edit-teaching-hours"
                type="number"
                min={1}
                value={editForm.teachingHours}
                onChange={(e) => setEditForm((f) => ({ ...f, teachingHours: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-number-days">Number of days</Label>
              <Input
                id="pop-edit-number-days"
                type="number"
                min={1}
                value={editForm.numberOfDays}
                onChange={(e) => setEditForm((f) => ({ ...f, numberOfDays: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-concepts">Concepts explained</Label>
              <Textarea
                id="pop-edit-concepts"
                value={editForm.conceptsExplained}
                onChange={(e) => setEditForm((f) => ({ ...f, conceptsExplained: e.target.value }))}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-attendees-count">Number of attendees</Label>
              <Input
                id="pop-edit-attendees-count"
                type="number"
                min={0}
                value={editForm.attendeesCount}
                onChange={(e) => setEditForm((f) => ({ ...f, attendeesCount: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-edit-attendees-list">Attendance list (comma-separated)</Label>
              <Textarea
                id="pop-edit-attendees-list"
                value={editForm.attendeesList}
                onChange={(e) => setEditForm((f) => ({ ...f, attendeesList: e.target.value }))}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={submitEdit}
              disabled={submitting}
            >
              {submitting ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
