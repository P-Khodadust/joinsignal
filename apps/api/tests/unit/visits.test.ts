import { expect, test } from "vitest";
import { isAllowedSite, utmParams } from "../../src/routes/visits.ts";

test("UTM values are trimmed, cut and stripped of NUL characters", () => {
  const url = `https://a.com/?utm_source=%20facebook%20&utm_campaign=a%00b&utm_term=${"x".repeat(300)}`;
  expect(utmParams(url)).toEqual({
    utmSource: "facebook",
    utmMedium: undefined,
    utmCampaign: "ab",
    utmContent: undefined,
    utmTerm: "x".repeat(200),
  });
});

test("www and the bare domain are the same website, look-alikes are not", () => {
  const allowed = ["https://example.com"];
  expect(isAllowedSite("https://www.example.com", allowed)).toBe(true);
  expect(isAllowedSite("http://example.com", allowed)).toBe(false);
  expect(isAllowedSite("https://example.com.evil.net", allowed)).toBe(false);
});
