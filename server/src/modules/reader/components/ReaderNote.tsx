type ReaderNoteProps = {
  text: string;
  actions: { label: string; onPress: () => void }[];
};

/** A note floating over the bottom of the pages, such as "Jumped from p. 12". */
export function ReaderNote({ text, actions }: ReaderNoteProps) {
  return (
    <div
      role="status"
      className="absolute bottom-8 left-1/2 z-note flex -translate-x-1/2 items-center gap-4 rounded-md bg-overlay px-4 py-2.5 text-overlay-fg shadow-lg"
    >
      <span>{text}</span>
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          className="cursor-pointer py-1 font-semibold underline"
          onClick={action.onPress}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
