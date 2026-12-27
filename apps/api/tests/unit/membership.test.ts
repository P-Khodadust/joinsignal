import { GrammyError } from "grammy";
import type { ChatMember } from "grammy/types";
import { expect, test } from "vitest";
import { telegramRetryDelay } from "../../src/jobs/workers.ts";
import { decideJoin, membershipChange } from "../../src/telegram/membership.ts";
import { person } from "../support/telegram-updates.ts";

const user = person(1);
const at = new Date("2026-05-01T12:00:00Z");
const earlier = new Date("2026-04-01T12:00:00Z");
const later = new Date("2026-06-01T12:00:00Z");

function change(before: Partial<ChatMember>, after: Partial<ChatMember>) {
  return membershipChange({
    chat: { id: -1, type: "channel", title: "Test" },
    from: user,
    date: 0,
    old_chat_member: { user, ...before } as ChatMember,
    new_chat_member: { user, ...after } as ChatMember,
  });
}

test("joins and leaves are told apart from role changes", () => {
  expect(change({ status: "left" }, { status: "member" })).toBe("joined");
  expect(change({ status: "kicked" }, { status: "member" })).toBe("joined");
  expect(change({ status: "member" }, { status: "left" })).toBe("left");
  expect(change({ status: "member" }, { status: "kicked" })).toBe("left");
  expect(change({ status: "member" }, { status: "administrator" })).toBeNull();
  expect(change({ status: "left" }, { status: "kicked" })).toBeNull();
  expect(change({ status: "member" }, { status: "restricted", is_member: true })).toBeNull();
  expect(change({ status: "member" }, { status: "restricted", is_member: false })).toBe("left");
});

test("a first join through a personal link converts", () => {
  expect(decideJoin(null, "visit", at)).toEqual({
    visitId: "visit",
    joinedAt: at,
    leftAt: null,
    isConversion: true,
  });
});

test("an approved request converts even if Telegram leaves out the link", () => {
  const requested = { visitId: "visit", joinedAt: null, leftAt: null };
  expect(decideJoin(requested, null, at)).toMatchObject({ visitId: "visit", isConversion: true });
});

test("a join without a personal link is counted but doesn't convert", () => {
  expect(decideJoin(null, null, at)).toMatchObject({ visitId: null, isConversion: false });
});

test("rejoining clears the leave and keeps the first join date", () => {
  const known = { visitId: "visit", joinedAt: earlier, leftAt: earlier };
  expect(decideJoin(known, "another", at)).toEqual({
    visitId: "visit",
    joinedAt: earlier,
    leftAt: null,
    isConversion: false,
  });
});

test("a former member who comes back through an ad converts", () => {
  const known = { visitId: null, joinedAt: earlier, leftAt: earlier };
  expect(decideJoin(known, "visit", at)).toMatchObject({
    visitId: "visit",
    joinedAt: at,
    isConversion: true,
  });
});

test("a repeated old update doesn't undo a later leave", () => {
  expect(decideJoin({ visitId: "visit", joinedAt: at, leftAt: later }, "visit", at)).toBeNull();
});

test("retries wait as long as Telegram asks, otherwise longer each time", () => {
  const rateLimited = new GrammyError(
    "Rate limited",
    { ok: false, error_code: 429, description: "Too Many Requests", parameters: { retry_after: 17 } },
    "approveChatJoinRequest",
    {},
  );
  expect(telegramRetryDelay(1, rateLimited)).toBe(17_000);
  expect(telegramRetryDelay(1, new Error("socket closed"))).toBe(2000);
  expect(telegramRetryDelay(4, new Error("socket closed"))).toBe(16_000);
});
