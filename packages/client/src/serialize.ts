type Scalar = string | number | boolean;

export interface SerializableQuery {
  include?: readonly string[] | undefined;
  fields?: Readonly<Record<string, readonly string[]>> | undefined;
  filter?: Readonly<Record<string, unknown>> | undefined;
  sort?: string | readonly string[] | undefined;
  search?: string | undefined;
  abilities?: boolean | undefined;
  range?: number | undefined;
  page?: Readonly<Record<string, string | number | null | undefined>> | undefined;
}

function scalar(value: Scalar): string {
  return typeof value === "boolean" ? (value ? "true" : "false") : String(value);
}

function isScalar(value: unknown): value is Scalar {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function list(value: unknown): string | null {
  if (Array.isArray(value)) {
    return value.filter(isScalar).map(scalar).join(",");
  }
  return isScalar(value) ? scalar(value) : null;
}

export function serializeQuery(query: SerializableQuery | undefined): string {
  if (query === undefined) {
    return "";
  }
  const params = new URLSearchParams();
  if (query.filter !== undefined) {
    for (const [field, condition] of Object.entries(query.filter)) {
      if (condition === undefined) {
        continue;
      }
      const direct = list(condition);
      if (direct !== null) {
        params.append(`filter[${field}]`, direct);
        continue;
      }
      if (typeof condition === "object" && condition !== null) {
        for (const [operator, value] of Object.entries(condition)) {
          const serialized = list(value);
          if (serialized !== null) {
            params.append(`filter[${field}][${operator}]`, serialized);
          }
        }
      }
    }
  }
  if (query.sort !== undefined) {
    const sort = typeof query.sort === "string" ? query.sort : query.sort.join(",");
    if (sort !== "") {
      params.append("sort", sort);
    }
  }
  if (query.include !== undefined && query.include.length > 0) {
    params.append("include", query.include.join(","));
  }
  if (query.fields !== undefined) {
    for (const [resource, fields] of Object.entries(query.fields)) {
      params.append(`fields[${resource}]`, fields.join(","));
    }
  }
  if (query.search !== undefined && query.search !== "") {
    params.append("search", query.search);
  }
  if (query.abilities === true) {
    params.append("abilities", "1");
  }
  if (query.range !== undefined) {
    params.append("range", String(query.range));
  }
  if (query.page !== undefined) {
    for (const [key, value] of Object.entries(query.page)) {
      if (value !== undefined) {
        params.append(`page[${key}]`, value === null ? "" : String(value));
      }
    }
  }
  const serialized = params
    .toString()
    .replaceAll("%5B", "[")
    .replaceAll("%5D", "]")
    .replaceAll("%2C", ",");
  return serialized === "" ? "" : `?${serialized}`;
}

function hasBlob(value: unknown): boolean {
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.some(hasBlob);
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value).some(hasBlob);
  }
  return false;
}

function appendForm(form: FormData, key: string, value: unknown): void {
  if (value === undefined) {
    return;
  }
  if (value === null) {
    form.append(key, "");
  } else if (value instanceof Blob) {
    form.append(key, value);
  } else if (typeof value === "boolean") {
    form.append(key, value ? "1" : "0");
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => {
      appendForm(form, `${key}[${index}]`, item);
    });
  } else if (typeof value === "object") {
    for (const [child, item] of Object.entries(value)) {
      appendForm(form, `${key}[${child}]`, item);
    }
  } else {
    form.append(key, String(value));
  }
}

export function serializeBody(
  body: object,
  method: string,
): { body: string | FormData; method: string; json: boolean } {
  if (!hasBlob(body)) {
    return { body: JSON.stringify(body), method, json: true };
  }
  const form = new FormData();
  for (const [key, value] of Object.entries(body)) {
    appendForm(form, key, value);
  }
  if (method !== "POST") {
    form.append("_method", method);
  }
  return { body: form, method: "POST", json: false };
}
