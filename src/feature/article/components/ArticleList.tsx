"use client";

import { useSearchParams } from "next/navigation";

import { Article, Tag, TAGS } from "../store/articles";
import { ArticleCard } from "./ArticleCard";
import { TagLink } from "./TagLink";

type Props = {
  articles: Article[];
};

const isTag = (value: string | null): value is Tag =>
  value !== null && (TAGS as readonly string[]).includes(value);

/** 件数の多い順 (同数なら TAGS の定義順) に並べたタグと件数 */
const countTags = (articles: Article[]) =>
  TAGS.map((tag) => ({
    tag,
    count: articles.filter((article) => article.tags.includes(tag)).length,
  }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);

/** ?tag=xxx を読み取らずに全件を表示する。静的書き出し時の初期 HTML にも使う */
export const ArticleListView = ({
  articles,
  selectedTag = null,
}: Props & { selectedTag?: Tag | null }) => {
  const filtered = selectedTag
    ? articles.filter((article) => article.tags.includes(selectedTag))
    : articles;

  return (
    <>
      <nav aria-label="タグで絞り込む" className="flex flex-wrap gap-2">
        <TagLink
          tag={null}
          label="すべて"
          count={articles.length}
          active={selectedTag === null}
        />
        {countTags(articles).map(({ tag, count }) => (
          <TagLink
            key={tag}
            tag={tag}
            label={`#${tag}`}
            count={count}
            active={selectedTag === tag}
          />
        ))}
      </nav>

      <div className="grid gap-6">
        {filtered.map((article) => (
          <ArticleCard
            key={article.url}
            {...article}
            selectedTag={selectedTag}
          />
        ))}
      </div>
    </>
  );
};

export const ArticleList = ({ articles }: Props) => {
  const tagParam = useSearchParams().get("tag");
  const selectedTag = isTag(tagParam) ? tagParam : null;

  return <ArticleListView articles={articles} selectedTag={selectedTag} />;
};
