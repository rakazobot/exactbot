import { execFileSync } from "node:child_process";
import {
	readFileSync,
	writeFileSync,
	existsSync,
	mkdirSync,
	copyFileSync,
	symlinkSync,
	readlinkSync,
	lstatSync,
	unlinkSync,
} from "node:fs";
import { resolve, dirname } from "node:path";

const root = process.cwd();
const command = process.argv[2];
const upstream =
	process.env.RAKAZO_SOURCE || "https://github.com/elie222/rakazo.git";
const run = (cwd, bin, ...args) =>
	execFileSync(bin, args, { cwd, stdio: "inherit" });
const git = (cwd, ...args) =>
	execFileSync("git", args, { cwd, encoding: "utf8" }).trimEnd();
const pin = (name) => {
	const sha = readFileSync(name + ".lock", "utf8").trim();
	if (!/^[a-f0-9]{40}$/.test(sha))
		throw Error("Invalid commit in " + name + ".lock");
	return sha;
};
if (command === "update") {
	const next = git(
		root,
		"ls-remote",
		"--exit-code",
		upstream,
		"refs/heads/main",
	).split("\t")[0];
	if (!/^[a-f0-9]{40}$/.test(next)) throw Error("Missing upstream main");
	writeFileSync("rakazo.lock", next + "\n");
	process.exit(0);
}
function checkout(url, sha) {
	const dir = resolve(".rakazo", sha);
	if (!existsSync(dir + "/.git")) run(root, "git", "init", "-q", dir);
	if (!existsSync(dir + "/.git/ready")) {
		run(dir, "git", "fetch", "--no-tags", "--depth=1", url, sha);
		run(dir, "git", "checkout", "--detach", sha);
		writeFileSync(dir + "/.git/ready", sha);
	}
	if (git(dir, "rev-parse", "HEAD") !== sha)
		throw Error("Unexpected workspace HEAD");
	return dir;
}
const ws = checkout(upstream, pin("rakazo"));
const work = (...args) => run(ws, ...args);
const paths = ["apps/exact"];
const files = (cwd, ...flags) =>
	git(cwd, "ls-files", "-z", ...flags, "--", ...paths)
		.split("\0")
		.filter(Boolean);
const manifest = ws + "/.git/client-files";
const previous = existsSync(manifest)
	? JSON.parse(readFileSync(manifest))
	: files(ws);
const current = files(
	root,
	"--cached",
	"--others",
	"--exclude-standard",
).filter((f) => existsSync(f));
for (const f of previous) {
	if (!current.includes(f) && existsSync(ws + "/" + f))
		unlinkSync(ws + "/" + f);
}
for (const f of current) {
	const to = ws + "/" + f;
	mkdirSync(dirname(to), { recursive: true });
	if (lstatSync(to, { throwIfNoEntry: false })?.isSymbolicLink())
		unlinkSync(to);
	if (lstatSync(f).isSymbolicLink()) symlinkSync(readlinkSync(f), to);
	else if (!existsSync(to) || !readFileSync(f).equals(readFileSync(to)))
		copyFileSync(f, to);
}
writeFileSync(manifest, JSON.stringify(current));
console.log("Rakazo workspace", ws);
if (command === "setup" || !existsSync(ws + "/.git/installed")) {
	work("pnpm", "install", "--no-frozen-lockfile");
	work("pnpm", "db:generate");
	writeFileSync(ws + "/.git/installed", "ok");
}
if (command === "backend") {
	work("bash", "apps/exact/tools/dev-backend.sh", "--connectors");
	process.exit(0);
}
const app = ws + "/apps/exact";
if (command === "dev" && !existsSync(app + "/.env.local"))
	writeFileSync(app + "/.env.local", "RAKAZO_API_URL=http://127.0.0.1:3140\n");
const bun = (...args) => run(app, "bun", ...args);
if (!existsSync(app + "/.exact/checkout/packages")) bun("exact.mjs", "--help");
bun("run", "shared");
if (command === "parity") work("node", "scripts/feature-map/parity.mjs");
if (command === "verify") {
	for (const target of ["web", "macos"])
		bun("exact.mjs", "test", target, "tests/rich-cards.test.contract");
}
if (["build", "dev"].includes(command)) {
	process.env.EXACT_IDENTITY ??= "-";
	bun("exact.mjs", "mac", ...(command === "dev" ? ["--run"] : []));
}
if (command === "benchmark") {
	if (!existsSync(process.env.EXACT_MAC_BIN || ""))
		throw Error("Set EXACT_MAC_BIN to your Exact development executable");
	const bench = checkout(
		"https://github.com/rakazobot/bloodbot.git",
		pin("bloodbot"),
	);
	for (const f of git(
		bench,
		"ls-files",
		"--",
		"apps/blood-bot/local.sh",
		"packages/testkit/src/blood-bot",
	).split("\n")) {
		mkdirSync(dirname(ws + "/" + f), { recursive: true });
		copyFileSync(bench + "/" + f, ws + "/" + f);
	}
	for (const client of ["--exact", "--electron"])
		work("bash", "apps/blood-bot/local.sh", "--perf", "--paired", client);
}
