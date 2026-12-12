import { lettering } from "../type/lettering.mjs";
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
function bridge(weeks, maxHeight) {
  const peak = Math.max(...weeks.map((w) => w.total));
  const towers = weeks.map(({ start, end, total }, i) => {
    const x = 21 + i * 20;
    const h = total ? Math.max(1, Math.round(maxHeight * total / peak)) : 0;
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
  return `${towers.join("\n")}
<path stroke="#ebd1a2" d="M20 206H1060M20 208H1060"/>
${arches.join("\n")}`;
}

const gold = "#ebd1a2";
const paper = "#f6efde";
const ink = "#0c0b12";

function moon(x, y, size) {
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <circle r="120" fill="#f63646"/>
    <circle cx="-16" cy="-12" r="114" fill="${ink}"/>
    <path fill="#ba1939" d="M-126 42L-54 38H136L-72 43ZM-91 54L143 48L158 50Z"/>
    <path fill="${gold}" d="M68 -101l5 17 23 2-22 3-4 19-4-18-25-3 24-3Z
      M-126 -20q15 -3 26 4q8 -15 37 -16q-24 7 -34 22q-11 -8 -29 -10
      M-56 0q11 0 17 5q6 -6 18 -7q-12 4 -18 11q-8 -7 -17 -9
      M-88 24l12 4 16-8-16 13Z"/>
  </g>`;
}

function skyline(weeks, activity, mobile) {
  const { line, definitions } = lettering();
  const { since, lifetime, total, active, merged, reading, caption } = activity;
  const width = mobile ? 840 : 1600;
  const height = mobile ? 654 : 748;
  const label = (text, x, y, size, max) => line(text, x, y, size, max, "italic", gold, "middle");
  const figure = (text, x, y, size, max) => line(text, x, y, size, max, "display", paper, "middle");
  const top = mobile ? [
    line("Contributions", 420, 71, 53, 380, "roman", paper, "middle"),
    moon(420, 179, .6),
    figure(lifetime, 181, 191, 108, 293),
    label("Since " + since, 181, 247, 45, 283),
    figure(total, 659, 191, 108, 293),
    label("Last 52 weeks", 659, 247, 45, 283),
  ] : [
    moon(800, 163, 1),
    figure(lifetime, 350, 180, 181, 550),
    label("Contributions since " + since, 350, 257, 54, 566),
    figure(total, 1250, 180, 181, 550),
    label("Last 52 weeks", 1250, 257, 54, 560),
  ];
  const baseline = mobile ? 417 : 459;
  const scale = width / 1080;
  const city = `<g transform="translate(0 ${baseline - 204 * scale}) scale(${scale})">${bridge(weeks, mobile ? 163 : 104)}</g>`;
  const metrics = [
    [active, active === "1" ? "Active day" : "Active days"],
    [merged, merged === "1" ? "Merged PR" : "Merged PRs"],
  ];
  if (reading) metrics.push([number.format(reading.hours), reading.hours === 1 ? "Coding hour" : "Coding hours"]);
  const column = width / metrics.length;
  const bottom = metrics.map(([value, name], i) => {
    const x = column * (i + .5);
    const divider = i === 0 ? "" : `<g transform="translate(${column * i} ${mobile ? 540 : 615})">
      <path stroke="#76654e" stroke-width="2" d="M0 -64V64"/>
      <path fill="#f63646" d="M0-15 8 0 0 15 -8 0Z"/>
    </g>`;
    return divider + figure(value, x, mobile ? 548 : 622, mobile ? 94 : 119, column * .8)
      + label(name, x, mobile ? 610 : 692, mobile ? 44 : 51, column * .86);
  });
  return frame(width, height,
    [definitions(), `<rect width="100%" height="100%" fill="${ink}"/>`, ...top, city, ...bottom].join("\n"), caption);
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
  const { since, totals, openSource } = github;
  const { merged, repos } = openSource;
  if (!Number.isInteger(since) || !Number.isSafeInteger(totals.contributions) || totals.contributions < total)
    throw new Error("Invalid lifetime contributions");
  const active = github.weeks.flat().slice(-weeks.length * 7).filter(day => day.count > 0).length;
  const reading = lastReading(waka, previous);
  const activity = {
    since, caption, reading, lifetime: number.format(totals.contributions),
    total: number.format(total), active: number.format(active),
    merged: number.format(merged), projects: number.format(repos.length),
  };
  const alt = [
    caption + ". " + activity.active + (active === 1 ? " active day" : " active days") + " in 52 weeks.",
    activity.lifetime + " contributions since " + since + ".",
    total ? "One tower per week. Red marks the busiest." : "",
    reading ? number.format(reading.hours) + " hours on WakaTime." : "",
    reading?.languages ? "Most time spent on " + reading.languages + "." : "",
    `View ${activity.merged} ${merged === 1 ? "PR" : "PRs"} merged in ${activity.projects} public ${repos.length === 1 ? "repository" : "repositories"} outside my account.`,
  ].filter(Boolean).join(" ");
  const contributions = "https://github.com/search?q=author%3Adarkyeg+is%3Apr+is%3Amerged+is%3Apublic+-user%3Adarkyeg&type=pullrequests";
  // A line starting with <source> opens a separate HTML block in GitHub Markdown.
  const readme = `<a href="https://darky.dev"><picture><source media="(max-width: 640px)" srcset="./cover-mobile.svg"><img src="./cover.svg" width="100%" alt="Darky · Youssef Khalil · Portfolio"></picture></a>

<a href="https://github.com/oroo-lang"><img src="./assets/oroo.svg" width="100%" alt="Oroo · Programming language in design"></a>

<a href="${contributions}"><picture><source media="(max-width: 640px)" srcset="./assets/skyline-mobile.svg"><img src="./assets/skyline.svg" width="100%" alt="${alt}"></picture></a>
${reading ? `\n<!-- waka ${reading.hours} ${reading.languages} -->\n` : ""}`;
  return { readme, chart: skyline(weeks, activity, false), mobile: skyline(weeks, activity, true) };
}
