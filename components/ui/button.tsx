import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
const variants = cva("button", {
  variants: { variant: { default: "primary", outline: "" } },
  defaultVariants: { variant: "outline" },
});
export function Button({
  asChild = false,
  variant = "outline",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: "default" | "outline";
}) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={[variants({ variant }), className].join(" ")}
      {...props}
    />
  );
}
