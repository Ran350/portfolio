import { Zen_Kaku_Gothic_New } from "next/font/google";

// 日本語の字形は分割して配信されるので、使う分だけ読み込まれる
export const zenKakuGothic = Zen_Kaku_Gothic_New({
  weight: ["400", "700"],
  preload: false,
});
