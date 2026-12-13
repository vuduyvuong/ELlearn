"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  BookOpen,
  BookText,
  Camera,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Heart,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageSquarePlus,
  PenLine,
  Search,
  Settings,
  Shield,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { getQueuedSrsReviews } from "@/lib/offline-sync";
import { OxfordCrestIcon } from "@/components/english/OxfordMotifs";
import { WordSuggestInput } from "@/components/english/WordSuggestInput";
import type { ProgressSummary } from "@/types";
import { cn } from "@/lib/utils";

const DynamicCoachOliver = dynamic(
  () =>
    import("@/components/english/CoachOliverChatbox").then(
      (m) => m.CoachOliverChatbox,
    ),
  { ssr: false },
);

interface NavItem {
  href: string;
  label: string;
  mobileLabel?: string;
  icon: typeof Home;
  matchExact?: boolean;
  prefixes?: string[];
}

const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Trang chủ", mobileLabel: "Trang chủ", icon: Home, matchExact: true },
  {
    href: "/courses",
    label: "Lộ trình IELTS",
    mobileLabel: "Lộ trình",
    icon: GraduationCap,
    prefixes: ["/courses", "/lessons", "/dashboard"],
  },
  {
    href: "/vocabulary",
    label: "Từ vựng",
    mobileLabel: "Từ vựng",
    icon: BookOpen,
    prefixes: ["/vocabulary"],
  },
  {
    href: "/dictionary",
    label: "Tra từ điển",
    mobileLabel: "Từ điển",
    icon: Search,
    prefixes: ["/dictionary"],
  },
  {
    href: "/translate-image",
    label: "Dịch hình ảnh",
    mobileLabel: "Dịch ảnh",
    icon: Camera,
    prefixes: ["/translate-image"],
  },
  {
    href: "/grammar",
    label: "Ngữ pháp 4 tầng",
    mobileLabel: "Ngữ pháp",
    icon: PenLine,
    prefixes: ["/grammar"],
  },
  {
    href: "/phonics",
    label: "IPA · Roots · Phrasals",
    mobileLabel: "IPA Studio",
    icon: AudioLines,
    prefixes: ["/phonics"],
  },
  {
    href: "/reading",
    label: "Đọc & Dịch IELTS",
    mobileLabel: "Đọc & Dịch",
    icon: BookText,
    prefixes: ["/reading"],
  },
  {
    href: "/flashcard",
    label: "FSRS & Listening",
    mobileLabel: "Flashcard",
    icon: Layers,
    prefixes: ["/flashcard"],
  },
  {
    href: "/ielts/BAND_6",
    label: "Luyện đề IELTS",
    mobileLabel: "Đề thi",
    icon: ClipboardCheck,
    prefixes: ["/ielts", "/quiz"],
  },
  {
    href: "/contact",
    label: "Góp ý & Báo lỗi",
    mobileLabel: "Góp ý",
    icon: MessageSquarePlus,
    prefixes: ["/contact"],
  },
  {
    href: "/donate",
    label: "Ủng hộ dự án",
    mobileLabel: "Donate",
    icon: Heart,
    prefixes: ["/donate", "/pricing"],
  },
];

const MOBILE_DOCK_INDICES = [0, 1, 4, 6, 7];

