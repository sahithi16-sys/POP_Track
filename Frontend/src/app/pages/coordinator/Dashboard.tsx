import { useEffect, useState } from "react";
import { Users, DollarSign, CheckCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { fetchCoordinatorDashboard } from "../../../services/dashboard.service";
import { getApiErrorMessage } from "../../../lib/apiError";
import { toast } from "sonner";

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

export default function CoordinatorDashboard() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<{
    activePOPs: number;
    pendingPayments: number;
    completedPayments: number;
    totalPayments: number;
    completedLectures: number;
    totalLectures: number;
  } | null>(null);
  const [deptChart, setDeptChart] = useState<{ month: string; lectures: number }[]>([]);
  const [pieData, setPieData] = useState<{ name: string; value: number; color: string }[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const dash = await fetchCoordinatorDashboard();
        if (cancelled) return;
        const m = dash.metrics;
        setMetrics({
          activePOPs: m.activePOPs,
          pendingPayments: m.pendingPayments,
          completedPayments: m.completedPayments,
          totalPayments: m.totalPayments,
          completedLectures: m.completedLectures,
          totalLectures: m.totalLectures,
        });

        const trends = Array.isArray(dash.monthlyTrends) ? dash.monthlyTrends : [];
        if (trends.length > 0) {
          setDeptChart(
            trends.slice(0, 6).map((t: { month?: string; lectureCount?: number }, i: number) => ({
              month: t.month ?? MONTH_LABELS[i] ?? String(i + 1),
              lectures: Number(t.lectureCount) || 0,
            }))
          );
        } else if (dash.departmentWiseStats?.length) {
          setDeptChart(
            dash.departmentWiseStats.slice(0, 6).map((d) => ({
              month: d.department.length > 8 ? `${d.department.slice(0, 8)}…` : d.department,
              lectures: d.lectureCount,
            }))
          );
        } else {
          setDeptChart([]);
        }

        const completedAmt = m.completedPayments || 0;
        const pendingAmt = m.pendingPayments || 0;
        setPieData(
          pendingAmt + completedAmt > 0
            ? [
                { name: "Completed (₹)", value: completedAmt, color: "#22c55e" },
                { name: "Pending (₹)", value: pendingAmt, color: "#eab308" },
              ]
            : [
                { name: "Completed (₹)", value: 0, color: "#22c55e" },
                { name: "Pending (₹)", value: 1, color: "#e5e7eb" },
              ]
        );
      } catch (e) {
        if (!cancelled) toast.error(getApiErrorMessage(e, "Failed to load dashboard"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const statsData =
    metrics == null
      ? []
      : [
          {
            title: "Active POPs",
            value: String(metrics.activePOPs),
            icon: Users,
            color: "text-blue-600",
            bgColor: "bg-blue-50",
          },
          {
            title: "Pending payment amount",
            value: `₹${metrics.pendingPayments.toLocaleString("en-IN")}`,
            icon: DollarSign,
            color: "text-purple-600",
            bgColor: "bg-purple-50",
          },
          {
            title: "Completed lectures",
            value: String(metrics.completedLectures),
            icon: CheckCircle,
            color: "text-green-600",
            bgColor: "bg-green-50",
          },
          {
            title: "Total lectures",
            value: String(metrics.totalLectures),
            icon: Clock,
            color: "text-yellow-600",
            bgColor: "bg-yellow-50",
          },
        ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, here&apos;s your overview</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading dashboard…</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {statsData.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.title}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                      </div>
                      <div className={`${stat.bgColor} p-3 rounded-lg`}>
                        <Icon className={`w-6 h-6 ${stat.color}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>
                  {deptChart.length && deptChart[0].month.length <= 4
                    ? "Lectures per department (snapshot)"
                    : "Lectures / distribution"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {deptChart.length === 0 ? (
                  <p className="text-sm text-gray-500 py-8 text-center">
                    No trend data yet. Data will appear as lectures are scheduled.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={deptChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5" />
                      <XAxis dataKey="month" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#fff",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="lectures" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment overview (amounts)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
