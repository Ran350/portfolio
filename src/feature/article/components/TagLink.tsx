import Link from "next/link";

type Props = {
  tag: string | null;
  label: string;
  count?: number;
  active?: boolean;
};

/** タグで記事一覧を絞り込むリンク。tag が null のときは絞り込みを解除する */
export const TagLink = ({ tag, label, count, active = false }: Props) => (
  <Link
    href={tag ? `/article?tag=${encodeURIComponent(tag)}` : "/article"}
    scroll={false}
    aria-current={active ? "page" : undefined}
    className={`inline-block rounded-full border px-3 py-0.5 text-sm transition-colors ${
      active
        ? "border-cyan-700 bg-cyan-700 text-white"
        : "border-gray-300 bg-white text-gray-500 hover:border-cyan-600 hover:text-cyan-600"
    }`}
  >
    {label}
    {count !== undefined && <span className="ml-1 opacity-70">({count})</span>}
  </Link>
);
