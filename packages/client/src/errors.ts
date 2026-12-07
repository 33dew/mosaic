export type FieldErrors<T> = { [K in keyof T & string]?: string[] } & Record<string, string[]>;

export class MosaicError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown, message?: string) {
    super(message ?? `Mosaic request failed with status ${status}`);
    this.name = "MosaicError";
    this.status = status;
    this.body = body;
  }
}

export class MosaicValidationError<T = Record<string, unknown>> extends MosaicError {
  readonly errors: FieldErrors<T>;

  constructor(body: unknown, message: string, errors: Record<string, string[]>) {
    super(422, body, message);
    this.name = "MosaicValidationError";
    this.errors = errors as FieldErrors<T>;
  }

  first(field: keyof T & string): string | undefined;
  first(field: string): string | undefined;
  first(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

export class MosaicQueryError extends MosaicError {
  readonly errors: Record<string, string[]>;

  constructor(body: unknown, message: string, errors: Record<string, string[]>) {
    super(400, body, message);
    this.name = "MosaicQueryError";
    this.errors = errors;
  }
}

export function isValidationError<T = Record<string, unknown>>(
  error: unknown,
): error is MosaicValidationError<T> {
  return error instanceof MosaicValidationError;
}

function errorBag(body: unknown): { message: string; errors: Record<string, string[]> } | null {
  if (typeof body !== "object" || body === null || !("errors" in body)) {
    return null;
  }
  const { errors } = body;
  const message = "message" in body && typeof body.message === "string" ? body.message : "";
  if (typeof errors !== "object" || errors === null) {
    return null;
  }
  const bag: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(errors)) {
    if (Array.isArray(value)) {
      bag[key] = value.filter((item): item is string => typeof item === "string");
    }
  }
  return { message, errors: bag };
}

export function toError(status: number, body: unknown): MosaicError {
  const bag = errorBag(body);
  if (status === 422 && bag !== null) {
    return new MosaicValidationError(body, bag.message, bag.errors);
  }
  if (status === 400 && bag !== null) {
    return new MosaicQueryError(body, bag.message, bag.errors);
  }
  const message =
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
      ? body.message
      : undefined;
  return new MosaicError(status, body, message);
}
