import { MosaicError } from "./errors.ts";
import { createTransport, type TransportOptions } from "./transport.ts";

export interface FortifyClientOptions extends TransportOptions {
  userUrl?: string;
}

export interface LoginInput {
  email: string;
  password: string;
  remember?: boolean;
}

export type TwoFactorChallengeInput = { code: string } | { recovery_code: string };

export interface ResetPasswordInput {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface UpdatePasswordInput {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface FortifyUser {
  name: string;
  email: string;
  two_factor_confirmed_at?: string | null;
}

export interface TwoFactorQrCode {
  svg: string;
  url: string;
}

export interface FortifyClient {
  login(input: LoginInput): Promise<{ twoFactor: boolean }>;
  twoFactorChallenge(input: TwoFactorChallengeInput): Promise<void>;
  logout(): Promise<void>;
  forgotPassword(email: string): Promise<string | null>;
  resetPassword(input: ResetPasswordInput): Promise<string | null>;
  confirmPassword(password: string): Promise<void>;
  passwordConfirmed(): Promise<boolean>;
  updatePassword(input: UpdatePasswordInput): Promise<void>;
  enableTwoFactor(): Promise<void>;
  confirmTwoFactor(code: string): Promise<void>;
  disableTwoFactor(): Promise<void>;
  twoFactorQrCode(): Promise<TwoFactorQrCode>;
  twoFactorSecretKey(): Promise<string>;
  recoveryCodes(): Promise<string[]>;
  regenerateRecoveryCodes(): Promise<void>;
  user(): Promise<FortifyUser>;
}

export function isPasswordConfirmationRequired(error: unknown): boolean {
  return error instanceof MosaicError && error.status === 423;
}

function message(body: unknown): string | null {
  return typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
    ? body.message
    : null;
}

export function createFortifyClient(options: FortifyClientOptions = {}): FortifyClient {
  const request = createTransport(options);
  const raw = { envelope: false } as const;
  const userUrl = options.userUrl ?? "/api/user";

  return {
    login: async (input) => {
      const body = await request<unknown>("POST", "/login", { ...raw, body: input });
      return {
        twoFactor:
          typeof body === "object" && body !== null && "two_factor" in body
            ? body.two_factor === true
            : false,
      };
    },
    twoFactorChallenge: (input) =>
      request<void>("POST", "/two-factor-challenge", { ...raw, body: input }),
    logout: () => request<void>("POST", "/logout", raw),
    forgotPassword: async (email) =>
      message(await request<unknown>("POST", "/forgot-password", { ...raw, body: { email } })),
    resetPassword: async (input) =>
      message(await request<unknown>("POST", "/reset-password", { ...raw, body: input })),
    confirmPassword: (password) =>
      request<void>("POST", "/user/confirm-password", { ...raw, body: { password } }),
    passwordConfirmed: async () => {
      const body = await request<unknown>("GET", "/user/confirmed-password-status", raw);
      return typeof body === "object" && body !== null && "confirmed" in body
        ? body.confirmed === true
        : false;
    },
    updatePassword: (input) => request<void>("PUT", "/user/password", { ...raw, body: input }),
    enableTwoFactor: () => request<void>("POST", "/user/two-factor-authentication", raw),
    confirmTwoFactor: (code) =>
      request<void>("POST", "/user/confirmed-two-factor-authentication", {
        ...raw,
        body: { code },
      }),
    disableTwoFactor: () => request<void>("DELETE", "/user/two-factor-authentication", raw),
    twoFactorQrCode: () => request<TwoFactorQrCode>("GET", "/user/two-factor-qr-code", raw),
    twoFactorSecretKey: async () =>
      (await request<{ secretKey: string }>("GET", "/user/two-factor-secret-key", raw)).secretKey,
    recoveryCodes: () => request<string[]>("GET", "/user/two-factor-recovery-codes", raw),
    regenerateRecoveryCodes: () => request<void>("POST", "/user/two-factor-recovery-codes", raw),
    user: () => request<FortifyUser>("GET", userUrl, raw),
  };
}
