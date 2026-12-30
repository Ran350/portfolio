import { Layout } from "@/components/Layout";

import { ArtCard } from "../components/ArtCard";
import { arts } from "../store/arts";

export const ArtsPage = () => (
  <Layout>
    <h1 className="sr-only">Arts</h1>

    <div className="mt-20 mb-24 grid gap-8 md:grid-cols-2 md:gap-10">
      {arts.map((art) => (
        <ArtCard key={art.slug} {...art} />
      ))}
    </div>
  </Layout>
);
