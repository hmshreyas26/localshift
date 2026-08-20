import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPay(
  minimum: number,
  maximum: number | null,
  currency = "EUR",
  period = "hour",
) {
  const formatter = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
  const range = maximum
    ? `${formatter.format(minimum)}–${formatter.format(maximum)}`
    : `From ${formatter.format(minimum)}`;
  return `${range}/${period}`;
}
