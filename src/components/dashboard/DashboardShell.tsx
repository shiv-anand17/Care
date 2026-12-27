import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouter, type LinkProps } from "@tanstack/react-router";
import { LogOut, Menu, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { signOutServerFn } from "@/lib/auth.server";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type NavItem = { to: NonNullable<LinkProps["to"]>; label: string; icon: LucideIcon; exact: boolean };

type DashboardShellProps = {
  roleLabel: string;
  userName: string;
  userDetail: string;
  initials: string;
  items: NavItem[];
  topBar?: ReactNode;
  children: ReactNode;
};

const itemClass =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
const activeClass =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium bg-primary text-primary-foreground shadow-soft";

export function DashboardShell({ roleLabel, userName, userDetail, initials, items, topBar, children }: DashboardShellProps) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const router = useRouter();

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await getSupabaseBrowserClient().auth.signOut().catch(() => undefined);
      await signOutServerFn().catch(() => undefined);
      await router.invalidate();
    } finally {
      setSigningOut(false);
      setOpen(false);
      await navigate({ to: "/" });
    }
  };

  const nav = (
    <nav className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1" aria-label={`${roleLabel} menu`}>
      {items.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={label}
          to={to}
          activeOptions={{ exact }}
          activeProps={{ className: activeClass }}
          inactiveProps={{ className: itemClass }}
          onClick={() => setOpen(false)}
        >
          <Icon className="size-5 shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex items-center gap-3 px-1">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="truncate text-xs text-muted-foreground">{userDetail}</p>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        disabled={signingOut}
        onClick={() => void handleLogout()}
        className="mt-3 w-full justify-start text-muted-foreground"
      >
        <LogOut className="size-4" />
        {signingOut ? "Logging out…" : "Log out"}
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-secondary/60 lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card p-5 lg:flex">
        <Link to="/" aria-label="Care home" className="mb-6 px-1">
          <Logo />
        </Link>
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {roleLabel}
        </p>
        {nav}
        {footer}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur-md lg:hidden">
          <Link to="/" aria-label="Care home">
            <Logo />
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-72 flex-col p-5">
              <SheetTitle className="px-1 pt-1">
                <Logo />
              </SheetTitle>
              <SheetDescription className="mb-2 mt-4 px-3 text-xs font-semibold uppercase tracking-wider">
                {roleLabel}
              </SheetDescription>
              {nav}
              {footer}
            </SheetContent>
          </Sheet>
        </header>

        {topBar}
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
