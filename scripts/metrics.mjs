import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const { name } = JSON.parse(readFileSync("package.json"));
const api = (path) =>
	JSON.parse(
		execFileSync("gh", ["api", "repos/rakazobot/" + name + path], {
			encoding: "utf8",
		}),
	);
const data = {
	date: new Date().toISOString(),
	name,
	stars: api("").stargazers_count,
};
for (const metric of ["views", "clones", "popular/referrers"]) {
	try {
		const result = api("/traffic/" + metric);
		data[metric] = Array.isArray(result)
			? result.map(({ referrer, count, uniques }) => ({
					referrer,
					count,
					uniques,
				}))
			: result;
	} catch {
		console.error("Traffic requires repository permissions.");
	}
}
console.log(JSON.stringify(data, null, 2));
