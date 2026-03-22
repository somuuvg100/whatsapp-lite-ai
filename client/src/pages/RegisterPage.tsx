import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { api } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/utils/cn";

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { token, user } = await api.register({ name, email, password });
      setSession(token, user);
      toast.success("Account created");
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Create account</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Start messaging in seconds</p>
        </div>
        <div className="space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Display name</span>
            <input
              type="text"
              autoComplete="name"
              required
              minLength={1}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={cn(
                "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none",
                "ring-emerald-500/0 transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15",
                "dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              )}
            />
          </label>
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
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Password (min 8)</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          {loading ? "Creating…" : "Create account"}
        </motion.button>
        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
