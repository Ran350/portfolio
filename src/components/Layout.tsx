import { Open_Sans } from "next/font/google";
import { ComponentProps, ReactNode } from "react";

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
  children: ReactNode;
};

export const Layout = ({ variant = "band", children }: Props) => {
  return (
    <div className={`text-gray-700 min-h-screen ${openSans.className}`}>
      <DyedCloth variant={variant}>
        <Header logo={variant !== "hero"} />
      </DyedCloth>
      <main className="relative xl:px-60 lg:px-32 md:px-16 px-4">
        {children}
      </main>
      <Footer />
    </div>
  );
};
