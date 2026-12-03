import { UnauthorizedException } from "@nestjs/common";
import { signEventBody, verifyEventSignature } from "./event-signature";

describe("partner service HMAC signatures", () => {
  const secret = Buffer.alloc(32, 9);
  const body = Buffer.from('{"catalogVersion":1}');
  const now = 1_800_000_000_000;

  it("accepts a recent signature and rejects changed bytes", () => {
    const timestamp = String(Math.floor(now / 1000));
    const signature = signEventBody(body, timestamp, secret);

    expect(() =>
      verifyEventSignature(body, timestamp, signature, secret, 300, now),
    ).not.toThrow();
    expect(() =>
      verifyEventSignature(
        Buffer.from(`${body.toString()} `),
        timestamp,
        signature,
        secret,
        300,
        now,
      ),
    ).toThrow(UnauthorizedException);
  });

  it("rejects a stale signature", () => {
    const timestamp = String(Math.floor(now / 1000) - 301);

    expect(() =>
      verifyEventSignature(
        body,
        timestamp,
        signEventBody(body, timestamp, secret),
        secret,
        300,
        now,
      ),
    ).toThrow(UnauthorizedException);
  });
});
