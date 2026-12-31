export const TAGS = [
  "セキュリティ",
  "脆弱性",
  "2038年問題",
  "研究",
  "参加記",
  "登壇",
  "スライド",
  "メディア",
  "AI",
  "Web",
  "GitHub",
  "開発環境",
  "論文執筆",
  "インターン",
  "振り返り",
  "3DCG",
] as const;

export type Tag = (typeof TAGS)[number];

export type Article = {
  publishedAt: `${number}-${number}-${number}`;
  url: string;
  title: string;
  description: string;
  tags: Tag[];
  hosting: {
    name: string;
    img: string;
    imgAlt: string;
  };
};

const HatenaBlog: Article["hosting"] = {
  name: "はてなブログ",
  img: "/service/hatenablog.svg",
  imgAlt: "Icon of HatenaBlog.",
};

const CysecLab: Article["hosting"] = {
  name: "立命館大学サイバーセキュリティ研究室",
  img: "/service/cysec-icon.png",
  imgAlt: "Icon of CySec Lab.",
};

const WantedlyBlog: Article["hosting"] = {
  name: "Wantedly Engineer Blog | Wantedly, Inc.",
  img: "/service/Wantedly_Mark_LightBG.svg",
  imgAlt: "Icon of Wantedly, Inc.",
};

const PepaboTechPortal: Article["hosting"] = {
  name: "Pepabo Tech Portal | GMO ペパボ 株式会社",
  img: "/service/pepapon_regular_rgb.svg",
  imgAlt: "Icon of GMO Pepabo, Inc.",
};

const RCCBlog: Article["hosting"] = {
  name: "立命館コンピュータクラブ",
  img: "/service/rcc-2019logo.png",
  imgAlt: "Icon of RCC.",
};

const IPSJ: Article["hosting"] = {
  name: "情報処理学会 電子図書館",
  img: "/service/website.svg",
  imgAlt: "no image",
};

const Zenn: Article["hosting"] = {
  name: "Zenn",
  img: "/service/zenn.svg",
  imgAlt: "Icon of Zenn.",
};

const SpeakerDeck: Article["hosting"] = {
  name: "Speaker Deck",
  img: "/service/speakerdeck.svg",
  imgAlt: "Icon of Speaker Deck.",
};

const Qiita: Article["hosting"] = {
  name: "Qiita",
  img: "/service/qiita.png",
  imgAlt: "Icon of Qiita.",
};

const FutureVulsBlog: Article["hosting"] = {
  name: "FutureVuls Blog | フューチャー株式会社",
  img: "/service/website.svg",
  imgAlt: "Icon of FutureVuls Blog.",
};

const FutureTechBlog: Article["hosting"] = {
  name: "フューチャー技術ブログ",
  img: "/service/website.svg",
  imgAlt: "Icon of Future Tech Blog.",
};

const FutureNote: Article["hosting"] = {
  name: "未来報 | フューチャー株式会社",
  img: "/service/note.svg",
  imgAlt: "Icon of note.",
};

