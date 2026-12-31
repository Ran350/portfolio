import { DyedCloth } from "@/feature/aizome/DyedCloth";
import { BoroCloth } from "@/feature/boro/BoroCloth";
import { KasuriCloth } from "@/feature/kasuri/KasuriCloth";
import { SekkaCloth } from "@/feature/sekka/SekkaCloth";
import { ShadowRan } from "@/feature/shadow/ShadowRan";

import { ArtSlug } from "../store/arts";

type Props = {
  slug: ArtSlug;
  /** 高さを決めるクラス */
  height: string;
};

/** 作品を動かす */
export const ArtStage = ({ slug, height }: Props) => {
  switch (slug) {
    case "sekka":
      return <SekkaCloth height={height} />;
    case "yozome":
      return <DyedCloth height={height} />;
    case "boro":
      return <BoroCloth height={height} />;
    case "kasuri":
      return <KasuriCloth height={height} />;
    case "shadow":
      return <ShadowRan height={height} />;
  }
};
