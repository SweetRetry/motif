export interface CookieStoreLike {
  set: (init: {
    expires?: number;
    name: string;
    path: string;
    sameSite?: "lax" | "none" | "strict";
    value: string;
  }) => Promise<void>;
}

export interface CookieWriteOptions {
  maxAgeSeconds: number;
  name: string;
  path?: string;
  value: string;
}

export interface CookieEnvironment {
  cookieStore?: CookieStoreLike;
  document?: { cookie: string };
  now?: () => number;
}

const defaultCookieStore = (): CookieStoreLike | undefined =>
  (globalThis as { cookieStore?: CookieStoreLike }).cookieStore;

const defaultDocument = (): { cookie: string } | undefined =>
  typeof document === "undefined" ? undefined : document;

const writeViaCookieStore = async (
  store: CookieStoreLike,
  init: Parameters<CookieStoreLike["set"]>[0]
): Promise<boolean> => {
  try {
    await store.set(init);
    return true;
  } catch {
    return false;
  }
};

export const writeCookie = async (
  { maxAgeSeconds, name, path = "/", value }: CookieWriteOptions,
  env: CookieEnvironment = {}
): Promise<boolean> => {
  const now = env.now ?? Date.now;
  const expires = now() + maxAgeSeconds * 1000;
  const store = "cookieStore" in env ? env.cookieStore : defaultCookieStore();

  if (
    store &&
    (await writeViaCookieStore(store, {
      expires,
      name,
      path,
      sameSite: "lax",
      value,
    }))
  ) {
    return true;
  }

  const target = "document" in env ? env.document : defaultDocument();
  if (!target) {
    return false;
  }

  try {
    target.cookie = `${name}=${value}; expires=${new Date(expires).toUTCString()}; path=${path}; SameSite=Lax`;
    return true;
  } catch {
    return false;
  }
};
