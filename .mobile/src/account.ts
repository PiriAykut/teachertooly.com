// Signing in with e-mail and password, or Google. The board remote works without an account;
// connecting to a board needs one. With one, the phone joins the account's board by itself (the server does that on pair/info). Only the site's token, name and
// address are kept, in the app's private storage (backups are off in app.config).
export type Account = { token: string; email: string; name: string | null };

type Google = {
  configure(options: { webClientId: string }): void;
  hasPlayServices(options?: object): Promise<boolean>;
  signIn(): Promise<{ type: string; data: { idToken: string | null } | null }>;
  signOut(): Promise<unknown>;
};

type Options = {
  api: <T>(path: string, body: Record<string, unknown>) => Promise<T>;
  store: { get(key: string): string | null; set(key: string, value: string | null): void };
  google: () => Google;
};

export function createAccount({ api, store, google }: Options) {
  let account: Account | null = JSON.parse(store.get("account") ?? "null");
  let version = 0;
  const listeners = new Set<() => void>();
  type Session = { token: string; user: { email: string; name: string | null } };
  const keep = (next: Account | null) => {
    account = next;
    store.set("account", next ? JSON.stringify(next) : null);
    version += 1;
    listeners.forEach((l) => l());
  };

  const forget = async () => {
    try {
      await google().signOut();
    } catch {
      // Nothing to forget.
    }
    keep(null);
  };

  return {
    get: () => account,
    version: () => version,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Fails with { error: "wrong_login" } for a wrong address or password. */
    async signInWithPassword(email: string, password: string) {
      const data = await api<Session>("/auth/login", { email: email.trim(), password, device: "Android" });
      keep({ token: data.token, email: data.user.email, name: data.user.name });
    },
    /** false when the teacher closes Google's window. */
    async signIn(locale: string): Promise<boolean> {
      const { client_id } = await api<{ client_id: string }>("/auth/google_client", {});
      if (!client_id) throw { error: "google_off" };
      const sdk = google();
      sdk.configure({ webClientId: client_id });
      await sdk.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const answer = await sdk.signIn();
      if (answer.type !== "success") return false;
      if (!answer.data?.idToken) throw { error: "google_failed" };
      const data = await api<Session>("/auth/google", {
        credential: answer.data.idToken, locale, device: "Android",
      });
      keep({ token: data.token, email: data.user.email, name: data.user.name });
      return true;
    },
    /** The site no longer knows this session: sign out here only. */
    ended: forget,
    /** Signs out on this phone even without a connection. */
    async signOut() {
      await api("/authprivate/logout", {}).catch(() => {});
      await forget();
    },
    /** Deletes the account on the site; stays signed in when that cannot be done. */
    async remove() {
      await api("/profile/delete", {});
      await forget();
    },
  };
}
