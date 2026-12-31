// 襤褸の継ぎ当てになる、サイトの変更履歴を書き出す。
// 古い順に [ハッシュの先頭 14 桁, 変更した行数]。
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const OUTPUT = new URL("../src/feature/boro/changes.json", import.meta.url);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

// 手元のビルドでは書き換えない。更新したいときは npm run changes を使う
if (!process.env.CI && !process.argv.includes("--write")) process.exit();

try {
  if (git("rev-parse", "--is-shallow-repository") === "true") {
    console.log("changes: 履歴が途中までしかないので、今あるものを使う");
    process.exit();
  }
  const log = git(
    "log",
    "--no-merges",
    "--reverse",
    "--shortstat",
    "--format=@%H"
  );
  const changes = log
    .split("@")
    .slice(1)
    .map((entry) => {
      const lines = [...entry.matchAll(/(\d+) (?:insertion|deletion)/g)];
      return [
        entry.slice(0, 14),
        lines.reduce((sum, [, count]) => sum + Number(count), 0),
      ];
    });
  writeFileSync(OUTPUT, `${JSON.stringify(changes)}\n`);
  console.log(`changes: ${changes.length} 件`);
} catch (error) {
  console.log("changes: 履歴を読めないので、今あるものを使う", error.message);
}
