// System and browser from what the other device sent, as the web's pairing page shows it.
export function systemOf(agent: string | null | undefined): string | null {
  if (!agent) return null;
  const systems: [string, RegExp][] = [["Android", /Android/], ["iOS", /iPhone|iPad/], ["Windows", /Windows/], ["macOS", /Mac OS X/], ["ChromeOS", /CrOS/], ["Linux", /Linux/]];
  const browsers: [string, RegExp][] = [["Edge", /Edg\/(\d+)/], ["Opera", /OPR\/(\d+)/], ["Samsung", /SamsungBrowser\/(\d+)/], ["Firefox", /Firefox\/(\d+)/], ["Chrome", /Chrome\/(\d+)/], ["Safari", /Version\/(\d+).*Safari/]];
  const system = systems.find(([, found]) => found.test(agent))?.[0];
  const browser = browsers.map(([name, found]) => agent.match(found) && `${name} ${agent.match(found)![1]}`).find(Boolean);
  return [system, browser].filter(Boolean).join(" · ") || null;
}
