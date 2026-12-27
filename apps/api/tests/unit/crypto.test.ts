import { expect, test } from "vitest";
import { decrypt, encrypt, memberHash, webhookSecret } from "../../src/crypto.ts";

test("a token survives encryption and never looks the same twice", () => {
  const token = "123456:bot-token-ü";
  expect(decrypt(encrypt(token))).toBe(token);
  expect(encrypt(token)).not.toBe(encrypt(token));
});

test("a changed ciphertext is rejected", () => {
  const bytes = Buffer.from(encrypt("secret"), "base64").reverse();
  expect(() => decrypt(bytes.toString("base64"))).toThrow();
});

test("a member's hash is stable within a project and differs between projects", () => {
  expect(memberHash("a", 42)).toBe(memberHash("a", 42));
  expect(memberHash("a", 42)).not.toBe(memberHash("b", 42));
  expect(memberHash("a", 42)).toMatch(/^[0-9a-f]{64}$/);
});

test("webhook secrets use only characters Telegram allows", () => {
  expect(webhookSecret("a")).toMatch(/^[A-Za-z0-9_-]{1,256}$/);
  expect(webhookSecret("a")).not.toBe(webhookSecret("b"));
});
