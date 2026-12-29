import { FC, ReactNode } from "react";

import { Tag } from "../store/articles";
import { TagLink } from "./TagLink";

const Link: FC<{
  href: string;
  children: ReactNode;
}> = (props) => (
  <a
    href={props.href}
    target="_blank"
    rel="noopener noreferrer"
    className="cursor-pointer"
  >
    {props.children}
  </a>
);

type Props = {
  publishedAt: string;
  url: string;
  title: string;
  description: string;
  tags: Tag[];
  selectedTag?: Tag | null;
  hosting: {
    name: string;
    img: string;
    imgAlt: string;
  };
};
export const ArticleCard: FC<Props> = (props) => (
  <div className="bg-white border border-gray-300 rounded-lg h-auto w-full">
    <div className="p-4 flex flex-col gap-3 relative">
      <span className="absolute top-3 right-4 w-4 h-4">
        <Link href={props.url}>
          <img src="/icon/open_in_new.svg" alt="open in new" />
        </Link>
      </span>

      <p className="text-sm text-gray-500">{props.publishedAt}</p>

      <Link href={props.url}>
        <h2 className="font-semibold text-lg text-gray-600 underline hover:text-cyan-600">
          {props.title}
        </h2>
      </Link>

      <p className="text-sm text-gray-500">{props.description}</p>

      <div className="flex flex-wrap gap-2">
        {props.tags.map((tag) => (
          <TagLink
            key={tag}
            tag={tag}
            label={`#${tag}`}
            active={props.selectedTag === tag}
          />
        ))}
      </div>

      <div className="flex gap-2">
        <img
          src={props.hosting.img}
          alt={props.hosting.imgAlt}
          className="w-5 h-5"
        />
        <p className="text-sm text-gray-500">{props.hosting.name}</p>
      </div>
    </div>
  </div>
);
