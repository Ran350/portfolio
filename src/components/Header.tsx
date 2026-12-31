"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { RAN_PATH, RAN_VIEW_BOX } from "@/feature/aizome/ran";

const PAGES = [
  { href: "/", label: "about" },
  { href: "/article", label: "articles" },
  { href: "/arts", label: "arts" },
];

export const Header = () => {
  const pathname = usePathname();

  return (
    <header className="xl:px-60 lg:px-32 md:px-16 px-4 h-16 flex items-center justify-between text-aiiro">
      <Link href="/" aria-label="Ran350 トップページ" className="py-3">
        <svg
          viewBox={RAN_VIEW_BOX.join(" ")}
          aria-hidden="true"
          className="h-5 w-auto fill-current"
        >
          <path d={RAN_PATH} />
        </svg>
      </Link>

      <nav className="flex gap-6 md:gap-8 md:text-lg text-base">
        {PAGES.map(({ href, label }) => {
          // 作品の詳細ページでも arts に下線を引く
          const current =
            pathname === href ||
            (href !== "/" && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className="underline-offset-7 decoration-2 aria-[current]:underline"
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
};
