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
  const { slug, title, summary, thumbnail } = await findArt(props);
  return createMetadata({
    title: `${title} | Ran350`,
    description: summary,
    path: `/arts/${slug}`,
    image: { url: thumbnail, width: 1200, height: 750, alt: title },
  });
};

export default async function ArtDetailPage(props: Props) {
  const { slug } = await findArt(props);
  return <ArtPage slug={slug} />;
}
