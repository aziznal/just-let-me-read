import type { ReactNode } from "react";

type JlmrNoticeProps = {
  children: ReactNode;
  /** Buttons at the end of the bar, such as "OK". */
  actions?: ReactNode;
};

export function JlmrNotice({ children, actions }: JlmrNoticeProps) {
  return (
    <div role="status" className="flex items-center gap-4 border-b border-border bg-surface px-4 py-3 text-surface-fg">
      <div className="flex-1">{children}</div>
      {actions}
    </div>
  );
}
