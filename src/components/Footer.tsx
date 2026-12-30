import Link from "next/link";

const currentYear = new Date().getFullYear();

export const Footer = () => (
  <footer className="xl:px-60 lg:px-32 md:px-16 px-4 py-6 flex items-center justify-between md:grid md:grid-cols-3 text-xs md:text-base text-gray-500">
    <p className="md:col-start-2 md:text-center">©{currentYear} Ran350</p>

    <div className="flex gap-5 md:justify-self-end md:gap-8">
      <Link href="/">about</Link>
      <Link href="/article">articles</Link>
      <Link href="/arts">arts</Link>
    </div>
  </footer>
);
