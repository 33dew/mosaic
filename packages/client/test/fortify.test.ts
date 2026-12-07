import { describe, expect, it, vi } from "vitest";
import {
  createFortifyClient,
  isPasswordConfirmationRequired,
  MosaicValidationError,
} from "../src/index.ts";

function setup(respond: (url: string, init: RequestInit) => Response) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init = {}) =>
    respond(String(input), init),
  );
  const client = createFortifyClient({
    baseUrl: "https://shop.test/",
    fetch,
    credentials: "same-origin",
    headers: () => ({ "X-XSRF-TOKEN": "token" }),
  });
  const call = (index = 0) => {
    const [url, init] = fetch.mock.calls[index] ?? [];
    return { url: String(url), init: init ?? {} };
  };
  return { client, fetch, call };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("createFortifyClient", () => {
  it("logs in and reports a two factor challenge", async () => {
    const { client, call } = setup(() => json({ two_factor: true }));

    await expect(
      client.login({ email: "a@example.com", password: "secret", remember: true }),
    ).resolves.toEqual({ twoFactor: true });
    expect(call().url).toBe("https://shop.test/login");
    expect(call().init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      headers: { Accept: "application/json", "X-XSRF-TOKEN": "token" },
      body: JSON.stringify({ email: "a@example.com", password: "secret", remember: true }),
    });
  });

  it("finishes the challenge and logs out with empty responses", async () => {
    const { client, call } = setup(() => new Response(null, { status: 204 }));

    await client.twoFactorChallenge({ recovery_code: "abc-def" });
    await client.logout();

    expect(call(0).url).toBe("https://shop.test/two-factor-challenge");
    expect(call(1).url).toBe("https://shop.test/logout");
  });

  it("returns status messages of password resets", async () => {
    const { client } = setup(() => json({ message: "We have emailed your reset link." }));

    await expect(client.forgotPassword("a@example.com")).resolves.toBe(
      "We have emailed your reset link.",
    );
  });

  it("throws validation errors with field messages", async () => {
    const { client } = setup(() =>
      json({ message: "Invalid", errors: { email: ["These credentials do not match."] } }, 422),
    );

    const error = await client.login({ email: "a@example.com", password: "x" }).catch((e) => e);
    expect(error).toBeInstanceOf(MosaicValidationError);
    expect((error as MosaicValidationError).first("email")).toBe("These credentials do not match.");
  });

  it("recognises a required password confirmation", async () => {
    const { client } = setup(() => json({ message: "Password confirmation required." }, 423));

    const error = await client.enableTwoFactor().catch((e) => e);
    expect(isPasswordConfirmationRequired(error)).toBe(true);
    expect(isPasswordConfirmationRequired(new Error("x"))).toBe(false);
  });

  it("reads two factor setup data and the user", async () => {
    const { client, call } = setup((url) => {
      if (url.endsWith("/user/two-factor-qr-code")) {
        return json({ svg: "<svg/>", url: "otpauth://totp/x" });
      }
      if (url.endsWith("/user/two-factor-secret-key")) {
        return json({ secretKey: "SECRET" });
      }
      if (url.endsWith("/user/two-factor-recovery-codes")) {
        return json(["one", "two"]);
      }
      if (url.endsWith("/user/confirmed-password-status")) {
        return json({ confirmed: true });
      }
      return json({ name: "Ada", email: "ada@example.com", two_factor_confirmed_at: null });
    });

    await expect(client.twoFactorQrCode()).resolves.toEqual({
      svg: "<svg/>",
      url: "otpauth://totp/x",
    });
    await expect(client.twoFactorSecretKey()).resolves.toBe("SECRET");
    await expect(client.recoveryCodes()).resolves.toEqual(["one", "two"]);
    await expect(client.passwordConfirmed()).resolves.toBe(true);
    await expect(client.user()).resolves.toMatchObject({ name: "Ada" });
    expect(call(4).url).toBe("https://shop.test/api/user");
  });
});
