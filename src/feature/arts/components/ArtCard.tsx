import Link from "next/link";

import { Art } from "../store/arts";

export const ArtCard = ({ slug, summary, thumbnail }: Art) => (
  <Link
    href={`/arts/${slug}`}
    className="group block overflow-hidden rounded-lg"
  >
    <img
      src={thumbnail}
      alt={summary}
      width={1200}
      height={750}
      className="h-auto w-full transition-transform duration-700 group-hover:scale-103 motion-reduce:transition-none"
    />
  </Link>
);
