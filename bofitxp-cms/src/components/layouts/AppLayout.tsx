import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Package,
  Users,
  UsersIcon,
  ExternalLink,
  LayoutDashboardIcon,
  LogOut,
  Menu,
  X,
  HelpCircle,
  Crown,
  type LucideIcon,
} from "lucide-react";

import { ThemeToggle } from "../ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/useAuth";
import { cn } from "@/libs/utils";

// Types
export interface AppNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface AppNavGroup {
  title: string;
  items: AppNavItem[];
}

// Navigation configuration
export const AppNavGroups: AppNavGroup[] = [
  {
    title: "Dashboard",
    items: [{ label: "Dashboards", href: "/", icon: LayoutDashboardIcon }],
  },
  {
    title: "Account",
    items: [
      { label: "Users", href: "/users", icon: Users },
      {
        label: "Subscribed User",
        href: "/subscribed-users",
        icon: Crown,
      },
      // { label: "Customers", href: "/customers", icon: UsersIcon },
      { label: "FAQ", href: "/faq", icon: HelpCircle },
    ],
  },
];

const allNavItems = AppNavGroups.flatMap((g) => g.items);

function getPageTitle(pathname: string) {
  return (
    allNavItems.find(
      (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
    )?.label ?? "Dashboard"
  );
}

// Brand
function Brand() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        aria-hidden
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
      >
        B
      </span>
      <span className="font-display text-base font-semibold">BofitXP</span>
      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
        App
      </span>
    </Link>
  );
}

// Sidebar
function AppSidebar({
  user,
  onNavigate,
  onClose,
}: {
  user: { name: string; email: string };
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-card">
      {/* Brand row */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b px-4 lg:h-16">
        <Brand />
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close menu"
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        {AppNavGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {group.title}
            </p>

            <ul className="space-y-1">
              {group.items.map(({ label, href, icon: Icon }) => (
                <li key={href}>
                  <NavLink
                    to={href}
                    end={href === "/"}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden
                            className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                          />
                        )}
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 space-y-2 border-t p-3">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          View site
        </Link>

        <div className="flex items-center gap-3 rounded-lg border bg-background/50 p-2.5">
          <div
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-tight">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main Layout
export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { user: authUser, logout } = useAuth();

  const user = {
    name: authUser?.fullName ?? "Admin",
    email: authUser?.email ?? "",
  };

  // Close mobile sidebar when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r lg:block">
        <AppSidebar user={user} />
      </aside>

      {/* Right column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 sm:px-6 lg:h-16">
          {/* Mobile menu trigger */}
          <div className="lg:hidden">
            <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </DialogTrigger>

              <DialogPortal>
                <DialogOverlay />
                <DialogPrimitive.Content
                  aria-describedby={undefined}
                  className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r shadow-xl duration-200 ease-out data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left motion-reduce:animate-none"
                >
                  <DialogPrimitive.Title className="sr-only">
                    Navigation menu
                  </DialogPrimitive.Title>
                  <AppSidebar
                    user={user}
                    onNavigate={() => setMobileOpen(false)}
                    onClose={() => setMobileOpen(false)}
                  />
                </DialogPrimitive.Content>
              </DialogPortal>
            </Dialog>
          </div>

          {/* Page title */}
          <h1 className="truncate text-base font-semibold sm:text-lg">
            {getPageTitle(pathname)}
          </h1>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Page content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-y-auto focus:outline-none"
        >
          <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
