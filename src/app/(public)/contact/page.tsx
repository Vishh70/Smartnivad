import { ContactFormClient } from "@/components/sections/ContactFormClient";

export const metadata = {
  title: "Contact Us | SmartNivad",
  description:
    "Get in touch with the SmartNivad team for deal tips, broken link reports, or partnerships.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-8 text-slate-900">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
            Contact Us
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Reach out for deal submissions, broken affiliate links, or merchant
            partnerships.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              label: "Email",
              value: "hello@smartnivad.com",
              href: "mailto:hello@smartnivad.com",
            },
            {
              label: "Telegram",
              value: "@SmartNivad",
              href: "https://t.me/SmartNivad",
            },
            {
              label: "Instagram",
              value: "@smartnivad",
              href: "https://www.instagram.com/smartnivad?igsh=MW1ldnFwNXVlczh0OQ==",
            },
          ].map((c) => (
            <a
              key={c.label}
              href={c.href}
              target={c.href.startsWith("http") ? "_blank" : undefined}
              rel={
                c.href.startsWith("http") ? "noopener noreferrer" : undefined
              }
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors"
            >
              <div className="text-[11px] font-bold uppercase text-slate-400">
                {c.label}
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {c.value}
              </div>
            </a>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-slate-900 mb-4">
            Send a Message
          </h2>
          <ContactFormClient />
        </div>
      </div>
    </div>
  );
}