export const articles: Article[] = [
  {
    publishedAt: "2026-12-18",
    url: "https://www.vuls.biz/blog/php-security-release-20261217",
    title:
      "PHPのセキュリティリリース2026/12/17：今すぐ取るべき対応とFutureVulsでの確認手順",
    description:
      "2026年12月17日に公開されたPHPのセキュリティリリースについて、Critical 5件を含む15件の脆弱性への対応と、FutureVulsでの検知状況・確認手順を紹介しました。",
    tags: ["セキュリティ", "脆弱性"],
    hosting: FutureVulsBlog,
  },
  {
    publishedAt: "2026-11-27",
    url: "https://qiita.com/Ran350/items/a4631277121593b8d3ea",
    title: "Even G2スマートグラスで外出先から自宅のClaude Codeと会話する",
    description:
      "スマートグラス Even Realities G2 から、自宅のPCで動くClaude Codeを外出先でも操作できるよう、Cloudflare Zero Trustで公開URLを使わずに接続する構成を紹介しました。",
    tags: ["AI", "開発環境"],
    hosting: Qiita,
  },
  {
    publishedAt: "2026-11-20",
    url: "https://www.vuls.biz/blog/php-security-release-20261119-detection",
    title:
      "PHPのセキュリティリリース2026/11/19：今すぐ取るべき対応とFutureVulsでの確認手順",
    description:
      "2026年11月19日に公開されたPHPのセキュリティリリースについて、Critical 7件を含む17件の脆弱性への対応と、FutureVulsでの検知状況・確認手順を紹介しました。",
    tags: ["セキュリティ", "脆弱性"],
    hosting: FutureVulsBlog,
  },
  {
    publishedAt: "2026-11-20",
    url: "https://www.vuls.biz/blog/nginx2shell-futurevuls-detection",
    title: "NGINX2Shell：今すぐ取るべき対応とFutureVulsでの確認手順",
    description:
      "nginxの脆弱性「NGINX2Shell」（CVE-2026-123007）について、今すぐ取るべき対応と、FutureVulsでの検知状況・確認手順を紹介しました。",
    tags: ["セキュリティ", "脆弱性"],
    hosting: FutureVulsBlog,
  },
  {
    publishedAt: "2026-10-28",
    url: "https://www.vuls.biz/blog/css2026-unmanaged-executable-cpe",
    title:
      "CSS2026でデモ発表しました Part 2――curlでインストールした実行ファイルの構成識別",
    description:
      "CSS2026（コンピュータセキュリティシンポジウム2026）のデモンストレーションセッションにて、パッケージマネージャーで管理されていない実行ファイルの構成識別についてポスター発表しました。",
    tags: ["セキュリティ", "脆弱性", "研究"],
    hosting: FutureVulsBlog,
  },
  {
    publishedAt: "2026-10-28",
    url: "https://www.vuls.biz/blog/cpp-library-identification-background",
    title:
      "C/C++のライブラリ構成管理はなぜ難しいのか。同梱ライブラリのバージョンをソースから同定する",
    description:
      "FutureVulsの「C/C++ライブラリ構成識別」機能について、ソースコードを直接取り込んだライブラリのバージョンをハッシュ照合で同定する仕組みと実行例を紹介しました。",
    tags: ["セキュリティ", "脆弱性"],
    hosting: FutureVulsBlog,
  },
  {
    publishedAt: "2026-04-24",
    url: "https://future-architect.github.io/articles/20260424a/",
    title: "非開発業務 × Context Engineering の実践知",
    description:
      "お問い合わせ対応業務へのLLM Agentの導入について、Context Engineeringの観点から取り組んだ実践知を紹介しました。",
    tags: ["AI"],
    hosting: FutureTechBlog,
  },
  {
    publishedAt: "2026-03-26",
    url: "https://note.future.co.jp/n/n1761da1c3f7e",
    title: "【Advanced Vol.2】市場価値を追求。ITコンサルで挑むSaaS開発",
    description:
      "フューチャー株式会社の公式note「未来報」の新卒アドバンスト採用インタビューシリーズ【Advanced】にて、就職活動の軸やFutureVulsチームでの業務についてインタビューいただきました。",
    tags: ["メディア"],
    hosting: FutureNote,
  },
  {
    publishedAt: "2025-07-18",
    url: "https://future-architect.github.io/articles/20250718a/",
    title: "Software Design 2025年8月号「2038年問題を考える」を寄稿しました",
    description:
      "Software Design 2025年8月号 特別企画「2038年問題を考える」への寄稿について、執筆への思いや業界貢献に対する考えを紹介しました。",
    tags: ["2038年問題", "メディア"],
    hosting: FutureTechBlog,
  },
  {
    publishedAt: "2025-07-17",
    url: "https://gihyo.jp/magazine/SD/archive/2025/202508",
    title: "Software Design 2025年8月号 特別企画「2038年問題を考える」",
    description:
      "Software Design コラムに立命館大学 上原哲太郎先生と共著で寄稿させていただきました。",
    tags: ["2038年問題", "メディア"],
    hosting: {
      name: "技術評論社",
      img: "/icon/book.svg",
      imgAlt: "Icon of a book",
    },
  },
  {
    publishedAt: "2025-03-23",
    url: "https://cysec.ise.ritsumei.ac.jp/2025/03/23/iot68-amami/",
    title: "第68回IOT研究発表会@奄美大島への参加記",
    description:
      "2025年3月3日〜3月5日、奄美大島にて開催された第68回IOT研究発表会に参加しました。",
    tags: ["研究", "参加記"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2024-12-13",
    url: "https://xtech.nikkei.com/atcl/nxt/column/18/00989/121000165/?n_cid=nbpnxt_twbn",
    title:
      "日経クロステック | 対応が難しい「2038年問題」、人気OSSでも対策はまだという不安な実態",
    description:
      "日経クロステックにて、情報処理学会論文誌で発表した2038年問題の脅威生評価研究についてご紹介いただきました。",
    tags: ["2038年問題", "メディア"],
    hosting: {
      name: "日経クロステック",
      img: "/service/website.svg",
      imgAlt: "Icon of Nikkei CrossTech.",
    },
  },
  {
    publishedAt: "2024-11-11",
    url: "https://speakerdeck.com/ran350/2038nian-wen-ti-kasi-tutayoriyahai-jian-chu-turuwozuo-tutexie-wei-xing-ping-jia-sitemitalun-wen-kansai-open-forum-2024",
    title:
      "2038年問題が思ったよりヤバい。検出ツールを作って脅威性評価してみた論文",
    description:
      "Kansai Open Forum 2024 で発表したスライドです。64bit化の落とし穴、脅威性評価、検出ツールについて紹介しました。",
    tags: ["2038年問題", "登壇", "スライド"],
    hosting: SpeakerDeck,
  },
  {
    publishedAt: "2024-11-09",
    url: "https://www.k-of.jp/2024/stage/y2k38-discussion",
    title:
      "Kansai Open Forum 2024 ステージ発表「2038年問題が思ったよりヤバい。検出ツールを作って脅威性評価してみた論文」",
    description:
      "Kansai Open Forum 2024 ステージ企画にて、開発中の2038年問題検出ツールについて紹介し、2038年問題の今後について議論しました。",
    tags: ["2038年問題", "登壇"],
    hosting: {
      name: "Kansai Open Forum",
      img: "/service/website.svg",
      imgAlt: "Icon of Kansai Open Forum.",
    },
  },
  {
    publishedAt: "2024-10-14",
    url: "https://speakerdeck.com/ran350/yan-jiu-shi-yong-2038nian-wen-ti-yan-jiu",
    title: "2038年問題の原因となりうるソースコードの自動検出手法の提案と実装",
    description:
      "立命館大学サイバーセキュリティ研究室の全体ゼミで発表したスライドです。",
    tags: ["2038年問題", "研究", "スライド"],
    hosting: SpeakerDeck,
  },
  {
    publishedAt: "2024-09-15",
    url: "https://ipsj.ixsq.nii.ac.jp/ej/?action=pages_view_main&active_action=repository_view_main_item_detail&item_id=239377&item_no=1&page_id=13&block_id=8",
    title: " 32bitを超えるtime_t型を持つ環境における2038年問題とその検出",
    description: "情報処理学会 論文誌 Vol.65 No.9（査読付き論文誌）",
    tags: ["2038年問題", "研究"],
    hosting: IPSJ,
  },
  {
    publishedAt: "2024-08-26",
    url: "https://ran350.hatenablog.jp/entry/2024/08/26/220706",
    title: "ブラウザのURLバーにURLを入力して決定キーを押した時になにが起こるか",
    description:
      "ブラウザ、TCP、TCP、イーサネット/IPルーティング、TLSレイヤにおいてどんな処理が行われるかを調べたメモです。",
    tags: ["Web"],
    hosting: HatenaBlog,
  },
  {
    publishedAt: "2024-08-26",
    url: "https://ran350.hatenablog.jp/entry/2024/08/26/203843",
    title: "セキュリティキャンプ2024 ネクスト 参加記",
    description:
      "2024年8月12日～8月17日に開催されたセキュリティキャンプ2024にネクスト受講生として参加してきました。本ブログでは、いくつか受講した講義をピックアップして内容および感想を紹介します。",
    tags: ["セキュリティ", "参加記"],
    hosting: HatenaBlog,
  },
  {
    publishedAt: "2024-08-20",
    url: "https://ran350.hatenablog.jp/entry/2024/08/20/184209",
    title: "セキュリティ・キャンプ2024 ネクスト 応募課題晒し",
    description:
      "セキュリティ・キャンプ ネクストは、セキュリティ・キャンプ全国大会に対してさらに高度な教育を行うための特別プログラムです。選考において提出した課題を示します。",
    tags: ["セキュリティ"],
    hosting: HatenaBlog,
  },

  {
    publishedAt: "2024-08-12",
    url: "https://speakerdeck.com/ran350/unixyo2038nian-woyue-eteyuke",
    title: "UNIXよ2038年を越えてゆけ",
    description:
      "セキュリティ・キャンプ2024 のLTで発表したスライドです。2038年問題が起こる仕組みと、検出ツールについて紹介しました。",
    tags: ["2038年問題", "登壇", "スライド"],
    hosting: SpeakerDeck,
  },
  {
    publishedAt: "2024-05-13",
    url: "https://speakerdeck.com/ran350/zheng-gui-biao-xian-noredoscui-ruo-xing-wopan-ding-suruvscodekuo-zhang-ji-neng",
    title: "正規表現のReDoS脆弱性を判定するVSCode拡張機能",
    description:
      "正規表現のReDoS脆弱性と、recheck を用いてそれを判定する VSCode 拡張機能について紹介したスライドです。",
    tags: ["セキュリティ", "脆弱性", "スライド"],
    hosting: SpeakerDeck,
  },
  {
    publishedAt: "2024-04-02",
    url: "https://cysec.ise.ritsumei.ac.jp/2024/04/02/4th-kyusec/",
    title: "第4回KYUSEC 参加記録",
    description:
      "2024年3月18日・19日に 鹿児島県にて開催された第4回九州サイバーセキュリティシンポジウム（KYUSEC）の参加記録。",
    tags: ["セキュリティ", "参加記"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2024-01-20",
    url: "https://zenn.dev/ran350/scraps/2a3f91d890fd12",
    title:
      "マルチプラットフォーム対応Docker imageを配布してGitHub Codespacesで動かす",
    description:
      "ARM64/AMD64 両環境に対応したDocker Imageを作成、Docker Hubにpushし、GitHub Codespaceでコンテナを動作させたい",
    tags: ["開発環境", "GitHub"],
    hosting: Zenn,
  },
  {
    publishedAt: "2024-01-14",
    url: "https://cysec.ise.ritsumei.ac.jp/2024/01/14/review-paper-via-github-pull-request/",
    title: "GitHub Pull Request をもちいた論文レビュー添削のすゝめ",
    description:
      "Pull Request 機能は、論文添削においても非常に有用だと考えています。実際に、本研究室では本年度から卒論添削で利用しています。そこで本記事では、Pull Request 機能を使った論文添削のメリットや運用方法について紹介します。",
    tags: ["GitHub", "論文執筆"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2024-01-08",
    url: "https://ran350.hatenablog.jp/entry/2024/01/08/211135",
    title: "2023年振り返り & 2024年の抱負",
    description:
      "2023年の12ヶ月を振り返り、得た知見と経験をKPTで整理しました。この一年間の学びを踏まえて、2024年の抱負を綴っています。",
    tags: ["振り返り"],
    hosting: HatenaBlog,
  },
  {
    publishedAt: "2024-01-08",
    url: "https://cysec.ise.ritsumei.ac.jp/2024/01/08/thesis-git-repository/",
    title: "卒業論文のためのGitHub運用法",
    description:
      "所属するサイバーセキュリティ研究室での卒業論文のためのGitHub運用法について紹介している",
    tags: ["GitHub", "論文執筆"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2024-01-07",
    url: "https://cysec.ise.ritsumei.ac.jp/2024/01/07/bachelor-thesis-lecture/",
    title: "卒論に迷えるB4生へ 卒論執筆 指南書を授けたい",
    description:
      "卒論を控えるB4生がスムーズに卒論を執筆し始められるように卒論執筆指南書を作成し、卒論執筆講座で共有した話。",
    tags: ["論文執筆"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2023-09-29",
    url: "https://www.wantedly.com/companies/wantedly/post_articles/545209",
    title: "Ruby の型システムの現実的な運用を、先入観にとらわれずに考えてみた",
    description:
      "今回のインターンでは 3 週間 DX (Developer Experience) squadに所属し、「Wantedly における Ruby コードベースへの型システムの導入」をテーマに取り組んでいました。本記事では、その仮説検証の過程や調査記録を紹介します。",
    tags: ["インターン", "Web"],
    hosting: WantedlyBlog,
  },
  {
    publishedAt: "2023-09-29",
    url: "https://tech.pepabo.com/2023/09/29/summer-internship-2023-ran350/",
    title:
      "【GMO ペパボ サマーインターン 2023】SUZURI 事業部で ショップページ刷新 と SNS シェア文生成機能をリリースした話 (らん)",
    description:
      "GMO ペパボサマーインターン 2023 にて SUZURI 事業部で行った取り組みやイベントを中心に、インターン参加記録をお送りします。",
    tags: ["インターン", "Web"],
    hosting: PepaboTechPortal,
  },
  {
    publishedAt: "2023-07-22",
    url: "https://cysec.ise.ritsumei.ac.jp/2023/07/22/cytex/",
    title: "GitHub Codespacesを用いた日本語LaTeX執筆環境『CyTeX』を作った話",
    description:
      "環境構築が容易で、Git管理可能、無料で利用可能な日本語LaTeX執筆環境『CyTeX』の紹介。",
    tags: ["開発環境", "GitHub", "論文執筆"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2023-07-13",
    url: "https://cysec.ise.ritsumei.ac.jp/2023/07/13/sec-dogo/",
    title: "サイバーセキュリティシンポジウム道後2023 参加記録",
    description: `6月29日〜6月30日にかけて サイバーセキュリティシンポジウム道後2023 が愛媛県の道後にて開催され、
      学生研究賞発表のために参加してきました。`,
    tags: ["セキュリティ", "研究", "参加記"],
    hosting: CysecLab,
  },
  {
    publishedAt: "2023-06-28",
    url: "https://ipsj.ixsq.nii.ac.jp/ej/?action=pages_view_main&active_action=repository_view_main_item_detail&item_id=228078&item_no=1&page_id=13&block_id=8",
    title: "32bitを超えるtime_t型をもつ環境における2038年問題の検出手法の提案",
    description: "マルチメディア，分散，協調とモバイルシンポジウム2023論文集",
    tags: ["2038年問題", "研究"],
    hosting: IPSJ,
  },
  {
    publishedAt: "2022-12-27",
    url: "https://qiita.com/80andco_tech_pr/items/10af32308f7b22c8b052",
    title: "スキーマ駆動開発 with Open API",
    description: "社内勉強会で登壇した内容を記事に書き起こしてもらいました。",
    tags: ["Web", "登壇"],
    hosting: Qiita,
  },
  {
    publishedAt: "2021-12-20",
    url: "http://www.rcc.ritsumei.ac.jp/2021/1220_12435/",
    title:
      "正規表現が ReDoS 脆弱になる 3 つの経験則 | アドベントカレンダー 2021 20日目",
    description:
      "正規表現がReDoS脆弱性になる原因、典型的な3つのパターン、その対策方法についてのまとめ。便利な正規表現ツールやライブラリも紹介！",
    tags: ["セキュリティ"],
    hosting: RCCBlog,
  },
  {
    publishedAt: "2020-12-19",
    url: "http://www.rcc.ritsumei.ac.jp/2020/1219_11083/",
    title:
      "#Nodevember と 3DCGにおけるノードの魅力 | アドベントカレンダー 2020 19日目",
    description:
      "#Nodevemberは、毎年11月に行われるノードベースの3DCG作品を盛り上げるSNS上のイベントです。#Nodevemberを通して3DCGにおけるノードの魅了をお伝えします。",
    tags: ["3DCG"],
    hosting: RCCBlog,
  },
];
