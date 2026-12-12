"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Menu,
  X,
  UserCircle,
  LogOut,
  ChevronDown,
  Heart,
  Store,
  Tag,
  Zap,
  Flame,
  BookOpen,
  HelpCircle,
  Calendar,
  Grid,
} from "lucide-react";
import Image from "next/image";
import { useSession, signOut } from "next-auth/react";
import dynamic from "next/dynamic";
import type { PrismaCategory, PrismaStore } from "@/types";
import { useWishlist } from "@/context/WishlistContext";
import { NotificationBell } from "@/components/layout/NotificationBell";

const GlobalSearchModal = dynamic(
  () =>
    import("@/components/ui/GlobalSearchModal").then(
      (mod) => mod.GlobalSearchModal,
    ),
  { ssr: false },
);

interface NavbarProps {
  categories?: PrismaCategory[];
  stores?: PrismaStore[];
}

export function Navbar({ categories = [], stores = [] }: NavbarProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");
  const profileRef = useRef<HTMLDivElement>(null);
  const { data: session, status } = useSession();
  const { totalSaved } = useWishlist();

  const navCategories = categories.length
    ? categories.filter((c) => !("parentId" in c && c.parentId)).slice(0, 12)
    : [
        { slug: "mobiles", name: "Mobiles" },
        { slug: "laptops", name: "Laptops" },
        { slug: "electronics", name: "Electronics" },
        { slug: "fashion", name: "Fashion" },
        { slug: "home-and-kitchen", name: "Home & Kitchen" },
      ];

  const navStores = stores.length
    ? stores.slice(0, 10)
    : [
        { slug: "amazon", name: "Amazon" },
        { slug: "flipkart", name: "Flipkart" },
        { slug: "myntra", name: "Myntra" },
        { slug: "ajio", name: "AJIO" },
        { slug: "croma", name: "Croma" },
      ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    if (q) {
      router.push(`/deal-finder?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/deal-finder");
    }
  };

  return (
    <>
      <header className="sticky top-0 w-full z-50 bg-[#0f2942] text-white border-b border-[#1b3b5a] shadow-sm">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-5">
          <div className="flex items-center justify-between gap-3 h-15">
            {/* Left: Mobile Menu + Brand */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 transition-colors"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>

              <Link
                href="/"
                className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2 shrink-0"
              >
                <Image
                  src="/logo.png"
                  alt="SmartNivad Logo"
                  width={30}
                  height={30}
                  className="object-contain rounded bg-white p-0.5"
                />
                <span>SmartNivad</span>
              </Link>
            </div>

            {/* Center: Desktop Primary Links */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] font-semibold text-slate-100 shrink-0"
            >
              <Link
                href="/deals?type=LIVE"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Live Deals
              </Link>
              <Link
                href="/deals?type=HOT"
                data-testid="nav-deals"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Hot Deals
              </Link>
              <Link
                href="/deal-finder"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Deal Finder
              </Link>
              <Link
                href="/coupons"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Coupons
              </Link>

              {/* Stores Dropdown */}
              <div className="relative group">
                <Link
                  href="/store"
                  className="flex items-center gap-1 hover:text-[#ffcc24] transition-colors py-2 whitespace-nowrap"
                >
                  Stores <ChevronDown size={13} className="opacity-70" />
                </Link>
                <div className="absolute top-full left-0 pt-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50">
                  <div className="bg-white text-slate-900 rounded-lg shadow-lg border border-slate-200 p-2 w-52 grid gap-0.5">
                    {navStores.map((s) => (
                      <Link
                        key={s.slug}
                        href={`/store/${s.slug}`}
                        className="px-3 py-1.5 text-xs font-medium rounded hover:bg-slate-100 hover:text-blue-700"
                      >
                        {s.name}
                      </Link>
                    ))}
                    <Link
                      href="/store"
                      className="px-3 py-1.5 text-xs font-bold text-blue-700 border-t border-slate-100 mt-1"
                    >
                      All Stores →
                    </Link>
                  </div>
                </div>
              </div>

              {/* Categories Dropdown */}
              <div className="relative group">
                <Link
                  href="/category"
                  className="flex items-center gap-1 hover:text-[#ffcc24] transition-colors py-2 whitespace-nowrap"
                >
                  Categories <ChevronDown size={13} className="opacity-70" />
                </Link>
                <div className="absolute top-full left-0 pt-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50">
                  <div className="bg-white text-slate-900 rounded-lg shadow-lg border border-slate-200 p-2 w-60 grid gap-0.5 max-h-80 overflow-y-auto">
                    {navCategories.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/category/${c.slug}`}
                        className="px-3 py-1.5 text-xs font-medium rounded hover:bg-slate-100 hover:text-blue-700"
                      >
                        {c.name}
                      </Link>
                    ))}
                    <Link
                      href="/category"
                      className="px-3 py-1.5 text-xs font-bold text-blue-700 border-t border-slate-100 mt-1"
                    >
                      All Categories →
                    </Link>
                  </div>
                </div>
              </div>

              <Link
                href="/sales"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Sales
              </Link>
              <Link
                href="/quiz-answers"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Quiz
              </Link>
              <Link
                href="/blog"
                className="hover:text-[#ffcc24] transition-colors whitespace-nowrap"
              >
                Blog
              </Link>
            </nav>

            {/* Right: Inline Search + Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-1 lg:flex-initial justify-end">
              <form
                onSubmit={handleHeaderSearch}
                className="hidden xl:flex items-center bg-white rounded-lg overflow-hidden border border-slate-300 w-48 2xl:w-64"
              >
                <input
                  type="search"
                  value={headerQuery}
                  onChange={(e) => setHeaderQuery(e.target.value)}
                  placeholder="Search deals, brands..."
                  aria-label="Search deals"
                  className="w-full px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="px-2.5 py-1.5 bg-[#ffcc24] text-slate-900 hover:bg-[#f5bd00] transition-colors"
                >
                  <Search size={15} />
                </button>
              </form>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Quick Search"
                data-testid="search-trigger"
                title="Quick Search (Ctrl+K)"
              >
                <Search size={18} />
              </button>

              <Link
                href="/wishlist"
                className="relative w-10 h-10 flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Wishlist"
              >
                <Heart size={19} />
                {totalSaved > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {totalSaved}
                  </span>
                )}
              </Link>

              <NotificationBell />

              <div className="relative">
                {status === "loading" ? (
                  <div className="w-10 h-10 rounded-lg bg-white/10 animate-pulse" />
                ) : session ? (
                  <div ref={profileRef}>
                    <button
                      type="button"
                      onClick={() => setProfileOpen(!profileOpen)}
                      aria-label="Account menu"
                      className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition-colors"
                    >
                      <UserCircle size={20} />
                    </button>

                    {profileOpen && (
                      <div className="absolute right-0 top-full mt-2 w-52 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                        <div className="px-4 py-2 border-b border-slate-100 mb-1">
                          <p className="text-sm font-bold truncate">
                            {session.user?.name || "Member"}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {session.user?.email}
                          </p>
                        </div>
                        <Link
                          href="/dashboard"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-700"
                        >
                          <UserCircle size={16} /> My Dashboard
                        </Link>
                        <Link
                          href="/profile"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-700"
                        >
                          <Heart size={16} /> Saved &amp; Alerts
                        </Link>
                        {session.user?.role === "admin" && (
                          <Link
                            href="/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-blue-700 font-semibold hover:bg-blue-50"
                          >
                            <Store size={16} /> Admin Panel
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => signOut()}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 text-left border-t border-slate-100 mt-1"
                        >
                          <LogOut size={16} /> Sign out
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="h-9 px-3 flex items-center justify-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
                    aria-label="Sign In"
                  >
                    <UserCircle size={17} />
                    <span className="hidden sm:inline">Sign In</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {searchOpen && (
        <GlobalSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="fixed inset-0 top-[60px] z-40 bg-white text-slate-900 lg:hidden overflow-y-auto border-t border-slate-200"
        >
          <div className="p-4 space-y-4 pb-24">
            <form onSubmit={handleHeaderSearch} className="flex gap-2">
              <input
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search deals, brands, coupons..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#0f2942] text-white text-sm font-bold"
              >
                Search
              </button>
            </form>

            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 px-2">
                Deals &amp; Discovery
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/deals"
                  onClick={() => setMobileMenuOpen(false)}
                  data-testid="nav-deals-mobile"
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Tag size={16} className="text-blue-700" /> All Deals
                </Link>
                <Link
                  href="/deals?type=LIVE"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Zap size={16} className="text-emerald-600" /> Live Deals
                </Link>
                <Link
                  href="/deals?type=HOT"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Flame size={16} className="text-red-600" /> Hot Deals
                </Link>
                <Link
                  href="/deal-finder"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Search size={16} className="text-blue-700" /> Deal Finder
                </Link>
                <Link
                  href="/coupons"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Tag size={16} className="text-amber-600" /> Coupons
                </Link>
                <Link
                  href="/sales"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Calendar size={16} className="text-purple-600" /> Sale Events
                </Link>
                <Link
                  href="/store"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Store size={16} className="text-slate-700" /> Stores
                </Link>
                <Link
                  href="/category"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <Grid size={16} className="text-slate-700" /> Categories
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 px-2">
                Content &amp; Account
              </h3>
              <div className="space-y-1">
                <Link
                  href="/quiz-answers"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-sm font-medium"
                >
                  <HelpCircle size={17} className="text-amber-600" /> Quiz
                  Answers
                </Link>
                <Link
                  href="/blog"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-sm font-medium"
                >
                  <BookOpen size={17} className="text-blue-700" /> Blog &amp;
                  Guides
                </Link>
                {!session && (
                  <div className="flex gap-2 pt-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 text-center py-2.5 rounded-lg bg-[#0f2942] text-white text-sm font-bold"
                    >
                      Log In / Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </nav>
      )}
    </>
  );
}
