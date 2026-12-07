import {
  type FortifyClient,
  type FortifyUser,
  isPasswordConfirmationRequired,
} from "@mosaickit/client";
import { type UseQueryResult, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  DescriptionList,
  Field,
  Heading,
  Modal,
  PasswordField,
  PinInput,
  Skeleton,
  toast,
} from "@tesseraui/react";
import { type FormEvent, type ReactElement, type ReactNode, useId, useState } from "react";
import { ConfirmPasswordForm } from "./auth.tsx";
import { usePanel } from "./context.tsx";
import { useFormRequest } from "./form-request.ts";
import type { PanelLabels } from "./labels.ts";

const accountUserKey = ["mosaic", "__account"] as const;

type Confirmable = (task: () => Promise<void>) => Promise<void>;

export function useAccountUser(fortify: FortifyClient): UseQueryResult<FortifyUser, Error> {
  return useQuery({ queryKey: accountUserKey, queryFn: () => fortify.user() });
}

export function AccountPage(): ReactElement {
  const { auth, labels, locale } = usePanel();
  const [pending, setPending] = useState<(() => Promise<void>) | null>(null);

  if (auth === null) {
    throw new Error("AccountPage needs the auth option of <MosaicPanel>.");
  }

  const withConfirmation: Confirmable = async (task) => {
    try {
      await task();
    } catch (error) {
      if (!isPasswordConfirmationRequired(error)) {
        throw error;
      }
      setPending(() => task);
    }
  };

  return (
    <section className="mosaic-page" aria-labelledby="mosaic-account-title">
      <header className="mosaic-page-header">
        <Heading level={1} id="mosaic-account-title">
          {labels.account}
        </Heading>
      </header>
      <Profile fortify={auth.client} labels={labels} />
      <PasswordSection fortify={auth.client} labels={labels} />
      <TwoFactorSection fortify={auth.client} labels={labels} confirm={withConfirmation} />
      <Modal
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
          }
        }}
        title={labels.confirmPasswordTitle}
        closeLabel={labels.close}
        description={labels.confirmPasswordDescription}
      >
        <ConfirmPasswordForm
          fortify={auth.client}
          locale={locale}
          labels={{
            ...auth.labels,
            password: labels.currentPassword,
            confirm: labels.confirm,
            showPassword: labels.showPassword,
          }}
          onConfirmed={() => {
            const task = pending;
            setPending(null);
            if (task !== null) {
              void task().catch(() => toast.error(labels.requestFailed));
            }
          }}
        />
      </Modal>
    </section>
  );
}

function Section({
  title,
  description,
  aside,
  children,
}: {
  title: string;
  description?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}): ReactElement {
  const id = useId();

  return (
    <Card className="mosaic-card mosaic-account-section" aria-labelledby={id}>
      <div className="mosaic-account-heading">
        <Heading level={2} size="lg" id={id}>
          {title}
        </Heading>
        {aside}
      </div>
      {description === undefined ? null : (
        <p className="mosaic-account-description">{description}</p>
      )}
      {children}
    </Card>
  );
}

function Profile({ fortify, labels }: { fortify: FortifyClient; labels: PanelLabels }) {
  const user = useAccountUser(fortify);

  return (
    <Section title={labels.profile}>
      {user.data === undefined ? (
        <Skeleton height={48} />
      ) : (
        <DescriptionList
          items={[
            { term: labels.name, description: user.data.name },
            { term: labels.email, description: user.data.email },
          ]}
        />
      )}
    </Section>
  );
}

function PasswordSection({ fortify, labels }: { fortify: FortifyClient; labels: PanelLabels }) {
  const request = useFormRequest(labels.requestFailed);
  const empty = { current_password: "", password: "", password_confirmation: "" };
  const [values, setValues] = useState(empty);
  const set = (key: keyof typeof empty) => (value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void request
      .run(() => fortify.updatePassword(values))
      .then((ok) => {
        if (ok) {
          setValues(empty);
          toast.success(labels.passwordUpdated);
        }
      });
  };

  return (
    <Section title={labels.changePassword}>
      <form className="mosaic-fields mosaic-account-form" onSubmit={onSubmit} noValidate>
        <Field label={labels.currentPassword} required error={request.error("current_password")}>
          <PasswordField
            toggleLabel={labels.showPassword}
            autoComplete="current-password"
            value={values.current_password}
            onValueChange={set("current_password")}
          />
        </Field>
        <Field label={labels.newPassword} required error={request.error("password")}>
          <PasswordField
            toggleLabel={labels.showPassword}
            autoComplete="new-password"
            value={values.password}
            onValueChange={set("password")}
          />
        </Field>
        <Field label={labels.passwordConfirmation} required>
          <PasswordField
            toggleLabel={labels.showPassword}
            autoComplete="new-password"
            value={values.password_confirmation}
            onValueChange={set("password_confirmation")}
          />
        </Field>
        {request.failure === null ? null : <p role="alert">{request.failure}</p>}
        <div className="mosaic-form-actions">
          <Button type="submit" variant="primary" loading={request.pending}>
            {labels.save}
          </Button>
        </div>
      </form>
    </Section>
  );
}

