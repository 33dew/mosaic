import { createClient, createFortifyClient } from "@mosaickit/client";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage } from "../src/auth.tsx";
import { MosaicPanel } from "../src/panel.tsx";
import { createMemoryRouter } from "../src/router.ts";
import { type ApiHandler, fakeApi } from "./api.ts";
import { schema } from "./fixtures.ts";

function fortify(handler: ApiHandler) {
  const api = fakeApi(handler);
  return { api, client: createFortifyClient({ baseUrl: "https://shop.test", fetch: api.fetch }) };
}

describe("auth pages", () => {
  it("signs in and calls back", async () => {
    const { api, client } = fortify(() => ({ body: { two_factor: false } }));
    const onAuthenticated = vi.fn();
    const user = userEvent.setup();
    render(<LoginPage fortify={client} onAuthenticated={onAuthenticated} status="Reset done." />);

    expect(screen.getByRole("status")).toHaveTextContent("Reset done.");
    await user.type(screen.getByRole("textbox", { name: /Email/ }), "ada@example.com");
    await user.type(screen.getByLabelText(/^Password/), "secret");
    await user.click(screen.getByRole("checkbox", { name: "Remember me" }));
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledOnce());
    expect(api.find("POST", "/login")[0]?.body).toEqual({
      email: "ada@example.com",
      password: "secret",
      remember: true,
    });
  });

  it("shows validation errors next to the fields", async () => {
    const { client } = fortify(() => ({
      status: 422,
      body: {
        message: "Invalid",
        errors: { email: ["These credentials do not match our records."] },
      },
    }));
    const user = userEvent.setup();
    render(<LoginPage fortify={client} onAuthenticated={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("These credentials do not match our records."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Email/ })).toHaveAttribute("aria-invalid", "true");
  });

  it("asks for a two factor code and accepts recovery codes", async () => {
    let attempts = 0;
    const { api, client } = fortify(({ url }) => {
      if (url.pathname === "/login") {
        return { body: { two_factor: true } };
      }
      attempts += 1;
      return attempts === 1
        ? { status: 422, body: { message: "Invalid", errors: { code: ["The code is invalid."] } } }
        : { status: 204 };
    });
    const onAuthenticated = vi.fn();
    const user = userEvent.setup();
    render(<LoginPage fortify={client} onAuthenticated={onAuthenticated} />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByRole("heading", { name: "Two-factor authentication" }),
    ).toBeInTheDocument();

    await user.keyboard("123456");
    expect(await screen.findByText("The code is invalid.")).toBeInTheDocument();
    expect(api.find("POST", "/two-factor-challenge")[0]?.body).toEqual({ code: "123456" });

    await user.click(screen.getByRole("button", { name: "Use a recovery code" }));
    await user.type(screen.getByRole("textbox", { name: /Recovery code/ }), "abcd-efgh");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledOnce());
    expect(api.find("POST", "/two-factor-challenge")[1]?.body).toEqual({
      recovery_code: "abcd-efgh",
    });
  });

  it("requests a reset link and shows the status", async () => {
    const { client } = fortify(() => ({ body: { message: "We have emailed your reset link." } }));
    const user = userEvent.setup();
    render(<ForgotPasswordPage fortify={client} />);

    await user.type(screen.getByRole("textbox", { name: /Email/ }), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("status")).toHaveTextContent("We have emailed your reset link.");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
  });

  it("shows the reset status with a link back to sign in", async () => {
    const { client } = fortify(() => ({ body: { message: "Your password has been reset." } }));
    const user = userEvent.setup();
    render(<ResetPasswordPage fortify={client} token="tok" email="ada@example.com" />);

    await user.type(screen.getByLabelText(/^New password/), "new-secret");
    await user.type(screen.getByLabelText(/^Confirm password/), "new-secret");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Your password has been reset.");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
  });

  it("resets the password with the token", async () => {
    const { api, client } = fortify(() => ({ body: { message: "Your password has been reset." } }));
    const onReset = vi.fn();
    const user = userEvent.setup();
    render(
      <ResetPasswordPage fortify={client} token="tok" email="ada@example.com" onReset={onReset} />,
    );

    await user.type(screen.getByLabelText(/^New password/), "new-secret");
    await user.type(screen.getByLabelText(/^Confirm password/), "new-secret");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    await waitFor(() => expect(onReset).toHaveBeenCalledWith("Your password has been reset."));
    expect(api.find("POST", "/reset-password")[0]?.body).toEqual({
      token: "tok",
      email: "ada@example.com",
      password: "new-secret",
      password_confirmation: "new-secret",
    });
  });
});

