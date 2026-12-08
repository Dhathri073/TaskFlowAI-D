import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await register(email, password, fullName);
      toast("success", "Welcome to TaskFlow AI!");
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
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

        <div className="space-y-6">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-white">
              Start your<br />productivity journey
            </h1>
            <p className="mt-4 text-lg text-indigo-200">
              Join TaskFlow AI and let your personal agent handle scheduling, reminders, and planning.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-6 backdrop-blur-sm">
            <p className="text-sm text-indigo-100 leading-relaxed">
              "TaskFlow AI reduced the time I spend planning my week from 2 hours
              to under 10 minutes. The AI understands my priorities and schedules
              tasks without me lifting a finger."
            </p>
            <p className="mt-3 text-xs text-indigo-300">— Beta tester</p>
          </div>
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
          <h1 className="text-2xl font-bold">Create your account</h1>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight">Create account</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Free to use — no credit card required
            </p>
          </div>

          <div className="card p-7">
            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-lg border-l-4 border-l-red-500 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4" noValidate>
              <label className="block text-sm font-medium">
                Full name
                <input
                  className="input mt-1.5"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  placeholder="Your name"
                />
              </label>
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
                <input
                  type="password"
                  className="input mt-1.5"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="Min 8 characters"
                />
              </label>
              <label className="block text-sm font-medium">
                Confirm password
                <input
                  type="password"
                  className="input mt-1.5"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="Repeat password"
                />
              </label>
              <button
                type="submit"
                className="btn-primary w-full py-2.5"
                disabled={loading}
              >
                {loading ? "Creating account…" : "Create account"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Already registered?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
