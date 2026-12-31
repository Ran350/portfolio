import { Metadata } from "next";

export const SITE_URL = "https://ran350.jp";
export const SITE_NAME = "Ran350 | Portfolio";
const OG_IMAGE = {
  url: "/ogp.jpg",
  width: 1200,
  height: 630,
  alt: "藍で染めた布に、白く染め残した RAN の文字",
};

/**
 * ページごとの Metadata を生成する。
 * Next.js の metadata は openGraph / twitter をページ側で指定すると
 * layout 側の値を丸ごと上書きするため、共通値はここでまとめて付与する。
 */
export const createMetadata = ({
  title,
  description,
  path,
  image = OG_IMAGE,
}: {
  title: string;
  description: string;
  path: string;
  /** 共有されたときに出す画像。省略すると全ページ共通のものを出す */
  image?: { url: string; width: number; height: number; alt: string };
}): Metadata => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: SITE_NAME,
    url: path,
    title,
    description,
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    site: "@ran350jp",
    creator: "@ran350jp",
    title,
    description,
    images: [image.url],
  },
});
