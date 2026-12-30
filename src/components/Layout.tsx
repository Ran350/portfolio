import { Open_Sans } from "next/font/google";
import { ComponentProps, ReactNode } from "react";

import { BleedingCloth } from "@/feature/aizome/BleedingCloth";
import { DyedCloth } from "@/feature/aizome/DyedCloth";

import { Footer } from "../components/Footer";
import { Header } from "./Header";

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
});

type Props = {
  /** ヘッダーの背景。hero はトップ用の大きな藍染、band は細い帯 */
  variant?: ComponentProps<typeof DyedCloth>["variant"];
  /** 帯の代わりにページの上端へ置くもの。ヘッダーも含める。null なら何も置かない */
  top?: ReactNode;
  /** main の左右の余白をなくす */
  bleed?: boolean;
  children: ReactNode;
};

export const Layout = ({ variant = "band", top, bleed, children }: Props) => {
  return (
    <div className={`text-gray-700 min-h-screen ${openSans.className}`}>
      {top === undefined ? (
        <DyedCloth variant={variant}>
          <Header logo={variant !== "hero"} />
        </DyedCloth>
      ) : (
        top
      )}
      <main
        className={`relative [-webkit-tap-highlight-color:transparent] ${
          bleed ? "" : "xl:px-60 lg:px-32 md:px-16 px-4"
        }`}
      >
        {variant === "hero" ? (
          <BleedingCloth>{children}</BleedingCloth>
        ) : (
          children
        )}
      </main>
      <Footer />
    </div>
  );
};
