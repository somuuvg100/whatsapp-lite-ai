import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { isTokenExpired } from "@/utils/jwt";

/**
 * Clears expired JWT sessions after hydration and redirects to login.
 */
export function AuthSession() {
  const token = useAuthStore((s) => s.token);
  const clearSession = useAuthStore((s) => s.clearSession);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    if (!isTokenExpired(token)) return;
    clearSession();
    navigate("/login", { replace: true });
  }, [token, clearSession, navigate]);

  return null;
}
