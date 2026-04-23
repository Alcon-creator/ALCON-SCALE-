"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  ClipboardList,
  Package,
  Settings,
  UserCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = {
  href: string;
  label: string;
  Icon: LucideIcon;
};

const LEFT_TABS: Tab[] = [
  { href: "/agenda", label: "Agenda", Icon: Calendar },
  { href: "/pendientes", label: "Pendientes", Icon: ClipboardList },
];

const RIGHT_TABS_BASE: Tab[] = [
  { href: "/pedidos", label: "Pedidos", Icon: Package },
];

function isActive(pathname: string, href: string) {
  if (href === "/pedidos") {
    return (
      pathname.startsWith("/pedidos") &&
      !pathname.startsWith("/pedidos/nuevo")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function TabItem({ tab, active }: { tab: Tab; active: boolean }) {
  const { Icon } = tab;
  return (
    <Link
      href={tab.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors",
        active
          ? "text-primary"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
      <span>{tab.label}</span>
    </Link>
  );
}

interface TabBarProps {
  /** Viene del server layout — sin dependencia de hydratación */
  isAdmin: boolean;
}

export function TabBar({ isAdmin }: TabBarProps) {
  const pathname = usePathname();

  const lastTab: Tab = isAdmin
    ? { href: "/admin", label: "Admin", Icon: Settings }
    : { href: "/perfil", label: "Perfil", Icon: UserCircle };

  const rightTabs = [...RIGHT_TABS_BASE, lastTab];

  return (
    <nav
      role="navigation"
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <div className="relative mx-auto flex h-16 max-w-md items-stretch">
        {LEFT_TABS.map((t) => (
          <TabItem key={t.href} tab={t} active={isActive(pathname, t.href)} />
        ))}

        {/* Espaciador para el FAB (el FAB se renderiza fuera, en el layout) */}
        <div className="flex-1" aria-hidden />

        {rightTabs.map((t) => (
          <TabItem key={t.href} tab={t} active={isActive(pathname, t.href)} />
        ))}
      </div>
    </nav>
  );
}
