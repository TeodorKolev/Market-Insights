import { useEffect } from "react";
import { userManager } from "../auth/oidc";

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
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
      <p>Completing sign-in…</p>
    </div>
  );
}
