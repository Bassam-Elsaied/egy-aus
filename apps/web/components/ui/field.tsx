import * as Label from '@radix-ui/react-label';
import { cloneElement, InputHTMLAttributes, isValidElement, ReactElement, TextareaHTMLAttributes, useId } from 'react';
import { cn } from '@/lib/utils';

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5 text-sm font-semibold text-forest">
      <Label.Root htmlFor={id}>{label}</Label.Root>
      <div className="grid gap-1.5 [&_input]:w-full [&_textarea]:w-full [&_select]:w-full">
        {isValidElement(children) ? cloneElement(children as ReactElement<{ id?: string }>, { id }) : children}
      </div>
      {error ? (
        <span id={`${id}-error`} className="font-medium text-[#7a2e24]" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'min-h-11 rounded-2xl border border-line bg-white px-3 py-2.5 font-medium text-ink',
        props.className,
      )}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        'min-h-28 rounded-2xl border border-line bg-white px-3 py-2.5 font-medium text-ink',
        props.className,
      )}
    />
  );
}
