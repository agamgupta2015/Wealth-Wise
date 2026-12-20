"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  HeartPulse,
  ArrowLeftRight,
  Calculator,
  Target,
  Bot,
  BookOpen,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Cpu,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./AppShell.module.css";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number }>;
  badge?: string;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Financial Health", href: "/financial-health", icon: HeartPulse },
      { label: "Transactions", href: "/transactions", icon: ArrowLeftRight },
    ],
  },
  {
    title: "Plan & Simulate",
    items: [
      { label: "Investment Simulator", href: "/simulator", icon: Calculator },
      { label: "Financial Goals", href: "/goals", icon: Target },
    ],
  },
  {
    title: "Intelligence & Learn",
    items: [
      { label: "AI Assistant", href: "/assistant", icon: Bot, badge: "RAG" },
      { label: "Trust Ladder", href: "/trust", icon: ShieldCheck, badge: "NEW" },
      { label: "AI Autopilot", href: "/autopilot", icon: Cpu, badge: "MCP" },
      { label: "Learning Centre", href: "/learning", icon: BookOpen },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Profile & Portfolio", href: "/profile", icon: UserCircle },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useCurrentUser();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast("Signed out safely.", "info");
      router.push("/login");
      router.refresh();
    } catch {
      showToast("Failed to sign out. Please try again.", "error");
    } finally {
      setLoggingOut(false);
    }
  }

  const initials = (user?.name || "WW")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderNav = () => (
    <div className={styles.sidebarInner}>
      <div className={styles.brandRow}>
        <Link href="/dashboard" aria-label="WealthWise Dashboard">
          <BrandLogo showTagline />
        </Link>
        <button
          type="button"
          className={styles.mobileCloseBtn}
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className={styles.nav} aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className={styles.navGroup}>
            <div className={styles.navGroupTitle}>{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                >
                  <Icon size={18} />
                  <span className={styles.navLabel}>{item.label}</span>
                  {item.badge && <span className={styles.navBadge}>{item.badge}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.safetyPill}>
          <ShieldCheck size={14} />
          <span>Educational Wellness Platform</span>
        </div>
        <div className={styles.userCard}>
          <div className={styles.avatar}>{initials}</div>
          <div className={styles.userMeta}>
            <div className={styles.userName}>{user?.name || "Loading..."}</div>
            <div className={styles.userEmail}>{user?.email || ""}</div>
          </div>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={styles.shell}>
      {/* Desktop Sidebar */}
      <aside className={styles.sidebar}>{renderNav()}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className={styles.mobileOverlay} onClick={() => setMobileOpen(false)}>
          <aside className={styles.mobileDrawer} onClick={(e) => e.stopPropagation()}>
            {renderNav()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className={styles.mainColumn}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.menuBtn}
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={21} />
            </button>
            <div className={styles.mobileBrand}>
              <BrandLogo compact />
            </div>
            <div className={styles.statusPills}>
              <span
                style={{
                  fontSize: "0.86rem",
                  fontWeight: 600,
                  color: "#475569",
                }}
              >
                {user?.name ? `Welcome back, ${user.name.split(" ")[0]}` : "Paytm WealthWise"}
              </span>
            </div>
          </div>

          <div className={styles.topbarRight}>
            <Link
              href="/simulator"
              className={`ww-btn ww-btn-secondary ww-btn-sm ${styles.desktopOnlyAction}`}
            >
              <Calculator size={15} />
              <span>Simulators</span>
            </Link>
            <Link href="/assistant" className="ww-btn ww-btn-primary ww-btn-sm">
              <Bot size={15} />
              <span>Ask AI</span>
            </Link>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
