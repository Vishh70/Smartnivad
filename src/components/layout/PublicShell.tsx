"use client";

import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { BottomNav } from "@/components/layout/BottomNav";
import type { PrismaCategory, PrismaStore } from "@/types";

function MainSlot({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function Footer({ currentYear }: { currentYear: number }) {
  return (
    <footer className="bg-[#0f2942] text-slate-200 border-t border-[#1b3b5a] pt-10 pb-24 lg:pb-10 mt-auto relative z-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 pb-8 border-b border-white/10">
          {/* Brand Column */}
          <div className="col-span-2 sm:col-span-1">
            <Link
              href="/"
              className="text-xl font-black text-white inline-flex items-center gap-2 mb-2"
            >
              <span className="w-7 h-7 rounded bg-[#ffcc24] text-slate-900 flex items-center justify-center text-xs font-black">
                SN
              </span>
              SmartNivad
            </Link>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Deals, discounts, verified coupons and price tracking across
              India&apos;s trusted online stores.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://t.me/SmartNivad"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/30 text-xs font-semibold hover:bg-sky-500/30"
              >
                Telegram
              </a>
              <a
                href="https://www.instagram.com/smartnivad?igsh=MW1ldnFwNXVlczh0OQ=="
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded bg-pink-500/20 text-pink-200 border border-pink-400/30 text-xs font-semibold hover:bg-pink-500/30"
              >
                Instagram
              </a>
            </div>
          </div>

          {/* Deals & Tools */}
          <div>
            <h2 className="text-xs font-bold text-[#ffcc24] uppercase tracking-wider mb-3">
              Deals &amp; Tools
            </h2>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/deals?type=LIVE" className="hover:text-white">
                  Live Deals
                </Link>
              </li>
              <li>
                <Link href="/deals?type=HOT" className="hover:text-white">
                  Hot Deals
                </Link>
              </li>
              <li>
                <Link href="/deal-finder" className="hover:text-white">
                  Deal Finder
                </Link>
              </li>
              <li>
                <Link href="/coupons" className="hover:text-white">
                  Coupons
                </Link>
              </li>
              <li>
                <Link href="/sales" className="hover:text-white">
                  Sale Events
                </Link>
              </li>
              <li>
                <Link href="/quiz-answers" className="hover:text-white">
                  Quiz Answers
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-white">
                  Buying Guides
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-white">
                  Compare Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Stores & Categories */}
          <div>
            <h2 className="text-xs font-bold text-[#ffcc24] uppercase tracking-wider mb-3">
              Popular Stores
            </h2>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/store/amazon" className="hover:text-white">
                  Amazon Offers
                </Link>
              </li>
              <li>
                <Link href="/store/flipkart" className="hover:text-white">
                  Flipkart Offers
                </Link>
              </li>
              <li>
                <Link href="/store/myntra" className="hover:text-white">
                  Myntra Deals
                </Link>
              </li>
              <li>
                <Link href="/store/ajio" className="hover:text-white">
                  AJIO Deals
                </Link>
              </li>
              <li>
                <Link href="/store/croma" className="hover:text-white">
                  Croma Deals
                </Link>
              </li>
              <li>
                <Link href="/store" className="hover:text-white font-semibold">
                  All Stores →
                </Link>
              </li>
              <li>
                <Link
                  href="/category"
                  className="hover:text-white font-semibold"
                >
                  All Categories →
                </Link>
              </li>
              <li>
                <Link href="/brand" className="hover:text-white font-semibold">
                  All Brands →
                </Link>
              </li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <h2 className="text-xs font-bold text-[#ffcc24] uppercase tracking-wider mb-3">
              Information
            </h2>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/affiliate-disclosure" className="hover:text-white">
                  Affiliate Disclosure
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-white">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/sitemap-directory" className="hover:text-white">
                  Site Navigation
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300 text-center sm:text-left">
          <p>
            Affiliate Disclosure: As an Amazon Associate and partner with
            leading retailers, SmartNivad may earn a commission on qualifying
            purchases at no extra cost to you.
          </p>
          <p className="shrink-0">
            &copy; {currentYear} SmartNivad. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function PublicShell({
  categories,
  stores,
  currentYear,
  children,
}: {
  categories: PrismaCategory[];
  stores: PrismaStore[];
  currentYear: number;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fb] text-slate-900">
      <Navbar categories={categories} stores={stores} />
      <main className="flex-1 w-full">
        <MainSlot>{children}</MainSlot>
      </main>
      <Footer currentYear={currentYear} />
      <BottomNav />
    </div>
  );
}
