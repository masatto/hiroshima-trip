"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";

export default function BottomNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const items = [
    { href: "/hearing/", label: t.nav.spots, icon: "📍" },
    { href: "/hearing/questions/", label: t.nav.questions, icon: "💬" },
    { href: "/hearing/result/", label: t.nav.result, icon: "📝" },
  ];
  const isActive = (href: string) => {
    const p = pathname.replace(/\/?$/, "/");
    return href === "/hearing/" ? p === "/hearing/" : p.startsWith(href);
  };

  return (
    <nav
      aria-label="menu"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-beige bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-3">
        {items.map((it) => {
          const active = isActive(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-medium ${
                  active ? "text-wine" : "text-muted"
                }`}
              >
                <span aria-hidden className="text-lg leading-none">
                  {it.icon}
                </span>
                {it.label}
                <span className={`mt-0.5 h-0.5 w-6 rounded-full ${active ? "bg-wine" : "bg-transparent"}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
