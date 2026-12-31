import Link from "next/link";

import { Layout } from "@/components/Layout";

import { zenKakuGothic } from "../font";
import { arts } from "../store/arts";

export const ArtsPage = () => (
  <Layout bleed>
    <h1 className="mt-12 text-3xl font-bold text-center text-aiiro">
      Artworks
    </h1>

    <div className="px-8 pt-8 pb-24">
      <div className="mx-auto flex max-w-240 flex-col gap-10 md:gap-14">
        {arts.map(({ slug, title, thumbnail }, index) => (
          <Link
            key={slug}
            href={`/arts/${slug}`}
            className="focus-visible:outline-aiiro block focus-visible:outline-4 focus-visible:outline-offset-4"
          >
            <h2
              className={`text-aiiro mb-2 text-base font-bold md:mb-3 md:text-lg ${zenKakuGothic.className}`}
            >
              {title}
            </h2>
            <img
              src={thumbnail}
              alt=""
              width={1200}
              height={750}
              loading={index ? "lazy" : "eager"}
              className="aspect-16/10 w-full object-cover shadow-lg"
            />
          </Link>
        ))}
      </div>
    </div>
  </Layout>
);
