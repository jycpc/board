import { mkdir, writeFile } from 'node:fs/promises';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url, validate) {
  const host = new URL(url).hostname;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error('API request failed.');
      const payload = await response.json();
      if (!validate(payload)) throw new Error('Invalid API response.');
      return payload;
    } catch {
      if (attempt === 3) throw new Error(`Could not fetch complete ratings from ${host} after 3 attempts.`);
      console.warn(`${host}: request failed, retrying (${attempt + 1}/3).`);
      await wait(2200 * attempt);
    }
  }
}

function readBoard() {
  const source = process.env.BOARD_JSON;
  if (!source) throw new Error('BOARD_JSON environment variable is required.');

  let boardSource;
  try {
    boardSource = JSON.parse(source);
  } catch {
    throw new Error('BOARD_JSON must contain valid JSON.');
  }
  if (!boardSource || typeof boardSource !== 'object' || Array.isArray(boardSource)) {
    throw new Error('BOARD_JSON must be an object keyed by grade.');
  }

  const players = [];
  const grades = Object.entries(boardSource).map(([grade, teams]) => {
    if (!Array.isArray(teams)) {
      throw new Error(`Grade ${grade} in BOARD_JSON must contain a teams array.`);
    }
    return {
      grade,
      teams: teams.map((team) => {
        if (
          !team
          || typeof team.name !== 'string'
          || !team.members
          || typeof team.members !== 'object'
          || Array.isArray(team.members)
        ) {
          throw new Error(`Each team in grade ${grade} must contain a name and members object.`);
        }
        return {
          name: team.name,
          members: Object.entries(team.members).map(([name, account]) => {
            if (
              !name
              || !account
              || typeof account !== 'object'
              || Array.isArray(account)
              || (account.cf != null && typeof account.cf !== 'string')
              || (account.at != null && typeof account.at !== 'string')
              || (account.captain != null && typeof account.captain !== 'boolean')
            ) {
              throw new Error(`Each member in grade ${grade} must map a name to account handles and an optional captain flag.`);
            }
            const member = {
              name,
              cfHandle: account.cf ?? '',
              atHandle: account.at ?? '',
              ...(account.captain ? { captain: true } : {}),
              codeforces: null,
              atcoder: null,
            };
            players.push(member);
            return member;
          }),
        };
      }),
    };
  });

  if (players.length === 0) throw new Error('BOARD_JSON contains no members.');
  return { grades, players };
}

async function codeforces(handles) {
  const query = new URLSearchParams({ handles: handles.join(';') });
  const payload = await getJson(`https://codeforces.com/api/user.info?${query}`, (data) => (
    data?.status === 'OK'
    && Array.isArray(data.result)
    && handles.every((handle) => data.result.some((info) => (
      typeof info?.handle === 'string' && info.handle.toLowerCase() === handle.toLowerCase()
    )))
  ));
  return payload.result;
}

let lastAtCoderRequest = 0;
async function atcoderHistory(handle) {
  const delay = 1150 - (Date.now() - lastAtCoderRequest);
  if (delay > 0) await wait(delay);
  const url = `https://kenkoooo.com/atcoder/proxy/users/${encodeURIComponent(handle)}/history/json`;
  const history = await getJson(url, Array.isArray);
  lastAtCoderRequest = Date.now();
  return history;
}

const { grades, players } = readBoard();
const handles = [...new Set(players.map((person) => person.cfHandle).filter(Boolean))];
const codeforcesInfo = handles.length ? await codeforces(handles) : [];
const infoByHandle = new Map(codeforcesInfo.map((info) => [info.handle.toLowerCase(), info]));
for (const person of players) {
  const info = infoByHandle.get(person.cfHandle.toLowerCase());
  if (info) {
    person.codeforces = {
      rating: info.rating ?? 0,
      maxRating: info.maxRating ?? 0,
    };
  }
}

const atHandles = [...new Set(players.map((person) => person.atHandle).filter(Boolean))];
const atRatingsByHandle = new Map();
for (const [index, handle] of atHandles.entries()) {
  const history = await atcoderHistory(handle);
  const rated = history.filter((entry) => entry.IsRated);
  atRatingsByHandle.set(handle.toLowerCase(), {
    rating: history.at(-1)?.NewRating ?? 0,
    maxRating: Math.max(0, ...rated.map((entry) => entry.NewRating ?? 0)),
  });
  if ((index + 1) % 5 === 0 || index + 1 === atHandles.length) {
    console.log(`AtCoder histories fetched: ${index + 1}/${atHandles.length}`);
  }
}
for (const person of players) {
  person.atcoder = atRatingsByHandle.get(person.atHandle.toLowerCase())
    ?? { rating: 0, maxRating: 0 };
}

const board = {
  generatedAt: new Date().toISOString(),
  grades,
};
await mkdir('public/data', { recursive: true });
await writeFile('public/data/ratings.json', `${JSON.stringify(board, null, 2)}\n`);
console.log(`Wrote local ratings for ${players.length} people.`);
