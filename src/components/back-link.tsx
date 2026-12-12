import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-2 mb-3 inline-flex h-12 items-center gap-1 rounded-full pl-1 pr-4 text-base font-bold text-muted hover:bg-soft hover:text-ink"
    >
      <ChevronLeft className="size-6" aria-hidden />
      {children}
    </Link>
  );
}
