import { useEffect, useState } from "react";
import type { User } from "oidc-client-ts";
import { userManager } from "./auth/oidc";
import { DashboardPage } from "./pages/DashboardPage";
import { CallbackPage } from "./pages/CallbackPage";
import { Spinner } from "./components/Spinner";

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

  useEffect(() => {
    if (user === null) userManager.signinRedirect();
  }, [user]);

  if (isCallback) return <CallbackPage />;

  if (user === undefined || user === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 gap-4">
        <Spinner className="w-10 h-10 text-blue-400" />
        <p className="text-slate-400 text-sm">
          {user === null ? "Redirecting to login…" : "Loading…"}
        </p>
      </div>
    );
  }

  return <DashboardPage user={user} />;
}
