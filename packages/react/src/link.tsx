import type { AnchorHTMLAttributes, MouseEvent, ReactElement, Ref } from "react";
import { usePanel } from "./context.tsx";

export interface PanelLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  ref?: Ref<HTMLAnchorElement>;
}

export function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function PanelLink({ href, onClick, target, ...props }: PanelLinkProps): ReactElement {
  const { navigate } = usePanel();

  return (
    <a
      {...props}
      href={href}
      target={target}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && target === undefined && isPlainClick(event)) {
          event.preventDefault();
          navigate(href);
        }
      }}
    />
  );
}
