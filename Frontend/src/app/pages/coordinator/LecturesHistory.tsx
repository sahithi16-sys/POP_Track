import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import { Search, Filter, Plus, Edit, Eye, CalendarIcon, Check, ChevronsUpDown } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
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
  DialogTrigger,
  DialogFooter,
} from "../../components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../../components/ui/command";
import { Calendar } from "../../components/ui/calendar";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "../../components/ui/utils";
import { listLectures, updateLecture } from "../../../services/lectures.service";
import type { ApiLecture } from "../../../services/lectures.service";
import { listPayments, markPaymentPaid } from "../../../services/payments.service";
import type { ApiPayment } from "../../../services/payments.service";
import { listPOPs, type ApiPopSummary } from "../../../services/users.service";
import { listDepartmentsActive } from "../../../services/departments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type LectureStatus = "upcoming" | "completed" | "cancelled";
type PaymentStatusUI = "completed" | "to-be-paid" | "confirmation-pending" | "cancelled";

interface LectureRow {
  id: string;
  name: string;
  popName: string;
  popId: string;
  date: string;
  department: string;
  attendees?: number;
  amount: number;
  status: LectureStatus;
  paymentStatus: PaymentStatusUI;
  paymentId?: string;
  subject?: string;
  subjectCode?: string;
}

function apiStatusToUi(s: string): LectureStatus {
  if (s === "COMPLETED") return "completed";
  if (s === "CANCELLED") return "cancelled";
  return "upcoming";
}

function paymentStatusToUi(s?: string): PaymentStatusUI {
  if (s === "COMPLETED") return "completed";
  if (s === "CONFIRMATION_PENDING") return "confirmation-pending";
  if (s === "CANCELLED") return "cancelled";
  return "to-be-paid";
}

function buildRows(lectures: ApiLecture[], payments: ApiPayment[]): LectureRow[] {
  const payByLecture = new Map<string, ApiPayment>();
  for (const p of payments) {
    payByLecture.set(String(p.lectureId), p);
  }
  return lectures.map((lec) => {
    const pay = payByLecture.get(String(lec._id));
    const st = apiStatusToUi(lec.status);
    return {
      id: lec._id,
      name: lec.lectureName || "—",
      popName: lec.popName || "—",
      popId: String(lec.popId),
      date:
        typeof lec.lectureDate === "string"
          ? lec.lectureDate
          : new Date(lec.lectureDate).toISOString(),
      department: lec.department || "—",
      attendees: lec.attendeesCount,
      amount: lec.amountPerSession ?? 0,
      status: st,
      paymentStatus: pay ? paymentStatusToUi(pay.paymentStatus) : "to-be-paid",
      paymentId: pay?._id,
      subject: lec.subject,
      subjectCode: lec.subjectCode,
    };
  });
}

const PAYMENT_MODES = ["UPI", "CASH", "BANK_TRANSFER", "CHEQUE", "OTHER"] as const;

