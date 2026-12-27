import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectData } from "./collect.mjs";
import { renderPage } from "./page.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const data = await collectData();
await writeFile(path.join(here, "index.html"), renderPage(data), "utf8");
const c = data.counters;
console.log("dashboard snapshot -> coord/dashboard/index.html · tasks " + c.done + "/" + c.total + " · stages " + c.stagesDone + "/" + c.stages + " · wiki " + c.wiki + " · reports " + c.reports + " · HEAD " + (data.git.head ? data.git.head.short : "?"));
