"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Tag, Tags, Search, Heart } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";

export function BottomNav() {
  const pathname = usePathname();
  const { totalSaved } = useWishlist();

  const links = [
    { href: "/", label: "Just In", icon: Home },
    { href: "/deals", label: "Deals", icon: Tag },
    { href: "/deal-finder", label: "Finder", icon: Search },
    { href: "/coupons", label: "Coupons", icon: Tags },
    { href: "/wishlist", label: "Wishlist", icon: Heart },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#0f2942] text-slate-200 border-t border-[#1b3b5a] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center justify-around h-16 px-1 max-w-md mx-auto">
        {links.map((link) => {
          const isActive =
            pathname === link.href ||
            (link.href !== "/" && pathname?.startsWith(link.href));
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center w-full h-full gap-0.5 transition-colors ${
                isActive ? "text-[#ffcc24]" : "text-slate-300 hover:text-white"
              }`}
            >
              <div className="relative p-0.5">
                <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                {link.href === "/wishlist" && totalSaved > 0 && (
                  <span className="absolute -top-1 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {totalSaved}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
