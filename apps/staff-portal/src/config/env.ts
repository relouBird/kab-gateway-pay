import { DEFAULT_PASSWORD_MIN_LENGTH } from "@kgpay/contracts/transport";

function positiveInteger(value: unknown, fallback: number): number {
  if (typeof value !== "string" || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const apiUrl = import.meta.env.VITE_AUTH_API_URL;
if (typeof apiUrl !== "string" || apiUrl.trim() === "") {
  throw new Error("VITE_AUTH_API_URL is required.");
}
const customerApiUrl = import.meta.env.VITE_CUSTOMER_API_URL;
if (typeof customerApiUrl !== "string" || customerApiUrl.trim() === "") {
  throw new Error("VITE_CUSTOMER_API_URL is required.");
}
const partnerApiUrl = import.meta.env.VITE_PARTNER_API_URL;
if (typeof partnerApiUrl !== "string" || partnerApiUrl.trim() === "") {
  throw new Error("VITE_PARTNER_API_URL is required.");
}

export const env = {
  partnerApiUrl: partnerApiUrl.trim().replace(/\/+$/, ""),
  authApiUrl: apiUrl.trim().replace(/\/+$/, ""),
  customerApiUrl: customerApiUrl.trim().replace(/\/+$/, ""),
  passwordMinLength: positiveInteger(
    import.meta.env.VITE_PASSWORD_MIN_LENGTH,
    DEFAULT_PASSWORD_MIN_LENGTH,
  ),
  otpResendCooldownSeconds: positiveInteger(
    import.meta.env.VITE_OTP_RESEND_COOLDOWN_SECONDS,
    60,
  ),
};
