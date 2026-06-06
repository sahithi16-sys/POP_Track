import { useState, useEffect, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { toast } from "sonner";
import { cn } from "../../components/ui/utils";
import { listPOPs, type ApiPopSummary } from "../../../services/users.service";
import { listDepartmentsActive } from "../../../services/departments.service";
import { getSettingByKey } from "../../../services/settings.service";
import { createLecture } from "../../../services/lectures.service";
import { getApiErrorMessage } from "../../../lib/apiError";

const selectClassName = cn(
  "flex h-9 w-full min-w-0 rounded-md border border-input bg-input-background px-3 py-1 text-sm",
  "text-foreground shadow-sm outline-none transition-[color,box-shadow]",
  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
  "disabled:cursor-not-allowed disabled:opacity-50"
);

export default function AddLecture() {
  const navigate = useNavigate();
  /** yyyy-MM-dd for `<input type="date" />` */
  const [dateStr, setDateStr] = useState("");
  const [lectureName, setLectureName] = useState("");
  const [subject, setSubject] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [selectedPOP, setSelectedPOP] = useState("");
  const [amount, setAmount] = useState("10000");
  const [department, setDepartment] = useState("");
  const [pops, setPops] = useState<ApiPopSummary[]>([]);
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingMeta(true);
      try {
        const [popList, deptList, setting] = await Promise.all([
          listPOPs(),
          listDepartmentsActive(),
          getSettingByKey("DEFAULT_AMOUNT_PER_SESSION"),
        ]);
        if (cancelled) return;
        setPops(popList);
        setDepartments(deptList.map((d) => ({ _id: d._id, name: d.name })));
        const v = setting?.value;
        if (typeof v === "number") setAmount(String(v));
        else if (typeof v === "string" && v.trim() !== "") setAmount(v);
      } catch (e) {
        if (!cancelled) toast.error(getApiErrorMessage(e, "Failed to load form data"));
      } finally {
        if (!cancelled) setLoadingMeta(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (isDraft: boolean) => {
    if (!dateStr) {
      toast.error("Please pick a lecture date.");
      return;
    }
    if (!selectedPOP) {
      toast.error("Please select a POP.");
      return;
    }
    if (!department) {
      toast.error("Please select a department.");
      return;
    }
    const amountNum = Number(amount);
    if (Number.isNaN(amountNum) || amountNum < 0) {
      toast.error("Invalid amount.");
      return;
    }

    const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
    if ([y, m, d].some((n) => Number.isNaN(n))) {
      toast.error("Invalid date.");
      return;
    }
    const lectureDateIso = new Date(Date.UTC(y, m - 1, d, 10, 0, 0, 0));

    setSubmitting(true);
    try {
      await createLecture({
        lectureName: lectureName.trim() || undefined,
        popId: selectedPOP,
        department,
        lectureDate: lectureDateIso.toISOString(),
        amountPerSession: amountNum,
        isDraft,
        subject: subject.trim() || undefined,
        subjectCode: subjectCode.trim() || undefined,
      });
      toast.success(isDraft ? "Draft saved." : "Lecture scheduled.");
      navigate("/coordinator/lectures");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save lecture"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(false);
  };

  const handleSaveDraft = () => submit(true);

  const handleDelete = () => {
    setDateStr("");
    setLectureName("");
    setSubject("");
    setSubjectCode("");
    setSelectedPOP("");
    setAmount("10000");
    setDepartment("");
    toast.info("Form cleared");
  };

  return (
    <div className="space-y-6 max-w-3xl relative z-10">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Add Lecture</h1>
        <p className="text-gray-500 mt-1">Schedule a new lecture session</p>
      </div>

      {loadingMeta ? (
        <p className="text-gray-500">Loading departments and POPs…</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Lecture Details</CardTitle>
          </CardHeader>
          <CardContent>
            {pops.length === 0 && (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3 mb-4">
                No active POP users found. Create POP users first, or check your API connection.
              </p>
            )}
            {departments.length === 0 && (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3 mb-4">
                No departments in the system. Add departments in the backend / database so you can
                schedule lectures.
              </p>
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="lectureDate">Lecture Date *</Label>
                <Input
                  id="lectureDate"
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="w-full max-w-md"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lectureName">Lecture Name (optional)</Label>
                <Input
                  id="lectureName"
                  placeholder="e.g., Machine Learning Fundamentals"
                  value={lectureName}
                  onChange={(e) => setLectureName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder="e.g., Data Structures"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subjectCode">Subject Code</Label>
                <Input
                  id="subjectCode"
                  placeholder="e.g., CS101"
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="popId">POP *</Label>
                <select
                  id="popId"
                  required
                  value={selectedPOP}
                  onChange={(e) => setSelectedPOP(e.target.value)}
                  className={selectClassName}
                >
                  <option value="">Select a POP…</option>
                  {pops.map((pop) => (
                    <option key={pop._id} value={pop._id}>
                      {pop.name} ({pop.popId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department *</Label>
                <select
                  id="department"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={selectClassName}
                >
                  <option value="">Select a department…</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount per Session (₹) *</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="10000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  disabled={submitting}
                >
                  Add Lecture
                </Button>
                <Button type="button" variant="destructive" onClick={handleDelete}>
                  <Trash2 className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Clear</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
