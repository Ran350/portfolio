import Link from "next/link";

import { Art } from "../store/arts";

export const ArtCard = ({
  slug,
  title,
  year,
  medium,
  summary,
  thumbnail,
}: Art) => (
  <Link href={`/arts/${slug}`} className="group block">
    <div className="overflow-hidden rounded-lg">
      <img
        src={thumbnail}
        alt=""
        width={1200}
        height={750}
        className="h-auto w-full transition-transform duration-700 group-hover:scale-103 motion-reduce:transition-none"
      />
    </div>
    <h2 className="mt-4 text-lg font-bold text-aiiro group-hover:underline">
      {title}
    </h2>
    <p className="text-sm text-gray-600">
      {year}　{medium}
    </p>
    <p className="mt-2 text-gray-600">{summary}</p>
  </Link>
);
