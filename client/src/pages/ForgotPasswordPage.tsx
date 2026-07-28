import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { api } from "@/services/api";
import { cn } from "@/utils/cn";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setDevToken(null);
    try {
      const res = await api.forgotPassword(email);
      setSuccess(true);
      toast.success(res.message || "Reset link sent");
      
      // For local testing purposes only
      if (res.devResetToken) {
        setDevToken(res.devResetToken);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Reset your password</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        {success ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <h3 className="text-sm font-medium text-emerald-800 dark:text-emerald-400">Check your email</h3>
            <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-500">
              If an account exists for {email}, we have sent password reset instructions.
            </p>
            {devToken && (
              <div className="mt-4 rounded bg-white p-3 dark:bg-slate-900">
                <p className="mb-2 text-xs font-semibold text-slate-500">Local Testing Token:</p>
                <code className="block break-all text-xs text-slate-700 dark:text-slate-300">
                  {devToken}
                </code>
                <Link
                  to={`/reset-password?token=${devToken}`}
                  className="mt-2 inline-block text-xs font-medium text-emerald-600 hover:underline"
                >
                  Click here to reset password
                </Link>
              </div>
            )}
            <Link
              to="/login"
              className="mt-4 block text-center text-sm font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
              {loading ? "Sending..." : "Send reset link"}
            </motion.button>
            <p className="text-center text-sm text-slate-500 dark:text-slate-400">
              Remember your password?{" "}
              <Link to="/login" className="font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
