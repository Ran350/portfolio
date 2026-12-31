// 襤褸の継ぎ当てになる、依存パッケージから取り除かれた脆弱性を書き出す。
// ロックファイルの過去の版を順に npm の脆弱性情報と突き合わせ、
// 前の版には当てはまり、次の版では当てはまらなくなったものを 1 件と数える。
// 直した順に [深刻さ 0..3, 場所と刺し子の元になる値, 布の元になる値]。
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

const OUTPUT = new URL("../src/feature/boro/fixes.json", import.meta.url);
const ADVISORIES =
  "https://registry.npmjs.org/-/npm/v1/security/advisories/bulk";
const LOCKS = ["package-lock.json", "yarn.lock"];
const SEVERITY = { low: 0, moderate: 1, high: 2, critical: 3 };

const git = (args, input) =>
  execFileSync("git", args, { input, maxBuffer: 1 << 30, timeout: 60_000 });
const lines = (args) => git(args).toString().trim().split("\n");
const hash = (text, length) =>
  createHash("sha256").update(text).digest("hex").slice(0, length);

/** ロックファイルの過去の版を、古い順に。1 回の git でまとめて読む */
const readLocks = () => {
  const revisions = lines([
    "log",
    "--no-merges",
    "--reverse",
    "--format=%H",
    "--",
    ...LOCKS,
  ]);
  const out = git(
    ["cat-file", "--batch"],
    revisions.flatMap((r) => LOCKS.map((file) => `${r}:${file}`)).join("\n")
  );
  const files = [];
  for (let at = 0; at < out.length; ) {
    const end = out.indexOf(10, at);
    const head = out.toString("utf8", at, end);
    at = end + 1;
    if (head.endsWith(" missing")) {
      files.push("");
      continue;
    }
    const size = Number(head.split(" ")[2]);
    files.push(out.toString("utf8", at, at + size));
    at += size + 1;
  }
  return revisions
    .map((_, i) => installed(files[i * 2], files[i * 2 + 1]))
    .filter((lock) => lock.size);
};

/** 「名前 版」の集まり */
const installed = (npm, yarn) => {
  const found = new Set();
  if (npm) {
    const { packages, dependencies } = JSON.parse(npm);
    const walk = (tree) => {
      for (const [name, entry] of Object.entries(tree ?? {})) {
        found.add(`${name} ${entry.version}`);
        walk(entry.dependencies);
      }
    };
    if (!packages) walk(dependencies);
    for (const [path, { version }] of Object.entries(packages ?? {})) {
      if (path && version) {
        found.add(`${path.split("node_modules/").at(-1)} ${version}`);
      }
    }
  }
  const entry =
    /^"?((?:@[^@/\n]+\/)?[^@"\n]+)@[^\n]*:\n\s+version:? "?([^"\n]+)/gm;
  for (const [, name, version] of yarn.matchAll(entry)) {
    found.add(`${name} ${version}`);
  }
  return found;
};

const parse = (version) => {
  const [core, pre] = version.replace(/^v/, "").split(/-(.+)/);
  const [major = 0, minor = 0, patch = 0] = core
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  return [major, minor, patch, pre ? 0 : 1];
};
const compare = (a, b) => a.reduce((result, n, i) => result || n - b[i], 0);
const TEST = {
  "<": (d) => d < 0,
  "<=": (d) => d <= 0,
  ">": (d) => d > 0,
  ">=": (d) => d >= 0,
  "=": (d) => d === 0,
};
const within = (version, range) =>
  range
    .split("||")
    .some((part) =>
      [...part.matchAll(/(<=|>=|<|>|=)?\s*(\d\S*)/g)].every(
        ([, operator = "=", bound]) =>
          TEST[operator](compare(parse(version), parse(bound)))
      )
    );

/** 「名前 版」ごとの、当てはまる脆弱性 */
const lookUp = async (locks) => {
  const versions = new Map();
  for (const lock of locks) {
    for (const key of lock) {
      const [name, version] = key.split(" ");
      if (!/^\d+\.\d+\.\d+/.test(version)) continue;
      if (!versions.has(name)) versions.set(name, new Set());
      versions.get(name).add(version);
    }
  }
  const names = [...versions.keys()];
  const batches = [];
  for (let i = 0; i < names.length; i += 150) {
    batches.push(names.slice(i, i + 150));
  }
  const replies = await Promise.all(
    batches.map(async (batch) => {
      const response = await fetch(ADVISORIES, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          Object.fromEntries(batch.map((n) => [n, [...versions.get(n)]]))
        ),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`npm ${response.status}`);
      return response.json();
    })
  );

  const affected = new Map();
  const advisories = new Map();
  for (const [name, list] of replies.flatMap((r) => Object.entries(r))) {
    for (const { url, severity, vulnerable_versions } of list) {
      const id = url.split("/").at(-1);
      advisories.set(id, { name, severity });
      for (const version of versions.get(name)) {
        if (!within(version, vulnerable_versions)) continue;
        const key = `${name} ${version}`;
        if (!affected.has(key)) affected.set(key, []);
        affected.get(key).push(id);
      }
    }
  }
  return { affected, advisories };
};

const findFixes = async () => {
  if (lines(["rev-parse", "--is-shallow-repository"])[0] === "true") {
    git(["fetch", "--quiet", "--unshallow"]);
  }
  const locks = readLocks();
  const { affected, advisories } = await lookUp(locks);
  const fixes = [];
  let previous = new Set();
  locks.forEach((lock, revision) => {
    const open = new Set([...lock].flatMap((key) => affected.get(key) ?? []));
    for (const id of [...previous].sort()) {
      if (open.has(id)) continue;
      const { name, severity } = advisories.get(id);
      fixes.push([
        SEVERITY[severity] ?? 0,
        hash(`${id} ${revision}`, 12),
        hash(name, 4),
      ]);
    }
    previous = open;
  });
  return fixes;
};

// 手元のビルドでは書き換えない。更新したいときは npm run fixes を使う
if (process.env.CI || process.argv.includes("--write")) {
  try {
    const fixes = await findFixes();
    if (!fixes.length) throw new Error("1 件も見つからない");
    writeFileSync(OUTPUT, `${JSON.stringify(fixes)}\n`);
    console.log(`fixes: ${fixes.length} 件`);
  } catch (error) {
    console.log("fixes: 調べられないので、今あるものを使う", error.message);
  }
}
