import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { GraduationCap, Mail, Lock, Info } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Alert, AlertDescription } from "../components/ui/alert";
import { toast } from "sonner";
import { login as loginApi } from "../../services/auth.service";
import { setSession } from "../../lib/authStorage";
import { getApiErrorMessage } from "../../lib/apiError";

export default function LoginPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await loginApi({ identifier: identifier.trim(), password });
      setSession(
        { accessToken: data.token, refreshToken: data.refreshToken },
        data.user
      );
      toast.success(data.user.name ? `Welcome, ${data.user.name}!` : "Welcome!");

      const role = data.user.role;
      if (role === "COORDINATOR") navigate("/coordinator");
      else if (role === "HOD") navigate("/hod");
      else if (role === "POP") navigate("/pop");
      else {
        toast.error("Unknown role from server.");
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Login failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center z-0"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1631599143424-5bc234fbebf1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1bml2ZXJzaXR5JTIwY2FtcHVzJTIwYnVpbGRpbmd8ZW58MXx8fHwxNzczODU1Mzg0fDA&ixlib=rb-4.1.0&q=80&w=1080')`,
        }}
      >
        <div className="absolute inset-0 bg-white/40 backdrop-blur-sm"></div>
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <Alert className="mb-4 bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-sm text-blue-900">
            <div className="font-semibold mb-2">API login (seed users)</div>
            <div className="space-y-1 text-xs">
              <div>
                <span className="font-medium">Coordinator:</span> coordinator@vnrvjiet.in /
                coordinator123
              </div>
              <div>
                <span className="font-medium">POP:</span> POP001 or pop001@vnrvjiet.in / pop123
              </div>
              <div>
                <span className="font-medium">HOD:</span> hod.cse@vnrvjiet.in / YFP4CN#C6xG%
              </div>
              {/* <p className="text-[11px] mt-2 text-blue-800">
                Set <code className="bg-blue-100 px-1 rounded">VITE_API_URL</code> in{" "}
                <code className="bg-blue-100 px-1 rounded">.env</code> (e.g.{" "}
                http://localhost:5055/api/v1).
              </p> */}
            </div>
          </AlertDescription>
        </Alert>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mb-4">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">POPTrack</h1>
            <p className="text-sm text-gray-500">Professor of Practice Management System</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="identifier">Email / Employee ID / POP ID</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="identifier"
                  type="text"
                  placeholder="Enter your ID or Email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="pl-10"
                  required
                  autoComplete="username"
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                  autoComplete="current-password"
                  disabled={submitting}
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={submitting}
            >
              {submitting ? "Signing in…" : "Login"}
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">or</span>
              </div>
            </div>

            <Button type="button" variant="outline" className="w-full" disabled title="Not connected">
              Login with Google (not available)
            </Button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-8">
            VNRVJIET - Professor of Practice Management
          </p>
        </div>
      </div>
    </div>
  );
}
