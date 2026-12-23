import assert from "node:assert/strict";
import { test } from "node:test";

import { writeCookie } from "../lib/cookie.ts";
import type { CookieStoreLike } from "../lib/cookie.ts";

const FIXED_NOW = Date.UTC(2026, 11, 23, 8, 0, 0);
const SEVEN_DAYS = 60 * 60 * 24 * 7;
const EXPECTED_EXPIRES = FIXED_NOW + SEVEN_DAYS * 1000;

test("writes through Cookie Store API when available", async () => {
  const calls: Parameters<CookieStoreLike["set"]>[0][] = [];
  const doc = { cookie: "" };

  const wrote = await writeCookie(
    { maxAgeSeconds: SEVEN_DAYS, name: "sidebar_state", value: "false" },
    {
      cookieStore: {
        set: (init) => {
          calls.push(init);
          return Promise.resolve();
        },
      },
      document: doc,
      now: () => FIXED_NOW,
    }
  );

  assert.equal(wrote, true);
  assert.deepEqual(calls, [
    {
      expires: EXPECTED_EXPIRES,
      name: "sidebar_state",
      path: "/",
      sameSite: "lax",
      value: "false",
    },
  ]);
  assert.equal(doc.cookie, "");
});

test("falls back to document.cookie with the same expiry when Cookie Store API is absent", async () => {
  const doc = { cookie: "" };

  const wrote = await writeCookie(
    { maxAgeSeconds: SEVEN_DAYS, name: "sidebar_state", value: "true" },
    {
      cookieStore: undefined,
      document: doc,
      now: () => FIXED_NOW,
    }
  );

  assert.equal(wrote, true);
  assert.equal(
    doc.cookie,
    `sidebar_state=true; expires=${new Date(EXPECTED_EXPIRES).toUTCString()}; path=/; SameSite=Lax`
  );
});

test("falls back to document.cookie when Cookie Store API rejects", async () => {
  const doc = { cookie: "" };

  const wrote = await writeCookie(
    {
      maxAgeSeconds: SEVEN_DAYS,
      name: "sidebar_state",
      path: "/docs",
      value: "false",
    },
    {
      cookieStore: {
        set: () => Promise.reject(new Error("insecure context")),
      },
      document: doc,
      now: () => FIXED_NOW,
    }
  );

  assert.equal(wrote, true);
  assert.equal(
    doc.cookie,
    `sidebar_state=false; expires=${new Date(EXPECTED_EXPIRES).toUTCString()}; path=/docs; SameSite=Lax`
  );
});

test("returns false quietly when both Cookie Store API and document.cookie fail", async () => {
  const doc = {
    get cookie() {
      return "";
    },
    set cookie(_value: string) {
      throw new Error("sandboxed");
    },
  };

  const wrote = await writeCookie(
    { maxAgeSeconds: SEVEN_DAYS, name: "sidebar_state", value: "true" },
    {
      cookieStore: {
        set: () => Promise.reject(new Error("blocked")),
      },
      document: doc,
      now: () => FIXED_NOW,
    }
  );

  assert.equal(wrote, false);
});

test("returns false when neither Cookie Store API nor document exists", async () => {
  const wrote = await writeCookie(
    { maxAgeSeconds: SEVEN_DAYS, name: "sidebar_state", value: "true" },
    {
      cookieStore: undefined,
      document: undefined,
      now: () => FIXED_NOW,
    }
  );

  assert.equal(wrote, false);
});
