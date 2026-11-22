import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const pillVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-[#EFF6FF] text-[#2563EB]",
        subject: "bg-[#EFF6FF] text-[#2563EB]",
        language: "bg-[#F1F5F9] text-[#475569]",
        status: "bg-[#DCFCE7] text-[#166534]",
        challenge: "bg-[#FEF9C3] text-[#854D0E]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export type PillProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof pillVariants>;

const Pill = React.forwardRef<HTMLSpanElement, PillProps>(
  ({ className, variant, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(pillVariants({ variant, className }))}
      {...props}
    />
  )
);
Pill.displayName = "Pill";

export { Pill, pillVariants };
