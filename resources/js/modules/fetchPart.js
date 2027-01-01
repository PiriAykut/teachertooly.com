// Fetching a piece of the app (a tool, the 3D kit) when it is first needed. The connection may
// hiccup, and after an update of the site a page opened before it asks for files that are gone:
// so it is tried again, and then the page is opened anew, which brings the new files. What is on
// the board is kept on the device and comes back with it.

const PAUSES = [0, 500, 1500];
const KEY = "tt-renewed";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Every browser says it in its own words.
export const isFetchError = (error) => /dynamically imported|importing a module|module script|preload css|failed to fetch|load failed|error loading/i.test(String(error?.message ?? error));

// Not while something would be cut off by it, and not over and over.
const mayRenew = () => navigator.onLine !== false && !document.fullscreenElement
  && !document.querySelector('.classroom-panel:is([data-tool="soundrecording"], [data-tool="camera"], [data-tool="volumemeter"], [data-tool="localmedia"])');
function renew() {
  try {
    if (!mayRenew() || Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 60000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export async function fetchPart(load) {
  let problem;
  for (const pause of PAUSES) {
    if (pause) await wait(pause);
    try {
      return await load();
    } catch (error) {
      if (!isFetchError(error)) throw error;
      problem = error;
    }
  }
  // The new page takes over; until then the tool goes on "opening".
  if (renew()) await wait(20000);
  throw problem;
}
