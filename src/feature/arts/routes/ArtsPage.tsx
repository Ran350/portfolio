import { Layout } from "@/components/Layout";

import { ArtCard } from "../components/ArtCard";
import { arts } from "../store/arts";

export const ArtsPage = () => (
  <Layout>
    <h1 className="mt-20 text-3xl font-bold text-center text-aiiro">Arts</h1>

    <div className="mt-10 mb-24 grid gap-12 md:grid-cols-2 md:gap-10">
      {arts.map((art) => (
        <ArtCard key={art.slug} {...art} />
      ))}
    </div>
  </Layout>
);
