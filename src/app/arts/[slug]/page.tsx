import { notFound } from "next/navigation";

import { ArtPage } from "@/feature/arts/routes/ArtPage";
import { arts } from "@/feature/arts/store/arts";
import { createMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => arts.map(({ slug }) => ({ slug }));

const findArt = async ({ params }: Props) => {
  const { slug } = await params;
  return arts.find((art) => art.slug === slug) ?? notFound();
};

export const generateMetadata = async (props: Props) => {
  const { slug, title, summary } = await findArt(props);
  return createMetadata({
    title: `Ran350 | ${title}`,
    description: summary,
    path: `/arts/${slug}`,
    image: { url: `/arts/${slug}.jpg`, width: 1200, height: 630, alt: title },
  });
};

export default async function ArtDetailPage(props: Props) {
  const { slug } = await findArt(props);
  return <ArtPage slug={slug} />;
}
