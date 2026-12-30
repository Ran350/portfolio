import { ReactNode } from "react";

import { DyedCloth } from "@/feature/aizome/DyedCloth";
import { ShadowRan } from "@/feature/shadow/ShadowRan";

import { ArtSlug } from "../store/arts";

type Props = {
  slug: ArtSlug;
  /** 作品の上に重ねるヘッダー */
  children: ReactNode;
};

/** 作品を画面いっぱいに動かす */
export const ArtStage = ({ slug, children }: Props) => {
  switch (slug) {
    case "indigo":
      return <DyedCloth variant="stage">{children}</DyedCloth>;
    case "shadow":
      return <ShadowRan>{children}</ShadowRan>;
  }
};
