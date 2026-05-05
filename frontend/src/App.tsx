import { useEffect, useState } from "react";
import type { User } from "oidc-client-ts";
import { userManager } from "./auth/oidc";
import { DashboardPage } from "./pages/DashboardPage";
import { CallbackPage } from "./pages/CallbackPage";

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  const isCallback = window.location.pathname === "/callback";

  useEffect(() => {
    if (isCallback) return;
    userManager.getUser().then((u) => {
      if (u && !u.expired) {
        setUser(u);
      } else {
        setUser(null);
      }
    });

    const onUserLoaded = (u: User) => setUser(u);
    userManager.events.addUserLoaded(onUserLoaded);
    return () => userManager.events.removeUserLoaded(onUserLoaded);
  }, [isCallback]);

  if (isCallback) return <CallbackPage />;

  if (user === undefined) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <p>Loading…</p>
      </div>
    );
  }

  useEffect(() => {
    if (user === null) userManager.signinRedirect();
  }, [user]);

  if (user === null) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <p>Redirecting to login…</p>
      </div>
    );
  }

  return <DashboardPage user={user} />;
}
