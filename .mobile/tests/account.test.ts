import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccount } from "../src/account.ts";
import { createApi } from "../src/sync/api.ts";

const memory = () => {
  const data = new Map<string, string>();
  return {
    get: (key: string) => data.get(key) ?? null,
    set: (key: string, value: string | null) => void (value === null ? data.delete(key) : data.set(key, value)),
  };
};

const sdk = (answer: any = { type: "success", data: { idToken: "jwt" } }) => {
  const seen: string[] = [];
  return {
    seen,
    google: () => ({
      configure: ({ webClientId }: { webClientId: string }) => void seen.push(webClientId),
      hasPlayServices: async () => true,
      signIn: async () => answer,
      signOut: async () => seen.push("out"),
    }),
  };
};

const server = (calls: [string, any][]) => async <T>(path: string, body: any) => {
  calls.push([path, body]);
  if (path === "/auth/google_client") return { client_id: "web-client" } as T;
  if (path === "/auth/google") return { token: "t1", user: { email: "a@example.com", name: "Ada" } } as T;
  return null as T;
};

test("signs in with Google's ID token, keeps the account and forgets it on sign-out", async () => {
  const calls: [string, any][] = [];
  const store = memory();
  const { google, seen } = sdk();
  const account = createAccount({ api: server(calls), store, google });
  assert.equal(await account.signIn("tr"), true);
  assert.deepEqual(seen, ["web-client"]);
  assert.deepEqual(calls[1], ["/auth/google", { credential: "jwt", locale: "tr", device: "Android" }]);
  assert.equal(createAccount({ api: server(calls), store, google }).get()?.token, "t1");
  await account.signOut();
  assert.equal(account.get(), null);
  assert.equal(store.get("account"), null);
});

test("closing Google's window changes nothing", async () => {
  const calls: [string, any][] = [];
  const account = createAccount({ api: server(calls), store: memory(), google: sdk({ type: "cancelled", data: null }).google });
  assert.equal(await account.signIn("en"), false);
  assert.equal(account.get(), null);
  assert.equal(calls.length, 1);
});

test("sign-out works without a connection", async () => {
  const store = memory();
  store.set("account", JSON.stringify({ token: "t", email: "a@example.com", name: null }));
  const account = createAccount({ api: async () => { throw { error: "offline" }; }, store, google: sdk().google });
  await account.signOut();
  assert.equal(account.get(), null);
});

test("calls carry the token only when signed in", async () => {
  const headers: any[] = [];
  const request = (async (_: string, init: any) => {
    headers.push(init.headers);
    return { ok: true, status: 200, json: async () => ({ status: true, data: null }) };
  }) as unknown as typeof fetch;
  let token: string | undefined;
  const api = createApi("https://x.test", request, 1000, () => token);
  await api("/pair/info", {});
  token = "abc";
  await api("/pair/info", {});
  assert.equal(headers[0].Authorization, undefined);
  assert.equal(headers[1].Authorization, "Bearer abc");
});

test("deleting the account forgets it only when the site has done it", async () => {
  const store = memory();
  store.set("account", JSON.stringify({ token: "t", email: "a@example.com", name: null }));
  const calls: string[] = [];
  let offline = true;
  const api = async <T>(path: string) => {
    if (offline) throw { error: "offline" };
    calls.push(path);
    return null as T;
  };
  const account = createAccount({ api, store, google: sdk().google });
  await assert.rejects(account.remove());
  assert.equal(account.get()?.token, "t");
  offline = false;
  await account.remove();
  assert.deepEqual(calls, ["/profile/delete"]);
  assert.equal(account.get(), null);
});
