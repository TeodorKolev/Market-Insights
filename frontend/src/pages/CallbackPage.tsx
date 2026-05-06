import { useEffect } from "react";
import { userManager } from "../auth/oidc";
import { Spinner } from "../components/Spinner";

export function CallbackPage() {
  useEffect(() => {
    userManager
      .signinRedirectCallback()
      .then(() => {
        window.location.replace("/");
      })
      .catch((err) => {
        console.error("OIDC callback error:", err);
        window.location.replace("/");
      });
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 gap-4">
      <Spinner className="w-10 h-10 text-blue-400" />
      <p className="text-slate-400 text-sm">Completing sign-in…</p>
    </div>
  );
}
