import { MosaicError, toError } from "./errors.ts";
import { type SerializableQuery, serializeBody, serializeQuery } from "./serialize.ts";

export interface TransportOptions {
  baseUrl?: string;
  fetch?: typeof fetch;
  headers?: Record<string, string> | (() => Record<string, string>);
  credentials?: RequestCredentials;
  locale?: string | (() => string);
}

export interface RequestOptions {
  query?: SerializableQuery;
  body?: object;
  envelope?: boolean;
}

export type Request = <T>(method: string, path: string, options?: RequestOptions) => Promise<T>;

function unwrap<T>(body: unknown): T {
  if (typeof body === "object" && body !== null && "data" in body) {
    return body.data as T;
  }
  throw new MosaicError(200, body, "The response is missing the data envelope");
}

export function createTransport(options: TransportOptions): Request {
  const fetcher = options.fetch ?? globalThis.fetch.bind(globalThis);
  const baseUrl = (options.baseUrl ?? "").replace(/\/+$/, "");

  return async function request<T>(
    method: string,
    path: string,
    requestOptions: RequestOptions = {},
  ): Promise<T> {
    const locale = typeof options.locale === "function" ? options.locale() : options.locale;
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(locale === undefined || locale === "" ? {} : { "Accept-Language": locale }),
      ...(typeof options.headers === "function" ? options.headers() : options.headers),
    };
    const init: RequestInit = { method, headers };
    if (requestOptions.body !== undefined) {
      const serialized = serializeBody(requestOptions.body, method);
      init.method = serialized.method;
      init.body = serialized.body;
      if (serialized.json) {
        headers["Content-Type"] = "application/json";
      }
    }
    if (options.credentials !== undefined) {
      init.credentials = options.credentials;
    }

    const response = await fetcher(
      `${baseUrl}${path}${serializeQuery(requestOptions.query)}`,
      init,
    );
    if (response.status === 204) {
      return undefined as T;
    }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw toError(response.status, body);
    }
    return requestOptions.envelope === false ? (body as T) : unwrap<T>(body);
  };
}
