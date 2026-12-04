type ReaderNoteProps = {
  text: string;
  actions: { label: string; onPress: () => void }[];
};

/** A note floating over the bottom of the pages, such as "Jumped from p. 12". */
export function ReaderNote({ text, actions }: ReaderNoteProps) {
  return (
    <div
      role="status"
      // Centering with `inset-x-4 mx-auto w-fit` lets the note grow to the screen width minus a margin (CONVENTIONS.md S6).
      className="absolute inset-x-4 bottom-12 z-note mx-auto flex w-fit max-w-md flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-md bg-overlay px-4 py-2.5 text-center text-overlay-fg shadow-lg"
    >
      <span className="min-w-0 break-words">{text}</span>
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          className="cursor-pointer py-1 font-semibold whitespace-nowrap underline"
          onClick={action.onPress}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
