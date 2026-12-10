"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Tags,
  List,
  HelpCircle,
  FileText,
  Settings,
  X,
  Bot,
  CreditCard,
  Ticket,
  Calendar,
  Users,
  Link2,
  Share2,
  ShieldAlert,
} from "lucide-react";
import { SignOutButton } from "@/components/admin/SignOutButton";

interface AdminSidebarProps {
  adminName: string;
  adminEmail: string;
  onClose?: () => void;
}

const ADMIN_BASE =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a";

export function AdminSidebar({
  adminName,
  adminEmail,
  onClose,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const navLinks = [
    {
      name: "Dashboard",
      href: ADMIN_BASE,
      icon: <LayoutDashboard size={18} />,
    },
    { name: "Deals", href: `${ADMIN_BASE}/deals`, icon: <Tags size={18} /> },
    {
      name: "Coupons",
      href: `${ADMIN_BASE}/coupons`,
      icon: <Ticket size={18} />,
    },
    {
      name: "Sale Events",
      href: `${ADMIN_BASE}/sales`,
      icon: <Calendar size={18} />,
    },
    {
      name: "Automation",
      href: `${ADMIN_BASE}/automation`,
      icon: <Bot size={18} />,
    },
    {
      name: "Affiliate & Clicks",
      href: `${ADMIN_BASE}/affiliate-analytics`,
      icon: <Link2 size={18} />,
    },
    {
      name: "Social Queue",
      href: `${ADMIN_BASE}/social`,
      icon: <Share2 size={18} />,
    },
    {
      name: "Bank Offers",
      href: `${ADMIN_BASE}/bank-offers`,
      icon: <CreditCard size={18} />,
    },
    {
      name: "Categories",
      href: `${ADMIN_BASE}/categories`,
      icon: <List size={18} />,
    },
    { name: "Stores", href: `${ADMIN_BASE}/stores`, icon: <List size={18} /> },
    { name: "Brands", href: `${ADMIN_BASE}/brands`, icon: <List size={18} /> },
    {
      name: "Quizzes",
      href: `${ADMIN_BASE}/quizzes`,
      icon: <HelpCircle size={18} />,
    },
    { name: "Blog", href: `${ADMIN_BASE}/blog`, icon: <FileText size={18} /> },
    { name: "Users", href: `${ADMIN_BASE}/users`, icon: <Users size={18} /> },
    {
      name: "Audit Logs",
      href: `${ADMIN_BASE}/audit-logs`,
      icon: <ShieldAlert size={18} />,
    },
    {
      name: "Settings",
      href: `${ADMIN_BASE}/settings`,
      icon: <Settings size={18} />,
    },
  ];

  return (
    <aside className="w-64 border-r border-gray-200 bg-white flex flex-col relative z-20 h-full">
      <div className="p-5 border-b border-gray-100 flex items-center justify-between">
        <Link href="/" className="text-lg font-black text-[#0f2942]">
          SmartNivad Admin
        </Link>
        {onClose && (
          <button
            aria-label="Close navigation menu"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navLinks.map((link) => {
          const isActive =
            pathname === link.href ||
            (link.href !== ADMIN_BASE && pathname?.startsWith(link.href));
          return (
            <Link
              key={link.name}
              href={link.href}
              onClick={onClose}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-blue-50 text-blue-700 font-bold border-l-2 border-blue-700"
                  : "text-gray-600 font-medium hover:text-gray-900 hover:bg-gray-50"
              }`}
            >
              {link.icon}
              <span>{link.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2.5 px-3 py-2 mb-2 rounded-lg bg-white border border-gray-200">
          <div className="w-8 h-8 rounded bg-[#0f2942] flex items-center justify-center text-white font-bold text-xs">
            {adminName?.[0] || adminEmail[0]?.toUpperCase() || "A"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-gray-900 truncate">
              {adminName || "Admin"}
            </p>
            <p className="text-[11px] text-gray-500 truncate">{adminEmail}</p>
          </div>
        </div>
        <SignOutButton />
      </div>
    </aside>
  );
}
