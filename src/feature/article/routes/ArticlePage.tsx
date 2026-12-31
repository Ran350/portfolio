import { FC, Suspense } from "react";

import { Layout } from "@/components/Layout";

import { ArticleList, ArticleListView } from "../components/ArticleList";
import { articles } from "../store/articles";

export const ArticlePage: FC = () => (
  <Layout>
    <h1 className="mt-12 text-3xl font-bold text-center text-aiiro">
      Articles
    </h1>

    <div className="lg:mx-32 mx-0 my-8 grid gap-6">
      {/* 静的書き出しでは ?tag= を読めないため、初期 HTML は全件表示にしておく */}
      <Suspense fallback={<ArticleListView articles={articles} />}>
        <ArticleList articles={articles} />
      </Suspense>
    </div>
  </Layout>
);
