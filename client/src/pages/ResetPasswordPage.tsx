import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { api } from "@/services/api";
import { cn } from "@/utils/cn";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      toast.error("Invalid or missing reset token");
      navigate("/login", { replace: true });
    }
  }, [token, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetPassword(token, password);
      toast.success(res.message || "Password successfully reset");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setLoading(false);
    }
  }

  if (!token) return null;

  return (
    <AuthLayout>
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Choose a new password</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Enter your new password below</p>
        </div>
        <div className="space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">New Password</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={cn(
                "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none",
                "ring-emerald-500/0 transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15",
                "dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              )}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Confirm Password</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={cn(
                "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none",
                "ring-emerald-500/0 transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15",
                "dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              )}
            />
          </label>
        </div>
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-500 disabled:opacity-60"
        >
          {loading ? "Resetting..." : "Reset Password"}
        </motion.button>
        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          <Link to="/login" className="font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
