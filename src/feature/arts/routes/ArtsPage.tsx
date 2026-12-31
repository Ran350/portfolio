import Link from "next/link";

import { Layout } from "@/components/Layout";

import { arts } from "../store/arts";

export const ArtsPage = () => (
  <Layout bleed>
    <h1 className="sr-only">Arts</h1>

    <div className="px-8 pt-6 pb-24 md:pt-8">
      <div className="mx-auto flex max-w-240 flex-col gap-8 md:gap-12">
        {arts.map(({ slug, title, thumbnail }, index) => (
          <Link
            key={slug}
            href={`/arts/${slug}`}
            aria-label={title}
            className="focus-visible:outline-aiiro block shadow-lg focus-visible:outline-4 focus-visible:outline-offset-4"
          >
            <img
              src={thumbnail}
              alt=""
              width={1200}
              height={750}
              loading={index ? "lazy" : "eager"}
              className="aspect-16/10 w-full object-cover"
            />
          </Link>
        ))}
      </div>
    </div>
  </Layout>
);
