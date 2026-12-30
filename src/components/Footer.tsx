import Link from "next/link";

const currentYear = new Date().getFullYear();

export const Footer = () => (
  <footer className="xl:px-60 lg:px-32 md:px-16 px-4 py-6 grid grid-cols-3 text-xs md:text-base text-gray-500">
    <p className="col-start-2 text-center">©{currentYear} Ran350</p>

    <div className="col-start-3">
      <div className="ml-auto w-fit flex flex-col md:flex-row md:gap-8">
        <Link href="/">about</Link>
        <Link href="/article">articles</Link>
        <Link href="/arts">arts</Link>
      </div>
    </div>
  </footer>
);
