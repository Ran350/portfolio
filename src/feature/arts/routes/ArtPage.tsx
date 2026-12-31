import { Zen_Kaku_Gothic_New } from "next/font/google";
import Link from "next/link";
import { ReactNode } from "react";

import { Layout } from "@/components/Layout";

import { ArtStage } from "../components/ArtStage";
import { Art, arts, ArtSlug } from "../store/arts";

// 日本語の字形は分割して配信されるので、使う分だけ読み込まれる
const zenKakuGothic = Zen_Kaku_Gothic_New({
  weight: ["400", "700"],
  preload: false,
});

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[4.5rem_1fr] items-baseline border-t border-neutral-900/25 py-4 text-[15px] leading-[1.7] md:grid-cols-[1fr_2fr]">
    <dt className="font-bold">{label}</dt>
    <dd className="tracking-[-0.04em]">{children}</dd>
  </div>
);

export const ArtPage = ({ slug }: { slug: ArtSlug }) => {
  const index = arts.findIndex((art) => art.slug === slug);
  const art: Art = arts[index];
  const next = arts[(index + 1) % arts.length];

  return (
    <Layout
      top={
        // 作品の上では指の動きを作品に渡し、ページは動かさない。
        // 上下に必ず余白が残る高さにして、そこからスクロールできるようにする
        <div className="touch-none">
          <ArtStage slug={slug} height="h-[calc(100svh-14rem)] min-h-56" />
        </div>
      }
    >
      <article
        className={`mt-20 font-normal text-neutral-900 ${zenKakuGothic.className}`}
      >
        <dl className="border-b border-neutral-900/25">
          <Row label="Title">
            <h1>
              {art.ruby ? (
                <ruby className="[ruby-align:start]">
                  {art.title}
                  <rp>（</rp>
                  <rt className="relative top-px text-[7px] leading-none tracking-normal">
                    {art.ruby}
                  </rt>
                  <rp>）</rp>
                </ruby>
              ) : (
                art.title
              )}
            </h1>
          </Row>
          <Row label="Year">{art.year}</Row>
          <Row label="About">{art.about}</Row>
        </dl>
      </article>

      <Link
        href={`/arts/${next.slug}`}
        aria-label={`次の作品: ${next.title}`}
        className="mt-16 mb-16 block"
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
