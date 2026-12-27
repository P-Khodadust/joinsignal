import { expect, test } from "vitest";
import { buildFbc, validFbp } from "../../src/meta/click-id.ts";

const now = new Date(1_700_000_000_000);

test("without a cookie, the click ID in the URL becomes an fbc value", () => {
  expect(buildFbc("https://a.com/?fbclid=AbC", undefined, now)).toBe("fb.1.1700000000000.AbC");
});

test("the cookie keeps its original time when it holds the same click", () => {
  const cookie = "fb.1.1600000000000.AbC";
  expect(buildFbc("https://a.com/?fbclid=AbC", cookie, now)).toBe(cookie);
  expect(buildFbc("https://a.com/", cookie, now)).toBe(cookie);
});

test("a newer click ID in the URL replaces the cookie", () => {
  expect(buildFbc("https://a.com/?fbclid=New", "fb.1.1600000000000.Old", now)).toBe(
    "fb.1.1700000000000.New",
  );
});

test("visits that didn't come from an ad have no fbc", () => {
  expect(buildFbc("https://a.com/", undefined, now)).toBeUndefined();
  expect(buildFbc("https://a.com/", "garbage", now)).toBeUndefined();
});

test("malformed fbp cookies are dropped", () => {
  expect(validFbp("fb.1.1600000000000.123456789")).toBe("fb.1.1600000000000.123456789");
  expect(validFbp("<script>")).toBeUndefined();
});
