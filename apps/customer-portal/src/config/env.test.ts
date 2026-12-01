import { readEnv } from "./env";

describe("readEnv", () => {
  it("exige VITE_AUTH_API_URL", () => {
    expect(() => readEnv({})).toThrow("VITE_AUTH_API_URL");
    expect(() => readEnv({ VITE_AUTH_API_URL: "http://auth.test" })).toThrow(
      "VITE_CUSTOMER_API_URL",
    );
  });

  it("retire les slashs finaux et applique les valeurs par défaut", () => {
    expect(
      readEnv({
        VITE_AUTH_API_URL: "http://auth.test///",
        VITE_CUSTOMER_API_URL: "http://customer.test///",
      }),
    ).toEqual({
      authApiUrl: "http://auth.test",
      customerApiUrl: "http://customer.test",
      passwordMinLength: 10,
      otpResendCooldownSeconds: 60,
    });
  });

  it("ignore les entiers invalides", () => {
    const env = readEnv({
      VITE_AUTH_API_URL: "http://api.test",
      VITE_CUSTOMER_API_URL: "http://customer.test",
      VITE_PASSWORD_MIN_LENGTH: "12",
      VITE_OTP_RESEND_COOLDOWN_SECONDS: "abc",
    });
    expect(env.passwordMinLength).toBe(12);
    expect(env.otpResendCooldownSeconds).toBe(60);
  });
});
