import { useEffect, useState, useCallback } from "react";
import {
  BookOpen,
  DollarSign,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { useNavigate } from "react-router";
import { fetchPopDashboard } from "../../../services/dashboard.service";
import { listLectures, type ApiLecture } from "../../../services/lectures.service";
import { listPayments, type ApiPayment } from "../../../services/payments.service";
import { getApiErrorMessage } from "../../../lib/apiError";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";

function formatDate(iso: string) {
  try {
    return format(parseISO(iso), "dd/MM/yyyy");
  } catch {
    return iso;
  }
}

export default function POPDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<{
    completedLectures: number;
    totalEarned: number;
    amountReceived: number;
    pendingConfirmation: number;
  } | null>(null);
  const [pendingLectures, setPendingLectures] = useState<ApiLecture[]>([]);
  const [pendingPayments, setPendingPayments] = useState<ApiPayment[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, lecRes, payRes] = await Promise.all([
        fetchPopDashboard(),
        listLectures({
          status: "UPCOMING",
          isDraft: false,
          limit: 10,
          sortOrder: "asc",
          sortBy: "lectureDate",
        }),
        listPayments({
          paymentStatus: "CONFIRMATION_PENDING",
          limit: 10,
          sortOrder: "desc",
        }),
      ]);
      const m = dash.metrics;
      setMetrics({
        completedLectures: m.completedLectures ?? 0,
        totalEarned: m.totalEarned ?? 0,
        amountReceived: m.amountReceived ?? 0,
        pendingConfirmation: m.pendingConfirmation ?? 0,
      });
      setPendingLectures(lecRes.items.filter((l) => l.status === "UPCOMING" && !l.isDraft));
      setPendingPayments(payRes.items);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load dashboard"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats =
    metrics == null
      ? []
      : [
          {
            title: "Lectures completed",
            value: String(metrics.completedLectures),
            icon: BookOpen,
            bgColor: "bg-blue-50",
            iconColor: "text-blue-600",
          },
          {
            title: "Total earned (all payments)",
            value: `₹${metrics.totalEarned.toLocaleString("en-IN")}`,
            icon: DollarSign,
            bgColor: "bg-green-50",
            iconColor: "text-green-600",
          },
          {
            title: "Amount received",
            value: `₹${metrics.amountReceived.toLocaleString("en-IN")}`,
            icon: CheckCircle2,
            bgColor: "bg-emerald-50",
            iconColor: "text-emerald-600",
          },
          {
            title: "Pending confirmation",
            value: `₹${metrics.pendingConfirmation.toLocaleString("en-IN")}`,
            icon: Clock,
            bgColor: "bg-orange-50",
            iconColor: "text-orange-600",
          },
        ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Your lectures and payments</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">{stat.title}</p>
                        <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                      </div>
                      <div className={`${stat.bgColor} p-3 rounded-xl`}>
                        <Icon className={`w-6 h-6 ${stat.iconColor}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-l-4 border-l-yellow-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                    Lectures to complete
                  </CardTitle>
                  <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">
                    {pendingLectures.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {pendingLectures.length > 0 ? (
                  <div className="space-y-3">
                    {pendingLectures.map((lecture) => {
                      const raw =
                        typeof lecture.lectureDate === "string"
                          ? lecture.lectureDate
                          : new Date(lecture.lectureDate).toISOString();
                      return (
                        <div
                          key={lecture._id}
                          className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200"
                        >
                          <div>
                            <p className="font-medium text-gray-900">
                              {lecture.lectureName || "Untitled lecture"}
                            </p>
                            <p className="text-sm text-gray-500">
                              {formatDate(raw)} • ₹
                              {(lecture.amountPerSession ?? 0).toLocaleString("en-IN")}
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            className="bg-yellow-600 hover:bg-yellow-700"
                            onClick={() =>
                              navigate("/pop/lectures", {
                                state: { openCompleteLectureId: lecture._id },
                              })
                            }
                          >
                            Complete
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4">No upcoming lectures to complete</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-blue-600" />
                    Confirm payment received
                  </CardTitle>
                  <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                    {pendingPayments.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {pendingPayments.length > 0 ? (
                  <div className="space-y-3">
                    {pendingPayments.map((payment) => (
                      <div
                        key={payment._id}
                        className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200"
                      >
                        <div>
                          <p className="font-medium text-gray-900">
                            {payment.lectureName || "Lecture"}
                          </p>
                          <p className="text-sm text-gray-500">
                            ₹{payment.amount.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700"
                          onClick={() =>
                            navigate("/pop/payments", {
                              state: { openConfirmPaymentId: payment._id },
                            })
                          }
                        >
                          Confirm
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4">No payments awaiting confirmation</p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
