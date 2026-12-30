import Link from "next/link";

import { Header } from "@/components/Header";
import { Layout } from "@/components/Layout";

import { ArtStage } from "../components/ArtStage";
import { arts, ArtSlug } from "../store/arts";

export const ArtPage = ({ slug }: { slug: ArtSlug }) => {
  const index = arts.findIndex((art) => art.slug === slug);
  const art = arts[index];
  const next = arts[(index + 1) % arts.length];

  return (
    <Layout
      top={
        <ArtStage slug={slug} height="h-[calc(100svh-12rem)] min-h-90">
          <Header logo={false} />
        </ArtStage>
      }
    >
      <article className="mx-auto mt-20 max-w-2xl">
        <h1 className="sr-only">{art.summary}</h1>
        <div className="grid gap-6 leading-loose">
          {art.commentary.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>

      <Link
        href={`/arts/${next.slug}`}
        aria-label={`次の作品: ${next.summary}`}
        className="mt-20 mb-16 block"
      >
        <img
          src={next.thumbnail}
          alt=""
          width={1200}
          height={750}
          loading="lazy"
          className="h-56 w-full object-cover md:h-80"
        />
      </Link>
    </Layout>
  );
};
