import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fetchGitHub, fetchWaka } from "./data.mjs";
import { renderProfile } from "./tools/gen-readme.mjs";

const [github, waka] = await Promise.all([fetchGitHub(), fetchWaka()]);
if (!waka) console.warn("WakaTime unavailable. Keeping the last published hour count if present.");
const previous = existsSync("README.md") ? readFileSync("README.md", "utf8") : "";
const { readme, chart, mobile } = renderProfile({ github, waka }, previous);
mkdirSync("assets", { recursive: true });
writeFileSync("assets/skyline.svg", chart);
writeFileSync("assets/skyline-mobile.svg", mobile);
writeFileSync("README.md", readme);