interface TwoFactorSetup {
  svg: string;
  secret: string;
}

function TwoFactorSection({
  fortify,
  labels,
  confirm,
}: {
  fortify: FortifyClient;
  labels: PanelLabels;
  confirm: Confirmable;
}): ReactElement {
  const queryClient = useQueryClient();
  const user = useAccountUser(fortify);
  const request = useFormRequest(labels.requestFailed);
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const enabled = typeof user.data?.two_factor_confirmed_at === "string";

  const refresh = (): Promise<void> => queryClient.invalidateQueries({ queryKey: accountUserKey });
  const guarded = (task: () => Promise<void>): void => {
    setBusy(true);
    void confirm(task)
      .catch(() => toast.error(labels.requestFailed))
      .finally(() => setBusy(false));
  };

  const enable = (): void =>
    guarded(async () => {
      await fortify.enableTwoFactor();
      const [qr, secret] = await Promise.all([
        fortify.twoFactorQrCode(),
        fortify.twoFactorSecretKey(),
      ]);
      setCode("");
      setCodes(null);
      setSetup({ svg: qr.svg, secret });
    });

  const finish = (value: string): void => {
    void request
      .run(() => fortify.confirmTwoFactor(value))
      .then(async (ok) => {
        if (ok) {
          setSetup(null);
          setCodes(await fortify.recoveryCodes());
          await refresh();
          toast.success(labels.twoFactorEnabled);
        }
      });
  };

  const disable = (): void =>
    guarded(async () => {
      await fortify.disableTwoFactor();
      setCodes(null);
      await refresh();
    });

  const showCodes = (): void =>
    guarded(async () => {
      setCodes(await fortify.recoveryCodes());
    });

  const regenerate = (): void =>
    guarded(async () => {
      await fortify.regenerateRecoveryCodes();
      setCodes(await fortify.recoveryCodes());
    });

  return (
    <Section
      title={labels.twoFactor}
      description={labels.twoFactorDescription}
      aside={
        user.data === undefined ? null : (
          <Badge tone={enabled ? "success" : "neutral"}>
            {enabled ? labels.twoFactorOn : labels.twoFactorOff}
          </Badge>
        )
      }
    >
      {setup === null ? null : (
        <div className="mosaic-two-factor-setup">
          <p>{labels.twoFactorScan}</p>
          <img
            className="mosaic-two-factor-qr"
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(setup.svg)}`}
            alt={labels.twoFactorQrCode}
            width={192}
            height={192}
          />
          <p>
            {labels.twoFactorSetupKey}: <code>{setup.secret}</code>
          </p>
          <form
            className="mosaic-fields"
            onSubmit={(event) => {
              event.preventDefault();
              finish(code);
            }}
            noValidate
          >
            <Field label={labels.twoFactorCode} required error={request.error("code")}>
              <PinInput
                length={6}
                type="numeric"
                value={code}
                onValueChange={setCode}
                onComplete={finish}
                autoFocus
              />
            </Field>
            <div className="mosaic-form-actions">
              <Button type="submit" variant="primary" loading={request.pending}>
                {labels.confirm}
              </Button>
              <Button variant="ghost" onClick={disable}>
                {labels.cancel}
              </Button>
            </div>
          </form>
        </div>
      )}
      {codes === null ? null : (
        <div className="mosaic-recovery-codes">
          <p>{labels.recoveryCodesHint}</p>
          <ul aria-label={labels.recoveryCodes}>
            {codes.map((recoveryCode) => (
              <li key={recoveryCode}>
                <code>{recoveryCode}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
      {setup !== null || user.data === undefined ? null : (
        <div className="mosaic-form-actions">
          {enabled ? (
            <>
              {codes === null ? (
                <Button variant="secondary" onClick={showCodes} disabled={busy}>
                  {labels.showRecoveryCodes}
                </Button>
              ) : (
                <Button variant="secondary" onClick={regenerate} disabled={busy}>
                  {labels.regenerateRecoveryCodes}
                </Button>
              )}
              <Button variant="danger" onClick={disable} disabled={busy}>
                {labels.disableTwoFactor}
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={enable} loading={busy}>
              {labels.enableTwoFactor}
            </Button>
          )}
        </div>
      )}
    </Section>
  );
}