export function AppShell({
  children,
  lessonSlug,
}: {
  children: React.ReactNode;
  lessonSlug?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [offline, setOffline] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);

  const { data: progressRes } = useQuery({
    queryKey: ["progress-summary-shell"],
    queryFn: () => apiGet<ProgressSummary>("/progress/summary", session?.accessToken),
    enabled: Boolean(session?.accessToken),
    staleTime: 45_000,
  });

  useEffect(() => {
    const syncNet = () => {
      setOffline(!navigator.onLine);
      setQueuedCount(getQueuedSrsReviews().length);
    };
    syncNet();
    window.addEventListener("online", syncNet);
    window.addEventListener("offline", syncNet);
    return () => {
      window.removeEventListener("online", syncNet);
      window.removeEventListener("offline", syncNet);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const isActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return (item.prefixes ?? [item.href]).some((p) => pathname.startsWith(p));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  const streakDays = progressRes?.data?.streakDays ?? 0;

  return (
    <div className="min-h-screen">
      {/* Desktop Hover-Expand Oxford Rail */}
      <aside
        onMouseEnter={() => setSidebarExpanded(true)}
        onMouseLeave={() => setSidebarExpanded(false)}
        className={cn(
          "oxford-rail-mat fixed top-0 left-0 z-40 hidden h-dvh flex-col overflow-hidden py-3 transition-all duration-200 lg:flex",
          sidebarExpanded
            ? "w-62 shadow-[16px_0_40px_-10px_rgba(16,34,61,0.35)]"
            : "w-[68px]",
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-1 px-2.5">
          <Link
            href="/"
            className="mb-2 flex shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-[#fffdf8]"
          >
            <OxfordCrestIcon className="h-9 w-9" />
            {sidebarExpanded && (
              <div className="min-w-0 overflow-hidden">
                <p className="font-editorial truncate text-base font-bold leading-tight">
                  ELlearn IELTS
                </p>
                <p className="truncate text-[10px] tracking-wider text-[#e8d4a2] uppercase">
                  Oxford Study Hall
                </p>
              </div>
            )}
          </Link>

          <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pb-2">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={!sidebarExpanded ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold transition-all",
                    active ? "oxford-nav-pill-active" : "oxford-nav-pill-idle",
                    !sidebarExpanded && "justify-center px-0",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {sidebarExpanded && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="shrink-0 space-y-0.5 border-t border-white/15 px-2.5 pt-2.5">
          {session?.user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold oxford-nav-pill-idle",
                !sidebarExpanded && "justify-center px-0",
              )}
            >
              <Shield className="h-4 w-4 shrink-0 text-[#f7e2b5]" />
              {sidebarExpanded && <span>Quản trị Admin</span>}
            </Link>
          )}
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold oxford-nav-pill-idle",
              !sidebarExpanded && "justify-center px-0",
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {sidebarExpanded && <span>Cài đặt & Hồ sơ</span>}
          </Link>
          {session?.user && (
            <button
              type="button"
              onClick={() => void signOut({ callbackUrl: "/" })}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold text-rose-200 hover:bg-white/10 cursor-pointer",
                !sidebarExpanded && "justify-center px-0",
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {sidebarExpanded && <span>Đăng xuất</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[68px]">
        <header className="sticky top-0 z-30 border-b border-[#dfd3bc] bg-[#f7f4ec]/90 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-[1720px] items-center justify-between gap-3 px-4 lg:h-16 lg:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-[#d5c7ad] bg-[#fffdf8] p-2 text-[#1b365d]"
                aria-label="Mở menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <Link href="/" className="flex items-center gap-2">
                <OxfordCrestIcon className="h-7 w-7" />
                <span className="font-editorial text-sm font-bold text-[#10223d]">
                  ELlearn IELTS
                </span>
              </Link>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="hidden max-w-md flex-1 sm:block"
            >
              <WordSuggestInput
                value={searchQuery}
                onChange={setSearchQuery}
                onSelectSuggestion={(word) => {
                  setSearchQuery("");
                  router.push(`/dictionary?word=${encodeURIComponent(word)}`);
                }}
                placeholder="Tra từ vựng IELTS, IPA, Phrasal Verbs... (Ctrl+K)"
                inputClassName="h-9 text-xs shadow-xs"
                showShortcutBadge
              />
            </form>

            <div className="flex items-center gap-2">
              {(offline || queuedCount > 0) && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                  <WifiOff className="h-3 w-3" />
                  {offline ? "Ngoại tuyến" : `Chờ đồng bộ ${queuedCount}`}
                </span>
              )}

              {session?.user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d5c7ad] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#10223d] hover:border-[#1b365d]"
                  >
                    <Flame className="h-3.5 w-3.5 text-[#8b2635]" />
                    <span>{streakDays}d</span>
                    <span className="hidden text-[#556070] sm:inline">
                      · {session.user.ieltsLevel.replace("_", " ")}
                    </span>
                  </Link>
                  <Link
                    href="/progress"
                    className="hidden items-center gap-1.5 rounded-xl bg-[#1b365d] px-3 py-1.5 text-xs font-bold text-[#fffdf8] hover:bg-[#132847] sm:inline-flex"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#f7e2b5]" />
                    {session.user.name || "Học viên"}
                  </Link>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="rounded-xl border border-[#d5c7ad] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#1b365d] hover:bg-[#efe7d6]"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-[#1b365d] px-3.5 py-1.5 text-xs font-bold text-[#fffdf8] hover:bg-[#132847]"
                  >
                    Học miễn phí
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1720px] flex-1 px-4 pt-5 pb-24 lg:px-6 lg:pb-12">
          <div className="animate-page-enter">{children}</div>
        </main>

        <footer className="hidden border-t border-[#e4dac5] bg-[#f2ece0]/70 py-5 text-xs text-[#556070] lg:block">
          <div className="mx-auto flex max-w-[1720px] flex-wrap items-center justify-between gap-3 pl-6 pr-60">
            <p className="font-medium text-[#162032]">
              © 2026 ELlearn IELTS — Nền tảng tự học IELTS Foundation → Band 8.0+ dành cho người Việt.
            </p>
            <div className="flex items-center gap-4 font-semibold">
              <Link href="/about" className="hover:text-[#1b365d]">Giới thiệu</Link>
              <Link href="/donate" className="hover:text-[#8b2635]">Ủng hộ</Link>
              <Link href="/terms" className="hover:text-[#1b365d]">Điều khoản</Link>
              <Link href="/privacy" className="hover:text-[#1b365d]">Quyền riêng tư</Link>
              <Link href="/contact" className="hover:text-[#1b365d]">Liên hệ</Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#10223d]/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="oxford-rail-mat relative z-10 flex h-dvh w-72 flex-col justify-between overflow-hidden p-4 text-[#fffdf8]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="mb-3 flex shrink-0 items-center justify-between">
                <div className="flex items-center gap-2">
                  <OxfordCrestIcon className="h-8 w-8" />
                  <span className="font-editorial text-base font-bold">ELlearn IELTS</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-2">
                {MAIN_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold",
                        active ? "oxford-nav-pill-active" : "oxford-nav-pill-idle",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="space-y-2 border-t border-white/15 pt-3 text-xs">
              <Link
                href="/search"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 oxford-nav-pill-idle"
              >
                <Search className="h-4 w-4" /> Tra cứu toàn kho
              </Link>
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 oxford-nav-pill-idle"
              >
                <Settings className="h-4 w-4" /> Cài đặt tài khoản
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Dock */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-[#d5c7ad] bg-[#fffdf8]/95 px-1 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        {MOBILE_DOCK_INDICES.map((idx) => {
          const item = MAIN_NAV[idx];
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition",
                active ? "text-[#1b365d]" : "text-[#6b7280]",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-[#8b2635]")} />
              <span className="truncate">{item.mobileLabel ?? item.label}</span>
            </Link>
          );
        })}
      </nav>

      <DynamicCoachOliver lessonSlug={lessonSlug} />
    </div>
  );
}
