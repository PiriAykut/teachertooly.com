// Browser and system from what a device sent. A web page cannot learn the computer's name.
export function systemOf(agent) {
  if (!agent) return null;
  const system = [["Android", /Android/], ["iOS", /iPhone|iPad/], ["Windows", /Windows/], ["macOS", /Mac OS X/], ["ChromeOS", /CrOS/], ["Linux", /Linux/]].find(([, found]) => found.test(agent))?.[0];
  const browser = [["Edge", /Edg\/(\d+)/], ["Opera", /OPR\/(\d+)/], ["Samsung", /SamsungBrowser\/(\d+)/], ["Firefox", /Firefox\/(\d+)/], ["Chrome", /Chrome\/(\d+)/], ["Safari", /Version\/(\d+).*Safari/]]
    .map(([name, found]) => agent.match(found) && `${name} ${agent.match(found)[1]}`).find(Boolean);
  return [system, browser].filter(Boolean).join(" · ") || null;
}
