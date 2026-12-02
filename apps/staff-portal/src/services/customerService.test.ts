import { beforeEach, describe, expect, it } from "vitest";
import {
  getCurrentStaffIdentityId,
  hasCustomerPermission,
} from "./customerService";
import { useSessionStore } from "../stores/sessionStore";

function tokenWithClaims(claims: Record<string, unknown>): string {
  const payload = btoa(JSON.stringify(claims))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `header.${payload}.signature`;
}

describe("hasCustomerPermission", () => {
  beforeEach(() => {
    useSessionStore.setState({ accessToken: null });
  });

  it("exposes the authenticated staff subject for assignment display only", () => {
    useSessionStore.setState({
      subjectType: "STAFF",
      accessToken: tokenWithClaims({
        typ: "STAFF",
        sub: "staff-identity-1",
      }),
    });

    expect(getCurrentStaffIdentityId()).toBe("staff-identity-1");

    useSessionStore.setState({ subjectType: "CUSTOMER" });
    expect(getCurrentStaffIdentityId()).toBeNull();
  });

  it("uses permission claims only to decide whether to show staff actions", () => {
    useSessionStore.setState({
      accessToken: tokenWithClaims({
        roles: ["CONFIGURATION_ADMIN"],
        permissions: ["customer.catalog.read", "customer.catalog.manage"],
      }),
    });

    expect(hasCustomerPermission("customer.catalog.read")).toBe(true);
    expect(hasCustomerPermission("customer.file.read")).toBe(false);
  });

  it("recognizes the global administrator and fails closed on malformed claims", () => {
    useSessionStore.setState({
      accessToken: tokenWithClaims({
        roles: ["GLOBAL_SUPER_ADMIN"],
        permissions: [],
      }),
    });
    expect(hasCustomerPermission("customer.file.read")).toBe(true);

    useSessionStore.setState({ accessToken: "invalid" });
    expect(hasCustomerPermission("customer.catalog.manage")).toBe(false);
  });
});
