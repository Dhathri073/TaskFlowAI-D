import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Sparkles, Zap, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const FEATURES = [
  "AI-powered daily planner that fits tasks around your schedule",
  "Natural language task creation and smart prioritisation",
  "Email drafting with one-click Gmail delivery",
  "Long-term memory — the agent learns your preferences",
];

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("demo@taskflow.ai");
  const [password, setPassword] = useState("Demo1234!");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left — gradient hero */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{ background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 60%, #6366f1 100%)" }}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white">TaskFlow AI</span>
        </div>

        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-white">
              Your autonomous<br />productivity agent
            </h1>
            <p className="mt-4 text-lg text-indigo-200">
              Plan smarter, stay on top of deadlines, and let AI handle the scheduling.
            </p>
          </div>

          <ul className="space-y-3">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-200" />
                <span className="text-sm text-indigo-100">{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-indigo-300 text-xs">
          <Sparkles className="h-4 w-4" />
          Powered by LangGraph + Gemini Flash
        </div>
      </div>

      {/* Right — form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        {/* Mobile logo */}
        <div className="mb-8 flex flex-col items-center gap-3 text-center lg:hidden">
          <div
            className="rounded-2xl p-3 shadow-glow-sm"
            style={{ background: "linear-gradient(135deg, #6366f1, #818cf8)" }}
          >
            <Zap className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">TaskFlow AI</h1>
            <p className="text-sm text-muted-foreground">Autonomous Personal Productivity Agent</p>
          </div>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to your account to continue
            </p>
          </div>

          <div className="card p-7">
            <form onSubmit={submit} className="space-y-5" noValidate>
              <label className="block text-sm font-medium">
                Email address
                <input
                  type="email"
                  className="input mt-1.5"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </label>

              <label className="block text-sm font-medium">
                Password
                <div className="relative mt-1.5">
                  <input
                    type={showPass ? "text" : "password"}
                    className="input pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowPass((s) => !s)}
                    tabIndex={-1}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                className="btn-primary w-full py-2.5"
                disabled={loading}
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>

            <div className="mt-5 rounded-lg border border-dashed bg-muted/40 p-3 text-xs text-muted-foreground">
              <strong>Demo credentials:</strong>
              <span className="ml-1">demo@taskflow.ai / Demo1234!</span>
            </div>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              No account?{" "}
              <Link to="/register" className="font-medium text-primary hover:underline">
                Create one for free
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
