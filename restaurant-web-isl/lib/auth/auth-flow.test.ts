import test from "node:test";
import assert from "node:assert/strict";

const storage = new Map<string, string>();
const locationState = {
  pathname: "/dashboard",
  href: "https://restaurant.dharfar.com/dashboard",
};

const fakeWindow = {
  location: {
    get pathname() {
      return locationState.pathname;
    },
    set pathname(value: string) {
      locationState.pathname = value;
    },
    get href() {
      return locationState.href;
    },
    set href(value: string) {
      locationState.href = value;
    },
  },
  localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
  },
};

Object.assign(globalThis, {
  window: fakeWindow,
  localStorage: fakeWindow.localStorage,
});

type FetchHandler = (url: string, init?: RequestInit) => Promise<Response> | Response;
let currentFetchHandler: FetchHandler = async () => new Response("{}", { status: 200 });

globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  return Promise.resolve(currentFetchHandler(url, init));
};

const { api, ApiError } = await import("../api/client");
const { useAuthStore } = await import("../stores/auth-store");
const { getDefaultRouteForRole } = await import("./role-routes");

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function resetState(pathname = "/dashboard") {
  storage.clear();
  locationState.pathname = pathname;
  locationState.href = `https://restaurant.dharfar.com${pathname}`;
  useAuthStore.setState({
    user: null,
    isLoading: true,
    isAuthenticated: false,
    error: null,
  });
}

test("coalesces concurrent 401 token refreshes so single-use refresh rotation does not log user out", async () => {
  resetState("/dashboard");
  storage.set("access_token", "expired-access");
  storage.set("refresh_token", "refresh-1");

  let refreshCalls = 0;
  let activeRefreshToken = "refresh-1";

  currentFetchHandler = async (url, init) => {
    if (url.endsWith("/auth/refresh")) {
      refreshCalls += 1;
      const body = JSON.parse(String(init?.body || "{}")) as { refreshToken?: string };
      if (body.refreshToken !== activeRefreshToken) {
        return jsonResponse({ message: "Invalid or expired refresh token" }, 401);
      }
      activeRefreshToken = "refresh-2";
      return jsonResponse({
        data: { accessToken: "fresh-access", refreshToken: "refresh-2" },
      });
    }

    const auth = (init?.headers as Record<string, string>)?.Authorization;
    if (auth !== "Bearer fresh-access") {
      return jsonResponse({ message: "Invalid or expired token" }, 401);
    }
    return jsonResponse({ data: { ok: true, url } });
  };

  const [me, dash, orders] = await Promise.all([
    api.get<{ data: { ok: boolean } }>("/auth/me"),
    api.get<{ data: { ok: boolean } }>("/admin/dashboard"),
    api.get<{ data: { ok: boolean } }>("/admin/orders?status=PENDING&limit=20"),
  ]);

  assert.equal(refreshCalls, 1);
  assert.equal(me.data.ok, true);
  assert.equal(dash.data.ok, true);
  assert.equal(orders.data.ok, true);
  assert.equal(storage.get("access_token"), "fresh-access");
  assert.equal(storage.get("refresh_token"), "refresh-2");
  assert.equal(locationState.href, "https://restaurant.dharfar.com/dashboard");
});

test("does not rotate refresh token or redirect on non-session outlet-access 401", async () => {
  resetState("/dashboard");
  storage.set("access_token", "valid-access");
  storage.set("refresh_token", "refresh-1");

  let refreshCalls = 0;
  currentFetchHandler = async (url) => {
    if (url.endsWith("/auth/refresh")) {
      refreshCalls += 1;
      return jsonResponse({ message: "should not be called" }, 500);
    }
    return jsonResponse({ message: "This account is not linked to a restaurant" }, 401);
  };

  await assert.rejects(
    () => api.get("/admin/dashboard"),
    (err: unknown) => err instanceof ApiError && err.status === 401 && /not linked/.test(err.message),
  );

  assert.equal(refreshCalls, 0);
  assert.equal(storage.get("access_token"), "valid-access");
  assert.equal(locationState.href, "https://restaurant.dharfar.com/dashboard");
});

test("does not hard-reload /login when login fails or expired token is checked on /login", async () => {
  resetState("/login");
  storage.set("access_token", "stale-access");

  currentFetchHandler = async () => jsonResponse({ message: "Invalid email or password" }, 401);

  const ok = await useAuthStore.getState().login("owner@dharfar.com", "wrong");
  assert.equal(ok, false);
  assert.equal(useAuthStore.getState().error, "Invalid email or password");
  assert.equal(locationState.href, "https://restaurant.dharfar.com/login");

  await useAuthStore.getState().fetchProfile();
  assert.equal(storage.get("access_token"), undefined);
  assert.equal(locationState.href, "https://restaurant.dharfar.com/login");
});

test("keeps newly logged-in user authenticated if /auth/me hits transient 5xx or stale fetch finishes late", async () => {
  resetState("/login");

  let resolveStaleProfile!: (res: Response) => void;
  currentFetchHandler = async (url) => {
    if (url.endsWith("/auth/login")) {
      return jsonResponse({
        data: {
          accessToken: "new-access",
          refreshToken: "new-refresh",
          user: {
            id: "owner-1",
            name: "Owner",
            phone: "9999999999",
            role: "RESTAURANT_OWNER",
            restaurantId: "rest-1",
            isActive: true,
            createdAt: new Date().toISOString(),
          },
        },
      });
    }
    if (url.endsWith("/auth/me")) {
      return new Promise<Response>((resolve) => {
        resolveStaleProfile = resolve;
      });
    }
    return jsonResponse({}, 200);
  };

  // Simulate stale /auth/me started before login
  storage.set("access_token", "old-token");
  const staleProfilePromise = useAuthStore.getState().fetchProfile();

  const loggedIn = await useAuthStore.getState().login("owner@dharfar.com", "pass");
  assert.equal(loggedIn, true);
  assert.equal(useAuthStore.getState().isAuthenticated, true);
  assert.equal(getDefaultRouteForRole(useAuthStore.getState().user?.role), "/restaurant/dashboard");
  assert.equal(getDefaultRouteForRole("SUPER_ADMIN"), "/admin/dashboard");

  // Stale /auth/me finally fails -> must NOT log out the newly logged-in user
  resolveStaleProfile(jsonResponse({ message: "Server busy" }, 503));
  await staleProfilePromise;
  assert.equal(useAuthStore.getState().isAuthenticated, true);
  assert.equal(useAuthStore.getState().user?.id, "owner-1");

  // Subsequent transient 503 on /auth/me also preserves active session
  currentFetchHandler = async () => jsonResponse({ message: "Gateway timeout" }, 503);
  await useAuthStore.getState().fetchProfile();
  assert.equal(useAuthStore.getState().isAuthenticated, true);
  assert.equal(useAuthStore.getState().user?.id, "owner-1");
});
