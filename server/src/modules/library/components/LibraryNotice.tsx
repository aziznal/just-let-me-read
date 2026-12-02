import { useEffect } from "react";

import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";
import { JlmrNotice } from "#/lib/ui/JlmrNotice.tsx";

import { constants_libraryNotice } from "../constants.ts";

type LibraryNoticeProps = {
  message: string | null;
  onDismiss: () => void;
};

export function LibraryNotice({ message, onDismiss }: LibraryNoticeProps) {
  useEffect(() => {
    if (message === null) return;
    const timer = setTimeout(onDismiss, constants_libraryNotice.VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (message === null) return null;
  return (
    <JlmrNotice
      actions={
        <JlmrButton variant="text" size="sm" className="font-semibold" onClick={onDismiss}>
          OK
        </JlmrButton>
      }
    >
      {message}
    </JlmrNotice>
  );
}