describe("account page", () => {
  function setup(handler: ApiHandler) {
    const api = fakeApi(handler);
    const router = createMemoryRouter("/admin/-/account");
    const client = createClient({ baseUrl: "https://shop.test/api", fetch: api.fetch });
    const auth = createFortifyClient({ baseUrl: "https://shop.test", fetch: api.fetch });
    render(
      <MosaicPanel
        client={client}
        router={router}
        schema={schema}
        basePath="/admin"
        auth={{ client: auth }}
      />,
    );
    return { api, user: userEvent.setup() };
  }

  it("turns on two factor authentication after confirming the password", async () => {
    let confirmed = false;
    let enabled = false;
    const { api, user } = setup(({ method, url }) => {
      switch (url.pathname) {
        case "/api/user":
          return {
            body: {
              name: "Ada",
              email: "ada@example.com",
              two_factor_confirmed_at: enabled ? "2026-12-07T10:00:00Z" : null,
            },
          };
        case "/user/two-factor-authentication":
          return confirmed ? { body: "" } : { status: 423, body: { message: "Confirm." } };
        case "/user/confirm-password":
          confirmed = true;
          return { status: 201, body: "" };
        case "/user/two-factor-qr-code":
          return { body: { svg: "<svg></svg>", url: "otpauth://totp/x" } };
        case "/user/two-factor-secret-key":
          return { body: { secretKey: "SECRETKEY" } };
        case "/user/confirmed-two-factor-authentication":
          enabled = true;
          return { body: "" };
        case "/user/two-factor-recovery-codes":
          return method === "GET" ? { body: ["code-one", "code-two"] } : { body: "" };
        default:
          return undefined;
      }
    });

    expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ada" })).toHaveAttribute("href", "/admin/-/account");
    await user.click(screen.getByRole("button", { name: "Turn on" }));

    const dialog = await screen.findByRole("dialog", { name: "Confirm your password" });
    await user.type(within(dialog).getByLabelText(/^Current password/), "password");
    await user.click(within(dialog).getByRole("button", { name: "Confirm" }));

    expect(await screen.findByText("SECRETKEY")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "QR code for the authenticator app" }),
    ).toBeInTheDocument();
    expect(api.find("POST", "/user/confirm-password")[0]?.body).toEqual({ password: "password" });

    await user.keyboard("654321");

    const codes = await screen.findByRole("list", { name: "Recovery codes" });
    expect(within(codes).getAllByRole("listitem")).toHaveLength(2);
    expect(api.find("POST", "/user/confirmed-two-factor-authentication")[0]?.body).toEqual({
      code: "654321",
    });
    expect(await screen.findByText("On")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn off" })).toBeInTheDocument();
  });

  it("changes the password and shows errors", async () => {
    const { api, user } = setup(({ url }) => {
      if (url.pathname === "/api/user") {
        return { body: { name: "Ada", email: "ada@example.com", two_factor_confirmed_at: null } };
      }
      if (url.pathname === "/user/password") {
        return {
          status: 422,
          body: {
            message: "Invalid",
            errors: { current_password: ["The password is incorrect."] },
          },
        };
      }
      return undefined;
    });

    await screen.findByText("ada@example.com");
    await user.type(screen.getByLabelText(/^Current password/), "wrong");
    await user.type(screen.getByLabelText(/^New password/), "new-secret-1");
    await user.type(screen.getByLabelText(/^Confirm new password/), "new-secret-1");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("The password is incorrect.")).toBeInTheDocument();
    expect(api.find("PUT", "/user/password")[0]?.body).toEqual({
      current_password: "wrong",
      password: "new-secret-1",
      password_confirmation: "new-secret-1",
    });
  });

  it("hides the account page without auth", async () => {
    const api = fakeApi(() => undefined);
    render(
      <MosaicPanel
        client={createClient({ baseUrl: "https://shop.test/api", fetch: api.fetch })}
        router={createMemoryRouter("/admin/-/account")}
        schema={schema}
        basePath="/admin"
      />,
    );

    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
  });
});