export default function LecturesHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [selectedLecture, setSelectedLecture] = useState<LectureRow | null>(null);
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [popFilter, setPopFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");

  const [rows, setRows] = useState<LectureRow[]>([]);
  const [pops, setPops] = useState<ApiPopSummary[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingLecture, setEditingLecture] = useState<LectureRow | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    popId: "",
    date: new Date(),
    department: "",
    amount: "",
    attendees: "",
    subject: "",
    subjectCode: "",
  });
  const [popOpen, setPopOpen] = useState(false);
  const [deptOpen, setDeptOpen] = useState(false);

  const [markOpen, setMarkOpen] = useState(false);
  const [markTarget, setMarkTarget] = useState<LectureRow | null>(null);
  const [markMode, setMarkMode] = useState<string>("UPI");
  const [markRef, setMarkRef] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [lecRes, payRes, popList, deptList] = await Promise.all([
        listLectures({ limit: 100, sortOrder: "desc" }),
        listPayments({ limit: 100, sortOrder: "desc" }),
        listPOPs(),
        listDepartmentsActive(),
      ]);
      setPops(popList);
      setDepartments(deptList.map((d) => d.name));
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

  const openMarkPaid = (lec: LectureRow) => {
    if (!lec.paymentId) {
      toast.error("No payment record for this lecture yet.");
      return;
    }
    setMarkTarget(lec);
    setMarkMode("UPI");
    setMarkRef("");
    setMarkOpen(true);
  };

  const confirmMarkPaid = async () => {
    if (!markTarget?.paymentId) return;
    try {
      await markPaymentPaid(markTarget.paymentId, {
        paymentMode: markMode,
        transactionReference: markRef.trim() || undefined,
      });
      toast.success("Marked as paid — awaiting POP confirmation.");
      setMarkOpen(false);
      setMarkTarget(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not mark payment"));
    }
  };

  const handleEditClick = (lecture: LectureRow) => {
    setEditingLecture(lecture);
    setEditForm({
      name: lecture.name,
      popId: lecture.popId,
      date: new Date(lecture.date),
      department: lecture.department,
      amount: lecture.amount.toString(),
      attendees: lecture.attendees?.toString() || "",
      subject: lecture.subject || "",
      subjectCode: lecture.subjectCode || "",
    });
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingLecture) return;
    try {
      const attendeesCount =
        editForm.attendees.trim() === "" ? undefined : parseInt(editForm.attendees, 10);
      if (editForm.attendees.trim() !== "" && Number.isNaN(attendeesCount)) {
        toast.error("Invalid attendees count.");
        return;
      }
      await updateLecture(editingLecture.id, {
        lectureName: editForm.name,
        popId: editForm.popId,
        department: editForm.department,
        lectureDate: editForm.date.toISOString(),
        amountPerSession: parseFloat(editForm.amount),
        attendeesCount,
        subject: editForm.subject.trim() || undefined,
        subjectCode: editForm.subjectCode.trim() || undefined,
      });
      toast.success("Lecture updated.");
      setEditDialogOpen(false);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Update failed"));
    }
  };

  const filteredLectures = rows.filter((lecture) => {
    const matchesSearch =
      lecture.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lecture.popName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || lecture.status === statusFilter;
    const matchesPayment =
      paymentFilter === "all" || lecture.paymentStatus === paymentFilter;
    const matchesDate =
      !dateFilter || new Date(lecture.date).toDateString() === dateFilter.toDateString();
    const matchesPop = popFilter === "all" || lecture.popId === popFilter;
    const matchesDepartment =
      departmentFilter === "all" || lecture.department === departmentFilter;
    return (
      matchesSearch &&
      matchesStatus &&
      matchesPayment &&
      matchesDate &&
      matchesPop &&
      matchesDepartment
    );
  });

  const getStatusBadge = (status: LectureStatus) => {
    const variants = {
      upcoming: { label: "Upcoming", className: "bg-yellow-100 text-yellow-800" },
      completed: { label: "Completed", className: "bg-green-100 text-green-800" },
      cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800" },
    };
    const variant = variants[status];
    return (
      <Badge className={variant.className} variant="secondary">
        {variant.label}
      </Badge>
    );
  };

  const getPaymentBadge = (status: PaymentStatusUI) => {
    const variants = {
      completed: { label: "Payment Received", className: "bg-green-100 text-green-800" },
      "to-be-paid": { label: "To Be Paid", className: "bg-yellow-100 text-yellow-800" },
      "confirmation-pending": {
        label: "Confirmation Pending",
        className: "bg-blue-100 text-blue-800",
      },
      cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800" },
    };
    const variant = variants[status];
    return (
      <Badge className={variant.className} variant="secondary">
        {variant.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Lectures History</h1>
          <p className="text-gray-500 mt-1">View and manage all lectures</p>
        </div>
        <Link to="/coordinator/add-lecture">
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Lecture
          </Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search by lecture or POP name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Lecture Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger>
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Payment Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Payments</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="to-be-paid">To Be Paid</SelectItem>
                    <SelectItem value="confirmation-pending">Confirmation Pending</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <Popover>
                  <PopoverTrigger className="w-full">
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !dateFilter && "text-muted"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateFilter ? format(dateFilter, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0">
                    <Calendar
                      mode="single"
                      selected={dateFilter}
                      onSelect={setDateFilter}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                    />
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger className="w-full">
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        popFilter === "all" && "text-muted"
                      )}
                    >
                      <ChevronsUpDown className="mr-2 h-4 w-4" />
                      {popFilter === "all" ? (
                        <span>Pick a POP</span>
                      ) : (
                        pops.find((pop) => pop._id === popFilter)?.name
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0">
                    <Command>
                      <CommandInput placeholder="Search POP..." />
                      <CommandList>
                        <CommandEmpty>No POP found.</CommandEmpty>
                        <CommandGroup heading="POP">
                          {pops.map((pop) => (
                            <CommandItem
                              key={pop._id}
                              value={pop.name}
                              onSelect={() => setPopFilter(pop._id)}
                            >
                              {pop.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger>
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((department) => (
                      <SelectItem key={department} value={department}>
                        {department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                      <TableHead>Date</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Attendees</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLectures.map((lecture) => (
                      <TableRow key={lecture.id}>
                        <TableCell className="font-medium">{lecture.name}</TableCell>
                        <TableCell>{lecture.popName}</TableCell>
                        <TableCell>
                          {new Date(lecture.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </TableCell>
                        <TableCell>{lecture.department}</TableCell>
                        <TableCell>{lecture.attendees ?? "—"}</TableCell>
                        <TableCell>₹{lecture.amount.toLocaleString()}</TableCell>
                        <TableCell>{getStatusBadge(lecture.status)}</TableCell>
                        <TableCell>
                          {lecture.status === "completed" &&
                            getPaymentBadge(lecture.paymentStatus)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditClick(lecture)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedLecture(lecture)}
                                >
                                  <Eye className="w-4 h-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Lecture Details</DialogTitle>
                                </DialogHeader>
                                {selectedLecture && (
                                  <div className="space-y-4">
                                    <div>
                                      <p className="text-sm text-gray-500">Lecture Name</p>
                                      <p className="font-medium">{selectedLecture.name}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-500">POP</p>
                                      <p className="font-medium">{selectedLecture.popName}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-500">Department</p>
                                      <p className="font-medium">{selectedLecture.department}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-500">Amount</p>
                                      <p className="font-medium">
                                        ₹{selectedLecture.amount.toLocaleString()}
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </DialogContent>
                            </Dialog>
                            {lecture.status === "completed" &&
                              lecture.paymentStatus === "to-be-paid" && (
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() => openMarkPaid(lecture)}
                                >
                                  Mark Paid
                                </Button>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Dialog open={markOpen} onOpenChange={setMarkOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Mark payment as paid</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Payment mode</Label>
                  <Select value={markMode} onValueChange={setMarkMode}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_MODES.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m.replace("_", " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Transaction reference (optional)</Label>
                  <Input value={markRef} onChange={(e) => setMarkRef(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMarkOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" className="bg-green-600" onClick={confirmMarkPaid}>
                  Confirm
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Lecture</DialogTitle>
              </DialogHeader>
              {editingLecture && (
                <div className="space-y-4">
                  <div>
                    <Label>Lecture Name</Label>
                    <Input
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>POP</Label>
                    <Popover open={popOpen} onOpenChange={setPopOpen}>
                      <PopoverTrigger className="w-full">
                        <Button variant="outline" className="w-full justify-start">
                          <ChevronsUpDown className="mr-2 h-4 w-4" />
                          {pops.find((p) => p._id === editForm.popId)?.name || "Select POP"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput placeholder="Search..." />
                          <CommandList>
                            <CommandGroup>
                              {pops.map((pop) => (
                                <CommandItem
                                  key={pop._id}
                                  value={pop.name}
                                  onSelect={() => {
                                    setEditForm({ ...editForm, popId: pop._id });
                                    setPopOpen(false);
                                  }}
                                >
                                  {pop.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label>Department</Label>
                    <Popover open={deptOpen} onOpenChange={setDeptOpen}>
                      <PopoverTrigger className="w-full">
                        <Button variant="outline" className="w-full justify-start">
                          {editForm.department || "Select"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput placeholder="Search..." />
                          <CommandList>
                            <CommandGroup>
                              {departments.map((d) => (
                                <CommandItem
                                  key={d}
                                  value={d}
                                  onSelect={() => {
                                    setEditForm({ ...editForm, department: d });
                                    setDeptOpen(false);
                                  }}
                                >
                                  {d}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label>Date</Label>
                    <Popover>
                      <PopoverTrigger className="w-full">
                        <Button variant="outline" className="w-full justify-start">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {format(editForm.date, "PPP")}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Calendar
                          mode="single"
                          selected={editForm.date}
                          onSelect={(d) =>
                            d && setEditForm({ ...editForm, date: d })
                          }
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label>Amount</Label>
                    <Input
                      value={editForm.amount}
                      onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Subject</Label>
                    <Input
                      value={editForm.subject}
                      onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Subject Code</Label>
                    <Input
                      value={editForm.subjectCode}
                      onChange={(e) => setEditForm({ ...editForm, subjectCode: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Attendees</Label>
                    <Input
                      value={editForm.attendees}
                      onChange={(e) =>
                        setEditForm({ ...editForm, attendees: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  className="bg-green-600 hover:bg-green-700"
                  onClick={handleSaveEdit}
                >
                  Save
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
