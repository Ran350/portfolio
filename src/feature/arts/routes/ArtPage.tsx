import Link from "next/link";

import { Header } from "@/components/Header";
import { Layout } from "@/components/Layout";

import { ArtStage } from "../components/ArtStage";
import { arts, ArtSlug } from "../store/arts";

export const ArtPage = ({ slug }: { slug: ArtSlug }) => {
  const index = arts.findIndex((art) => art.slug === slug);
  const art = arts[index];
  const newer = arts.at(index - 1 < 0 ? arts.length : index - 1);
  const older = arts.at(index + 1);

  return (
    <Layout
      top={
        <ArtStage slug={slug}>
          <Header logo={false} />
        </ArtStage>
      }
    >
      <article className="mx-auto mt-20 mb-16 max-w-2xl">
        <h1 className="text-2xl font-bold text-aiiro md:text-3xl">
          {art.title}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {art.year}　{art.medium}
        </p>
        <p className="mt-1 text-sm text-gray-600">{art.hint}</p>

        <div className="mt-8 grid gap-6 leading-loose">
          {art.commentary.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <details className="mt-10 border-y border-gray-300 py-4">
          <summary className="cursor-pointer font-bold text-gray-600">
            作り方
          </summary>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-gray-600">
            {art.making.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>

        <nav
          aria-label="ほかの作品"
          className="mt-8 flex flex-wrap justify-between gap-4 text-aiiro [&_a]:hover:underline"
        >
          <Link href="/arts">作品一覧</Link>
          {newer && <Link href={`/arts/${newer.slug}`}>← {newer.title}</Link>}
          {older && <Link href={`/arts/${older.slug}`}>{older.title} →</Link>}
        </nav>
      </article>
    </Layout>
  );
};
