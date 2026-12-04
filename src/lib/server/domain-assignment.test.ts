import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/server/wp-domain", () => ({
  wpAddDomainToCurrentUser: vi.fn(() => { throw new Error("Must not call WordPress"); }),
  wpLinkDomainToCurrentUser: vi.fn(() => { throw new Error("Must not call WordPress"); }),
}));
import { POST as add } from "../../app/api/domain/add/route";
import { POST as link } from "../../app/api/domain/link/route";

describe("customer self-assignment is disabled", () => {
  for (const [name, handler] of [["add", add], ["link", link]] as const) {
    it(`${name} refuses assignment without contacting WordPress`, async () => {
      const response = await handler();
      expect(response.status).toBe(403);
      expect((await response.json()).code).toBe("ADMIN_ASSIGNMENT_REQUIRED");
    });
  }
});
