import * as React from "react";
import { cn } from "@/lib/utils";

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-2xl border border-[#FED7AA]/60 dark:border-[#27272A] bg-white dark:bg-[#121214] text-[#0F2A5C] dark:text-[#FAFAFA] shadow-[0_10px_25px_-5px_rgba(249,115,22,0.12),0_4px_10px_-4px_rgba(249,115,22,0.08)] hover:shadow-[0_22px_40px_-6px_rgba(249,115,22,0.22),0_10px_20px_-5px_rgba(249,115,22,0.14)] dark:shadow-[0_10px_25px_-5px_rgba(249,115,22,0.08),0_4px_12px_rgba(0,0,0,0.7)] dark:hover:shadow-[0_22px_40px_-6px_rgba(249,115,22,0.20),0_10px_20px_rgba(0,0,0,0.85)] hover:-translate-y-1.5 hover:scale-[1.015] hover:border-[#F97316]/50 dark:hover:border-[#F97316]/50 transition-all duration-300 ease-out",
      className
    )}
    {...props}
  />
));
Card.displayName = "Card";

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA] leading-tight",
      className
    )}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-[#475569] dark:text-[#A1A1AA]", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
