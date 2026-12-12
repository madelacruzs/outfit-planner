import { Shirt } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="mb-3 flex size-16 items-center justify-center rounded-full bg-accent text-white">
          <Shirt className="size-8" aria-hidden />
        </span>
        <p className="font-display text-3xl font-semibold tracking-tight">Mi Armario</p>
        <p className="mt-1 text-muted">Tu outfit para cada día, según el clima</p>
      </div>
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">{children}</div>
    </main>
  );
}
