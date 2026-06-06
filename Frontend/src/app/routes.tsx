import { createBrowserRouter } from "react-router";
import LoginPage from "./pages/LoginPage";
import CoordinatorLayout from "./layouts/CoordinatorLayout";
import CoordinatorDashboard from "./pages/coordinator/Dashboard";
import AddLecture from "./pages/coordinator/AddLecture";
import LecturesHistory from "./pages/coordinator/LecturesHistory";
import PaymentHistory from "./pages/coordinator/PaymentHistory";
import POPOverview from "./pages/coordinator/POPOverview";
import ProfilePage from "./pages/coordinator/ProfilePage";
import UserManagement from "./pages/coordinator/UserManagement";
import Reports from "./pages/coordinator/Reports";

// HOD imports
import HODLayout from "./layouts/HODLayout";
import HODDashboard from "./pages/hod/HODDashboard";
import HODPOPOverview from "./pages/hod/HODPOPOverview";
import HODLectureHistory from "./pages/hod/HODLectureHistory";
import HODPaymentHistory from "./pages/hod/HODPaymentHistory";
import HODProfile from "./pages/hod/HODProfile";

// POP imports
import POPLayout from "./layouts/POPLayout";
import POPDashboard from "./pages/pop/POPDashboard";
import POPLectureHistory from "./pages/pop/POPLectureHistory";
import POPPaymentHistory from "./pages/pop/POPPaymentHistory";
import POPProfile from "./pages/pop/POPProfile";
import POPSummarySheet from "./pages/pop/POPSummarySheet";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LoginPage,
  },
  {
    path: "/coordinator",
    Component: CoordinatorLayout,
    children: [
      { index: true, Component: CoordinatorDashboard },
      { path: "add-lecture", Component: AddLecture },
      { path: "lectures", Component: LecturesHistory },
      { path: "payments", Component: PaymentHistory },
      { path: "pops", Component: POPOverview },
      { path: "reports", Component: Reports },
      { path: "profile", Component: ProfilePage },
      { path: "users", Component: UserManagement },
    ],
  },
  {
    path: "/hod",
    Component: HODLayout,
    children: [
      { index: true, Component: HODDashboard },
      { path: "pops", Component: HODPOPOverview },
      { path: "lectures", Component: HODLectureHistory },
      { path: "payments", Component: HODPaymentHistory },
      { path: "profile", Component: HODProfile },
    ],
  },
  {
    path: "/pop",
    Component: POPLayout,
    children: [
      { index: true, Component: POPDashboard },
      { path: "lectures", Component: POPLectureHistory },
      { path: "payments", Component: POPPaymentHistory },
      { path: "summary-sheet", Component: POPSummarySheet },
      { path: "profile", Component: POPProfile },
    ],
  },
]);
