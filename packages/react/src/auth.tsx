import type { FortifyClient } from "@mosaickit/client";
import {
  Button,
  Card,
  Checkbox,
  Field,
  Heading,
  Link,
  PasswordField,
  PinInput,
  TextField,
} from "@tesseraui/react";
import { type FormEvent, type ReactElement, type ReactNode, useId, useState } from "react";
import { useFormRequest } from "./form-request.ts";
import { authLabels } from "./i18n.ts";
import type { AuthLabels } from "./labels.ts";

interface AuthPageProps {
  fortify: FortifyClient;
  labels?: Partial<AuthLabels>;
  locale?: string;
  brand?: ReactNode;
}

function useLabels(
  labels: Partial<AuthLabels> | undefined,
  locale: string | undefined,
): AuthLabels {
  return { ...authLabels(locale), ...labels };
}

function redirect(url: string): void {
  window.location.assign(url);
}

export interface AuthCardProps {
  title: string;
  description?: ReactNode;
  brand?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthCard({
  title,
  description,
  brand,
  footer,
  children,
}: AuthCardProps): ReactElement {
  const id = useId();

  return (
    <main className="mosaic-auth">
      <Card className="mosaic-auth-card" aria-labelledby={id}>
        {brand === undefined ? null : <div className="mosaic-auth-brand">{brand}</div>}
        <Heading level={1} id={id}>
          {title}
        </Heading>
        {description === undefined ? null : (
          <p className="mosaic-auth-description">{description}</p>
        )}
        {children}
        {footer === undefined ? null : <div className="mosaic-auth-footer">{footer}</div>}
      </Card>
    </main>
  );
}

function Failure({ message }: { message: string | null }): ReactElement | null {
  return message === null ? null : (
    <p className="mosaic-auth-error" role="alert">
      {message}
    </p>
  );
}

function Status({ message }: { message: string | null | undefined }): ReactElement | null {
  return message === null || message === undefined || message === "" ? null : (
    <p className="mosaic-auth-status" role="status">
      {message}
    </p>
  );
}

function submit(handler: () => void): (event: FormEvent<HTMLFormElement>) => void {
  return (event) => {
    event.preventDefault();
    handler();
  };
}

export interface LoginPageProps extends AuthPageProps {
  redirectTo?: string;
  status?: string | null;
  forgotPasswordUrl?: string | null;
  notice?: ReactNode;
  onAuthenticated?: () => void;
}

export function LoginPage({
  fortify,
  labels: labelsProp,
  locale,
  brand,
  redirectTo = "/",
  status,
  forgotPasswordUrl = "/forgot-password",
  notice,
  onAuthenticated = () => redirect(redirectTo),
}: LoginPageProps): ReactElement {
  const labels = useLabels(labelsProp, locale);
  const request = useFormRequest(labels.requestFailed);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [challenge, setChallenge] = useState(false);

  if (challenge) {
    return (
      <TwoFactorChallenge
        fortify={fortify}
        labels={labels}
        brand={brand}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  const onSubmit = submit(() => {
    void request.run(async () => {
      const result = await fortify.login({ email, password, remember });
      if (result.twoFactor) {
        setChallenge(true);
      } else {
        onAuthenticated();
      }
    });
  });

  return (
    <AuthCard
      title={labels.signInTitle}
      brand={brand}
      footer={
        forgotPasswordUrl === null ? undefined : (
          <Link href={forgotPasswordUrl}>{labels.forgotPassword}</Link>
        )
      }
    >
      <Status message={status} />
      {notice}
      <form className="mosaic-auth-form" onSubmit={onSubmit} noValidate>
        <Field label={labels.email} required error={request.error("email")}>
          <TextField
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onValueChange={setEmail}
            autoFocus
          />
        </Field>
        <Field label={labels.password} required error={request.error("password")}>
          <PasswordField
            toggleLabel={labels.showPassword}
            name="password"
            autoComplete="current-password"
            value={password}
            onValueChange={setPassword}
          />
        </Field>
        <Checkbox
          label={labels.remember}
          checked={remember}
          onCheckedChange={(checked) => setRemember(checked === true)}
        />
        <Failure message={request.failure} />
        <Button type="submit" variant="primary" loading={request.pending} fullWidth>
          {labels.signIn}
        </Button>
      </form>
    </AuthCard>
  );
}

export interface TwoFactorChallengeProps extends AuthPageProps {
  redirectTo?: string;
  onAuthenticated?: () => void;
}

export function TwoFactorChallenge({
  fortify,
  labels: labelsProp,
  locale,
  brand,
  redirectTo = "/",
  onAuthenticated = () => redirect(redirectTo),
}: TwoFactorChallengeProps): ReactElement {
  const labels = useLabels(labelsProp, locale);
  const request = useFormRequest(labels.requestFailed);
  const [recovery, setRecovery] = useState(false);
  const [code, setCode] = useState("");

  const verify = (value: string): void => {
    void request.run(async () => {
      await fortify.twoFactorChallenge(recovery ? { recovery_code: value } : { code: value });
      onAuthenticated();
    });
  };

  return (
    <AuthCard
      title={labels.twoFactorTitle}
      description={recovery ? labels.recoveryDescription : labels.twoFactorDescription}
      brand={brand}
      footer={
        <Button
          variant="link"
          onClick={() => {
            setRecovery(!recovery);
            setCode("");
            request.reset();
          }}
        >
          {recovery ? labels.useAuthenticatorCode : labels.useRecoveryCode}
        </Button>
      }
    >
      <form className="mosaic-auth-form" onSubmit={submit(() => verify(code))} noValidate>
        {recovery ? (
          <Field
            label={labels.recoveryCode}
            required
            error={request.error("recovery_code") ?? request.error("code")}
          >
            <TextField
              name="recovery_code"
              autoComplete="one-time-code"
              value={code}
              onValueChange={setCode}
              autoFocus
            />
          </Field>
        ) : (
          <Field label={labels.code} required error={request.error("code")}>
            <PinInput
              length={6}
              type="numeric"
              value={code}
              onValueChange={setCode}
              onComplete={verify}
              autoFocus
            />
          </Field>
        )}
        <Failure message={request.failure} />
        <Button type="submit" variant="primary" loading={request.pending} fullWidth>
          {labels.verify}
        </Button>
      </form>
    </AuthCard>
  );
}

export interface ForgotPasswordPageProps extends AuthPageProps {
  status?: string | null;
  loginUrl?: string;
}

export function ForgotPasswordPage({
  fortify,
  labels: labelsProp,
  locale,
  brand,
  status: initialStatus,
  loginUrl = "/login",
}: ForgotPasswordPageProps): ReactElement {
  const labels = useLabels(labelsProp, locale);
  const request = useFormRequest(labels.requestFailed);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState(initialStatus ?? null);

  const onSubmit = submit(() => {
    setStatus(null);
    void request.run(async () => {
      setStatus(await fortify.forgotPassword(email));
    });
  });

  return (
    <AuthCard
      title={labels.forgotTitle}
      description={labels.forgotDescription}
      brand={brand}
      footer={<Link href={loginUrl}>{labels.backToSignIn}</Link>}
    >
      <Status message={status} />
      <form className="mosaic-auth-form" onSubmit={onSubmit} noValidate>
        <Field label={labels.email} required error={request.error("email")}>
          <TextField
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onValueChange={setEmail}
            autoFocus
          />
        </Field>
        <Failure message={request.failure} />
        <Button type="submit" variant="primary" loading={request.pending} fullWidth>
          {labels.sendResetLink}
        </Button>
      </form>
    </AuthCard>
  );
}

export interface ResetPasswordPageProps extends AuthPageProps {
  token: string;
  email?: string;
  loginUrl?: string;
  onReset?: (status: string | null) => void;
}

export function ResetPasswordPage({
  fortify,
  labels: labelsProp,
  locale,
  brand,
  token,
  email: initialEmail = "",
  loginUrl = "/login",
  onReset,
}: ResetPasswordPageProps): ReactElement {
  const labels = useLabels(labelsProp, locale);
  const request = useFormRequest(labels.requestFailed);
  const [done, setDone] = useState<string | null>(null);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const onSubmit = submit(() => {
    void request.run(async () => {
      const status = await fortify.resetPassword({
        token,
        email,
        password,
        password_confirmation: confirmation,
      });
      if (onReset === undefined) {
        setDone(status ?? labels.passwordReset);
      } else {
        onReset(status);
      }
    });
  });

  if (done !== null) {
    return (
      <AuthCard
        title={labels.resetTitle}
        brand={brand}
        footer={<Link href={loginUrl}>{labels.backToSignIn}</Link>}
      >
        <Status message={done} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={labels.resetTitle}
      brand={brand}
      footer={<Link href={loginUrl}>{labels.backToSignIn}</Link>}
    >
      <form className="mosaic-auth-form" onSubmit={onSubmit} noValidate>
        <Field label={labels.email} required error={request.error("email")}>
          <TextField
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onValueChange={setEmail}
          />
        </Field>
        <Field label={labels.newPassword} required error={request.error("password")}>
          <PasswordField
            toggleLabel={labels.showPassword}
            name="password"
            autoComplete="new-password"
            value={password}
            onValueChange={setPassword}
            autoFocus
          />
        </Field>
        <Field label={labels.passwordConfirmation} required>
          <PasswordField
            toggleLabel={labels.showPassword}
            name="password_confirmation"
            autoComplete="new-password"
            value={confirmation}
            onValueChange={setConfirmation}
          />
        </Field>
        <Failure message={request.failure} />
        <Button type="submit" variant="primary" loading={request.pending} fullWidth>
          {labels.resetPassword}
        </Button>
      </form>
    </AuthCard>
  );
}

export interface ConfirmPasswordFormProps {
  fortify: FortifyClient;
  labels?: Partial<AuthLabels>;
  locale?: string;
  onConfirmed: () => void;
  autoFocus?: boolean;
}

export function ConfirmPasswordForm({
  fortify,
  labels: labelsProp,
  locale,
  onConfirmed,
  autoFocus = true,
}: ConfirmPasswordFormProps): ReactElement {
  const labels = useLabels(labelsProp, locale);
  const request = useFormRequest(labels.requestFailed);
  const [password, setPassword] = useState("");

  const onSubmit = submit(() => {
    void request.run(async () => {
      await fortify.confirmPassword(password);
      onConfirmed();
    });
  });

  return (
    <form className="mosaic-auth-form" onSubmit={onSubmit} noValidate>
      <Field label={labels.password} required error={request.error("password")}>
        <PasswordField
          toggleLabel={labels.showPassword}
          name="password"
          autoComplete="current-password"
          value={password}
          onValueChange={setPassword}
          autoFocus={autoFocus}
        />
      </Field>
      <Failure message={request.failure} />
      <Button type="submit" variant="primary" loading={request.pending} fullWidth>
        {labels.confirm}
      </Button>
    </form>
  );
}

export interface ConfirmPasswordPageProps extends AuthPageProps {
  redirectTo?: string;
}

export function ConfirmPasswordPage({
  fortify,
  labels: labelsProp,
  locale,
  brand,
  redirectTo = "/",
}: ConfirmPasswordPageProps): ReactElement {
  const labels = useLabels(labelsProp, locale);

  return (
    <AuthCard title={labels.confirmTitle} description={labels.confirmDescription} brand={brand}>
      <ConfirmPasswordForm
        fortify={fortify}
        labels={labels}
        onConfirmed={() => redirect(redirectTo)}
      />
    </AuthCard>
  );
}
