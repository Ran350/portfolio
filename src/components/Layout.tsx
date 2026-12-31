import { Open_Sans } from "next/font/google";
import { ReactNode } from "react";

import { Footer } from "../components/Footer";
import { Header } from "./Header";

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
});

type Props = {
  /** ヘッダーの下に、画面の幅いっぱいに置くもの */
  top?: ReactNode;
  /** main の左右の余白をなくす */
  bleed?: boolean;
  children: ReactNode;
};

export const Layout = ({ top, bleed, children }: Props) => {
  return (
    <div className={`text-gray-700 min-h-screen ${openSans.className}`}>
      <Header />
      {top}
      <main
        className={`relative [-webkit-tap-highlight-color:transparent] ${
          bleed ? "" : "xl:px-60 lg:px-32 md:px-16 px-4"
        }`}
      >
        {children}
      </main>
      <Footer />
    </div>
  );
};
