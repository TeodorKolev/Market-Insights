import { UserManager, WebStorageStateStore } from "oidc-client-ts";

const issuer = import.meta.env.VITE_KEYCLOAK_ISSUER as string;
const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID as string;
const redirectUri = `${window.location.origin}/callback`;

export const userManager = new UserManager({
  authority: issuer,
  client_id: clientId,
  redirect_uri: redirectUri,
  post_logout_redirect_uri: window.location.origin,
  response_type: "code",
  scope: "openid profile email",
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  automaticSilentRenew: true,
  accessTokenExpiringNotificationTimeInSeconds: 60,
});

export async function getAccessToken(): Promise<string | null> {
  const user = await userManager.getUser();
  if (!user || user.expired) return null;
  return user.access_token;
}
