import Link from "next/link";

import { Header } from "@/components/Header";
import { Layout } from "@/components/Layout";

import { ArtStage } from "../components/ArtStage";
import { arts } from "../store/arts";

export const ArtsPage = () => (
  <Layout
    bleed
    top={
      <div className="absolute inset-x-0 top-0 z-20 text-[#fbf9f2]">
        <Header logo={false} />
      </div>
    }
  >
    <h1 className="sr-only">Arts</h1>

    <div className="pb-24">
      {arts.map(({ slug, summary }) => (
        <section key={slug} className="relative">
          <ArtStage slug={slug} height="h-svh min-h-90" />
          <Link
            href={`/arts/${slug}`}
            aria-label={summary}
            className="absolute inset-0 z-10 focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-white"
          />
        </section>
      ))}
    </div>
  </Layout>
);
