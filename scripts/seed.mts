// Fills a running RetroBid API with demo users, auctions, and bids.
// Run it with: node scripts/seed.mts
// It only uses the HTTP API, so it works with every backend that follows the RetroBid contract.

const apiUrl = process.env.RETROBID_API_URL ?? 'http://localhost:4000';
const password = 'retro-demo-password';

type Listing = {
  title: string;
  description: string;
  startingPriceInCents: number;
  endsInMinutes?: number;
};

async function request(path: string, body: unknown, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok && response.status !== 409) {
    throw new Error(
      `POST ${path} answered ${response.status}: ${await response.text()}`,
    );
  }
  return response.json();
}

async function signIn(username: string): Promise<string> {
  // 409 means the user exists from an earlier run, the login still works
  await request('/auth/register', { username, password });
  const { accessToken } = await request('/auth/login', { username, password });
  return accessToken;
}

async function list(token: string, listing: Listing): Promise<string> {
  const { endsInMinutes, ...fields } = listing;
  const endsAt = endsInMinutes
    ? new Date(Date.now() + endsInMinutes * 60_000).toISOString()
    : undefined;
  const auction = await request('/auctions', { ...fields, endsAt }, token);
  return auction.id;
}

async function bid(token: string, auctionId: string, amountInCents: number) {
  await request(`/auctions/${auctionId}/bids`, { amountInCents }, token);
}

const rita = await signIn('retro_rita');
const sam = await signIn('synth_sam');
const pete = await signIn('pixel_pete');

const c64 = await list(rita, {
  title: 'Commodore 64 with 1541 Floppy Drive',
  description: 'Breadbin C64, tested, with power supply and two joysticks.',
  startingPriceInCents: 12000,
});
const gameBoy = await list(rita, {
  title: 'Game Boy Color, Atomic Purple',
  description: 'Light scratches on the screen cover, battery cover included.',
  startingPriceInCents: 3500,
});
const synth = await list(sam, {
  title: 'Roland Juno-106',
  description: 'All six voices work. Serviced last year.',
  startingPriceInCents: 90000,
});
await list(sam, {
  title: 'Polaroid SX-70',
  description:
    'Folding instant camera, leather in good shape. Film not included.',
  startingPriceInCents: 9000,
});
await list(pete, {
  title: 'Sega Dreamcast with VMU',
  description: 'European console, one controller, one VMU.',
  startingPriceInCents: 4500,
});
// These two end one minute after the seed, so you can test closed auctions
const atari = await list(rita, {
  title: 'Atari 2600 Bundle',
  description: 'Woody console with five cartridges.',
  startingPriceInCents: 2000,
  endsInMinutes: 1,
});
await list(pete, {
  title: 'Walkman WM-2',
  description: 'Needs a new belt.',
  startingPriceInCents: 1500,
  endsInMinutes: 1,
});

await bid(sam, c64, 12000);
await bid(pete, c64, 13500);
await bid(sam, gameBoy, 3500);
await bid(pete, synth, 95000);
await bid(sam, atari, 2000);
await bid(pete, atari, 2500);

console.log(
  `Seeded ${apiUrl}. Users retro_rita, synth_sam, and pixel_pete share the password "${password}".`,
);
