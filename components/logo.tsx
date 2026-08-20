import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold text-ink">
      <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white">
        <BriefcaseBusiness className="size-5" aria-hidden="true" />
      </span>
      <span>LocalShift</span>
    </Link>
  );
}
