import { ReactNode } from "react";

import { DyedCloth } from "@/feature/aizome/DyedCloth";
import { KasuriCloth } from "@/feature/kasuri/KasuriCloth";
import { ShadowRan } from "@/feature/shadow/ShadowRan";

import { ArtSlug } from "../store/arts";

type Props = {
  slug: ArtSlug;
  /** 高さを決めるクラス */
  height: string;
  /** 作品の上に重ねるもの */
  children?: ReactNode;
};

/** 作品をその場で動かす */
export const ArtStage = ({ slug, height, children }: Props) => {
  switch (slug) {
    case "indigo":
      return (
        <DyedCloth variant="hero" height={height}>
          {children}
        </DyedCloth>
      );
    case "kasuri":
      return <KasuriCloth height={height}>{children}</KasuriCloth>;
    case "shadow":
      return <ShadowRan height={height}>{children}</ShadowRan>;
  }
};
