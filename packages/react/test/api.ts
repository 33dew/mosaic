import type { Page } from "@mosaickit/client";

export interface ApiRequest {
  method: string;
  url: URL;
  body: unknown;
}

export type ApiHandler = (request: ApiRequest) => { status?: number; body?: unknown } | undefined;

export interface FakeApi {
  fetch: typeof fetch;
  requests: ApiRequest[];
  find(method: string, path: string): ApiRequest[];
}

export function fakeApi(handler: ApiHandler): FakeApi {
  const requests: ApiRequest[] = [];

  const fetcher = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
    );
    let method = init?.method ?? "GET";
    let body: unknown = null;
    if (typeof init?.body === "string") {
      body = JSON.parse(init.body);
    } else if (init?.body instanceof FormData) {
      body = Object.fromEntries(init.body.entries());
      const override = init.body.get("_method");
      if (typeof override === "string") {
        method = override;
      }
    }
    const request = { method, url, body };
    requests.push(request);
    const response = handler(request) ?? { status: 404, body: { message: "Not found" } };
    const status = response.status ?? 200;
    return new Response(status === 204 ? null : JSON.stringify(response.body ?? null), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };

  return {
    fetch: fetcher as typeof fetch,
    requests,
    find: (method, path) =>
      requests.filter((request) => request.method === method && request.url.pathname === path),
  };
}

export function page<T>(data: T[], total: number = data.length): Page<T> {
  return {
    data,
    meta: { current_page: 1, per_page: 25, total, last_page: 1, from: 1, to: data.length },
    links: { first: "", prev: null, next: null, last: "" },
  };
}
