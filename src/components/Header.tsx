import Link from "next/link";

import { RAN_PATH, RAN_VIEW_BOX } from "@/feature/aizome/ran";

type Props = {
  /** 左上に小さい RAN を置く。中央に大きな RAN があるページでは重複するので出さない */
  logo: boolean;
};

export const Header = ({ logo }: Props) => (
  <header className="xl:px-60 lg:px-32 md:px-16 px-4 h-16 flex items-center justify-between">
    {logo && (
      <Link href="/" aria-label="Ran350 トップページ" className="py-3">
        <svg
          viewBox={RAN_VIEW_BOX.join(" ")}
          aria-hidden="true"
          className="h-5 w-auto fill-current"
        >
          <path d={RAN_PATH} />
        </svg>
      </Link>
    )}

    <nav className="ml-auto flex gap-6 md:gap-8 md:text-lg text-base">
      <Link href="/">about</Link>
      <Link href="/article">articles</Link>
      <Link href="/arts">arts</Link>
    </nav>
  </header>
);
