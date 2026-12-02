import { type InputHTMLAttributes, useId } from "react";

type JlmrTextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export function JlmrTextField({ label, className = "", ...props }: JlmrTextFieldProps) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-small text-muted">
        {label}
      </label>
      <input
        id={id}
        className="h-control-lg rounded-md border border-border bg-background px-3 text-body text-foreground outline-none focus:border-foreground"
        {...props}
      />
    </div>
  );
}
