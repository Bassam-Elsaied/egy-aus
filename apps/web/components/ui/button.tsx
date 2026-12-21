import { cva, type VariantProps } from 'class-variance-authority';
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition duration-200 disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-forest text-ivory hover:bg-[#0d2e20]',
        secondary: 'border border-forest/20 bg-white text-forest hover:bg-ivory',
        ghost: 'text-forest hover:bg-forest/5',
        danger: 'bg-[#7a2e24] text-ivory',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>
>(({ className, variant, ...props }, ref) => {
  return <button ref={ref} className={cn(buttonVariants({ variant }), className)} {...props} />;
});
Button.displayName = 'Button';
