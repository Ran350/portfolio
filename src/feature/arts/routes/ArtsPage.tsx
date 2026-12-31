import Link from "next/link";

import { Layout } from "@/components/Layout";

import { ArtStage } from "../components/ArtStage";
import { arts } from "../store/arts";

export const ArtsPage = () => (
  <Layout bleed>
    <h1 className="sr-only">Arts</h1>

    <div className="pb-24">
      {arts.map(({ slug, title }) => (
        <section key={slug} className="relative">
          <ArtStage slug={slug} height="h-[calc(100svh-4rem)] min-h-90" />
          <Link
            href={`/arts/${slug}`}
            aria-label={title}
            className="absolute inset-0 z-10 focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-white"
          />
        </section>
      ))}
    </div>
  </Layout>
);
