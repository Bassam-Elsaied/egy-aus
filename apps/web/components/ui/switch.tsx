import * as SwitchPrimitive from '@radix-ui/react-switch';

export function Switch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="relative flex items-center justify-between gap-3 font-bold text-forest [&>input]:left-0 [&>input]:transform-none!">
      <span>{label}</span>
      <SwitchPrimitive.Root
        type="button"
        aria-label={label}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="relative flex h-7 w-12 shrink-0 items-center rounded-full bg-line px-0.5 data-[state=checked]:bg-forest"
      >
        <SwitchPrimitive.Thumb className="block size-6 rounded-full bg-white transition data-[state=checked]:-translate-x-5" />
      </SwitchPrimitive.Root>
    </label>
  );
}
