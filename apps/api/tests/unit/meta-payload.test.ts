import { expect, test } from "vitest";
import { classifyResponse } from "../../src/meta/client.ts";
import { buildServerEvent } from "../../src/meta/payload.ts";

const event = {
  id: "event-1",
  name: "Lead" as const,
  occurredAt: new Date("2026-05-01T12:00:00.900Z"),
  pageUrl: "https://shop.example.com/offer?fbclid=AbC",
  externalId: "hashed-member",
  fbc: "fb.1.1777636800000.AbC",
  fbp: "fb.1.1777636800000.123",
  ip: "203.0.113.7",
  userAgent: "Test Browser",
};

test("a join becomes a website event with everything Meta matches on", () => {
  expect(buildServerEvent(event)).toEqual({
    event_name: "Lead",
    event_time: 1777636800,
    event_id: "event-1",
    event_source_url: "https://shop.example.com/offer?fbclid=AbC",
    action_source: "website",
    user_data: {
      external_id: ["hashed-member"],
      client_ip_address: "203.0.113.7",
      client_user_agent: "Test Browser",
      fbc: "fb.1.1777636800000.AbC",
      fbp: "fb.1.1777636800000.123",
    },
  });
});

test("unknown values are left out of the request, not sent as null", () => {
  const payload = buildServerEvent({ ...event, fbc: null, fbp: null, ip: null });
  expect(JSON.parse(JSON.stringify(payload)).user_data).toEqual({
    external_id: ["hashed-member"],
    client_user_agent: "Test Browser",
  });
});

test("temporary Meta errors are retried, permanent ones are not", () => {
  const error = (fields: object) => ({ error: { message: "Oops", ...fields } });
  expect(classifyResponse(200, { events_received: 1 }).outcome).toBe("accepted");
  expect(classifyResponse(500, "Bad gateway").outcome).toBe("retry");
  expect(classifyResponse(429, error({})).outcome).toBe("retry");
  expect(classifyResponse(400, error({ code: 4 })).outcome).toBe("retry");
  expect(classifyResponse(400, error({ code: 100, is_transient: true })).outcome).toBe("retry");
  expect(classifyResponse(400, error({ code: 190 }))).toMatchObject({
    outcome: "rejected",
    reason: "Oops",
  });
});

test("the explanation Meta writes for people wins over the technical one", () => {
  const response = { error: { message: "(#100) param", error_user_msg: "Event is too old" } };
  expect(classifyResponse(400, response)).toMatchObject({ reason: "Event is too old" });
});
