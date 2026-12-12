import { frame } from "./frame.mjs";
const number = new Intl.NumberFormat("en-US");
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// Use exactly 364 days, including the latest one. Calendar weeks would end with a partial tower.
export function weeklyTotals(weeks) {
  const days = weeks.flat().slice(-364);
  if (days.length !== 364) throw new Error("Expected 52 weeks of activity");
  for (const [i, day] of days.entries()) {
    const stamp = Date.parse(day.date);
    if (!Number.isFinite(stamp) || (i && stamp - Date.parse(days[i - 1].date) !== 86400000) ||
        !Number.isSafeInteger(day.count) || day.count < 0) {
      throw new Error("Expected continuous dates with nonnegative contribution counts");
    }
  }
  const result = [];
  for (let i = 0; i < days.length; i += 7) {
    result.push({
      start: days[i].date,
      end: days[i + 6].date,
      total: days.slice(i, i + 7).reduce((sum, d) => sum + d.count, 0),
    });
  }
  return result;
}

const interval = (start, end) => date.format(new Date(start)) + " – " + date.format(new Date(end));

// The flat roof line is the data point. The arches and eclipse sit behind it.
function skyline(weeks, caption, metrics) {
  const peak = Math.max(...weeks.map((w) => w.total));
  const towers = weeks.map(({ start, end, total }, i) => {
    const x = 21 + i * 20;
    const h = total ? Math.max(1, Math.round(166 * total / peak)) : 0;
    const windows = [];
    for (let y = 190; y > 203 - h; y -= 9) {
      for (let j = 0; j < 3; j++) {
        if ((y / 3 + i * 7 + j * 3) % 10 < 6) windows.push("M" + (3 + j * 5) + " " + y + "v4");
      }
    }
    const fill = total === peak ? "#f63646" : "#ebd1a2";
    return `<g transform="translate(${x} 0)"><title>${interval(start, end)} · ${number.format(total)}</title>
<rect x="0" y="${204 - h}" width="18" height="${h}" fill="${fill}"/>${windows.length ? `<path stroke="#0c0b12" stroke-width="2" d="${windows.join("")}"/>` : ""}</g>`;
  });
  const arches = Array.from({ length: 13 }, (_, i) =>
    `<path transform="translate(${20 + 80 * i} 0)" d="M0 239V210H80V239H75C65 205 15 205 5 239ZM9 239C19 211 61 211 71 239" fill="#0c0b12" stroke="#ebd1a2" stroke-width="1.2"/>`);
  return frame(1080, 505, `<rect width="1080" height="505" fill="#0c0b12"/>
<g transform="translate(0 60)">
<g font-family="Arial, sans-serif" font-size="30" fill="#ebd1a2">
  <text x="30" y="-2" letter-spacing="2">52 WEEKS</text>
  <path fill="#f63646" d="M228-24l7 12-7 12-7-12Z"/>
  <path stroke="#76654e" stroke-width="1.6" d="M252-12H560"/>
  <text x="1050" y="-2" text-anchor="end">${interval(weeks[0].start, weeks.at(-1).end)}</text>
</g>
<g fill="#f63646">
  <circle cx="198" cy="121" r="84"/>
  <circle cx="200" cy="114" r="78" fill="#0c0b12"/>
  <path d="M36 143H241L299 145H158ZM89 153L198 151H420L224 154Z"/>
</g>
<g fill="#ebd1a2">
  <path d="M228 128q10 -1 15 4q7 -12 22 -12q-14 3 -21 16q-9 -7 -16 -8M284 92q11 0 17 5q6 -6 18 -7q-12 4 -18 11q-8 -7 -17 -9M350 111l9 2 12 -5 -12 8Z"/>
  <path d="M147 54l6 -3 3 -14 3 13 9 2 -10 3 -2 13 -3 -12Z"/>
</g>
${towers.join("\n")}
<path stroke="#ebd1a2" d="M20 206H1060M20 208H1060"/>
${arches.join("\n")}
${stats(metrics)}
</g>
`, caption);
}

function stats(entries) {
  const width = 1080 / entries.length;
  return entries.map(([value, label], i) => {
    const amount = number.format(value);
    const size = Math.min(103, Math.floor((width - 44) / (amount.length * .57)));
    return `<g transform="translate(${width * (i + 0.5)} 344)" font-family="Georgia, Times New Roman, serif" text-anchor="middle">
${i ? `  <path d="M${-width/2} -58v105" stroke="#51414a" stroke-width="2"/><path fill="#f63646" transform="translate(${-width/2} -6)" d="M0-13 7 0 0 13 -7 0Z"/>` : ""}
  <text fill="#f6efde" font-size="${size}" font-weight="bold" letter-spacing="-4">${amount}</text>
  <text fill="#ebd1a2" y="54" font-size="34" font-family="Arial, sans-serif">${label}</text>
</g>`;
  }).join("\n");
}

// Keep a compact, numeric fallback for a refresh when WakaTime is offline.
function lastReading(waka, previous) {
  if (waka) return { hours: Math.round(waka.total / 3600), languages: waka.languages.slice(0, 3)
    .map(({ name }) => name.replace(/[^a-zA-Z0-9 .+#_-]/g, "")).filter(Boolean).join(", ") };
  const saved = previous.match(/<!-- waka (\d+) ([a-zA-Z0-9 .+#_,-]*) -->/);
  return saved ? { hours: Number(saved[1]), languages: saved[2] } : null;
}

export function renderProfile({ github, waka }, previous = "") {
  const weeks = weeklyTotals(github.weeks);
  const period = interval(weeks[0].start, weeks.at(-1).end);
  const total = weeks.reduce((sum, w) => sum + w.total, 0);
  const caption = `${number.format(total)} contributions · ${period}`;
  const { merged } = github.openSource;
  const reading = lastReading(waka, previous);
  const metrics = [[total, "Contributions"], [merged, "Merged PRs"]];
  if (reading) metrics.push([reading.hours, "Coding hours"]);
  const alt = [
    caption,
    total ? "One tower per week. Red marks the busiest." : "",
    `${number.format(merged)} PRs merged in other projects.`,
    reading ? `${number.format(reading.hours)} hours on WakaTime. ${reading.languages}` : "",
  ].filter(Boolean).join(" ");
  // A line starting with <source> opens a separate HTML block in GitHub Markdown.
  const readme = `<a href="https://darky.dev"><picture><source media="(max-width: 640px)" srcset="./cover-mobile.svg"><img src="./cover.svg" width="100%" alt="Darky · Youssef Khalil · Portfolio"></picture></a>

<a href="https://github.com/oroo-lang"><img src="./assets/oroo.svg" width="100%" alt="Oroo · Programming language in design"></a>

<img src="./assets/skyline.svg" width="100%" alt="${alt}">
${reading ? `\n<!-- waka ${reading.hours} ${reading.languages} -->\n` : ""}`;
  return { readme, chart: skyline(weeks, caption, metrics) };
}
