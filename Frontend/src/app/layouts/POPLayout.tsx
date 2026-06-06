import { Outlet, Link, useLocation, useNavigate } from "react-router";
import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  BookOpen,
  DollarSign,
  FileText,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { toast } from "sonner";
import { clearSession, getAccessToken, getAuthUser } from "../../lib/authStorage";
import { logout as logoutApi } from "../../services/auth.service";
import {
  getMyProfileImageDataUrl,
  PROFILE_IMAGE_CHANGED_EVENT,
} from "../../services/profile.service";

const navigation = [
  { name: "Dashboard", href: "/pop", icon: LayoutDashboard },
  { name: "Lecture History", href: "/pop/lectures", icon: BookOpen },
  { name: "Payment History", href: "/pop/payments", icon: DollarSign },
  { name: "Summary Sheet", href: "/pop/summary-sheet", icon: FileText },
];

export default function POPLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userName, setUserName] = useState("Professor");
  /** Data URL from GET /profile/image (JSON body), not a bare URL */
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);

  const redirectIfUnauthorized = useCallback(() => {
    const token = getAccessToken();
    const user = getAuthUser();
    if (!token || !user) {
      clearSession();
      navigate("/", { replace: true });
      return false;
    }
    if (user.role !== "POP") {
      toast.error("You do not have access to the POP portal.");
      navigate("/", { replace: true });
      return false;
    }
    return true;
  }, [navigate]);

  useEffect(() => {
    if (!redirectIfUnauthorized()) return;
    const user = getAuthUser();
    setUserName(user?.name || "Professor");
  }, [location.pathname, redirectIfUnauthorized]);

  useEffect(() => {
    if (!redirectIfUnauthorized()) return;
    let cancelled = false;
    (async () => {
      const url = await getMyProfileImageDataUrl();
      if (!cancelled) setAvatarSrc(url);
    })();
    return () => {
      cancelled = true;
    };
  }, [location.pathname, redirectIfUnauthorized]);

  useEffect(() => {
    const refresh = () => {
      getMyProfileImageDataUrl().then(setAvatarSrc);
    };
    window.addEventListener(PROFILE_IMAGE_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(PROFILE_IMAGE_CHANGED_EVENT, refresh);
  }, []);

  const handleLogout = async () => {
    await logoutApi();
    clearSession();
    toast.success("Logged out successfully!");
    navigate("/");
  };

  const handleViewProfile = () => {
    navigate("/pop/profile");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 fixed top-0 left-0 right-0 z-50 h-16">
        <div className="h-full px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-semibold text-gray-900">POPTrack</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 hidden sm:block">{userName}</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={avatarSrc ?? undefined} alt={userName} />
                    <AvatarFallback className="bg-blue-100 text-blue-600">
                      {userName.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleViewProfile}>
                  <User className="mr-2 h-4 w-4" />
                  View Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex pt-16">
        <aside
          className={`fixed left-0 top-16 bottom-0 bg-white border-r border-gray-200 transition-all duration-300 ${
            sidebarOpen ? "w-64" : "w-16"
          }`}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="absolute -right-3 top-6 bg-white border border-gray-200 rounded-full p-1 hover:bg-gray-50"
          >
            {sidebarOpen ? (
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-600" />
            )}
          </button>

          <nav className="p-4 space-y-2">
            {navigation.map((item) => {
              const isActive =
                location.pathname === item.href ||
                (item.href !== "/pop" && location.pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link key={item.name} to={item.href}>
                  <div
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-600"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {sidebarOpen && (
                      <span className="text-sm font-medium">{item.name}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main
          className={`flex-1 transition-all duration-300 ${
            sidebarOpen ? "ml-64" : "ml-16"
          }`}
        >
          <div className="p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
