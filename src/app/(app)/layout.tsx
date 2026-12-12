import { BottomNav } from "@/components/bottom-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto w-full max-w-lg px-5 pb-32 pt-[max(1.5rem,env(safe-area-inset-top))]">{children}</main>
      <BottomNav />
    </>
  );
}
