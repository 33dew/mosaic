import { useSyncExternalStore } from "react";

export interface NavigateOptions {
  replace?: boolean;
}

export interface MosaicRouter {
  useUrl(): string;
  navigate(url: string, options?: NavigateOptions): void;
}

const navigationEvent = "mosaic:navigate";

function subscribe(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  window.addEventListener(navigationEvent, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(navigationEvent, callback);
  };
}

function currentUrl(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function createBrowserRouter(): MosaicRouter {
  return {
    useUrl: () => useSyncExternalStore(subscribe, currentUrl, () => "/"),
    navigate: (url, options = {}) => {
      if (options.replace === true) {
        window.history.replaceState(null, "", url);
      } else {
        window.history.pushState(null, "", url);
      }
      window.dispatchEvent(new Event(navigationEvent));
    },
  };
}

export interface MemoryRouter extends MosaicRouter {
  readonly history: readonly string[];
}

export function createMemoryRouter(initialUrl = "/"): MemoryRouter {
  const history = [initialUrl];
  const listeners = new Set<() => void>();
  const current = (): string => history.at(-1) ?? "/";
  const listen = (callback: () => void): (() => void) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
  };

  return {
    history,
    useUrl: () => useSyncExternalStore(listen, current, current),
    navigate: (url, options = {}) => {
      if (options.replace === true) {
        history.pop();
      }
      history.push(url);
      for (const listener of listeners) {
        listener();
      }
    },
  };
}
