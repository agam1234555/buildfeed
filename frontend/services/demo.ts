// Sample data for the public demo (NEXT_PUBLIC_DEMO=1). Every person and project here is invented.
export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1';

const DAY = 86400000;
const REPO = 'https://github.com/agam1234555/buildfeed';
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();

type Status = 'active' | 'shipped' | 'wip' | 'paused' | 'abandoned';
type Project = [name: string, description: string, stack: string[], status: Status, stars: number, lastCommit: number];
type Person = [username: string, name: string, bio: string, momentum: number, claimed: boolean, stack: string[], projects: Project[]];

const PEOPLE: Person[] = [
  ['asha-demo', 'Asha Menon', 'Compilers by night, coursework by day.', 94, true, ['Rust', 'TypeScript', 'Go'], [
    ['tinyvm', 'A small virtual machine with a debugger you can step through', ['Rust'], 'active', 41, 0.2],
    ['regex-lens', 'See how a regular expression matches, one step at a time', ['TypeScript', 'React'], 'shipped', 28, 6],
    ['kv-from-scratch', 'Key-value store with a write-ahead log', ['Go'], 'wip', 9, 21]]],
  ['kabir-demo', 'Kabir Rao', 'Making campus life a bit less painful.', 88, true, ['Flutter', 'Node.js', 'PostgreSQL'], [
    ['bus-kab-aayegi', 'Live campus bus times from crowd reports', ['Flutter', 'Node.js'], 'shipped', 63, 1],
    ['mess-menu', 'Today’s mess menu with a rating for each dish', ['Flutter'], 'active', 17, 2],
    ['attendance-math', 'How many classes can I still miss?', ['JavaScript'], 'abandoned', 5, 410]]],
  ['meera-demo', 'Meera Iyer', 'Small models, honest benchmarks.', 81, true, ['Python', 'PyTorch', 'ML'], [
    ['leaf-doctor', 'Finds crop disease from a phone photo', ['Python', 'PyTorch'], 'shipped', 36, 3],
    ['tiny-tamil-asr', 'Speech recognition for Tamil on a laptop', ['Python', 'ML'], 'active', 22, 1]]],
  ['zoya-demo', 'Zoya Khan', 'Front-end, motion and too many side projects.', 76, false, ['React', 'Next.js', 'TypeScript'], [
    ['palette-from-photo', 'Pick colours for a site from any picture', ['Next.js', 'TypeScript'], 'shipped', 19, 9],
    ['scroll-poems', 'Poems that unfold as you scroll', ['React'], 'wip', 7, 14]]],
  ['arnav-demo', 'Arnav Pillai', 'Backend, queues and coffee.', 69, true, ['Go', 'Docker', 'PostgreSQL'], [
    ['retry-please', 'Job queue with sensible retries', ['Go', 'Docker'], 'active', 14, 4],
    ['log-river', 'Search a week of logs from the terminal', ['Go'], 'shipped', 11, 40]]],
  ['ishita-demo', 'Ishita Bose', 'Robots that mostly go straight.', 62, false, ['C++', 'Python'], [
    ['line-follower-v3', 'Line-following robot with a tuned PID loop', ['C++'], 'active', 8, 5],
    ['maze-solver', 'Flood-fill maze solver and simulator', ['Python'], 'shipped', 12, 71]]],
  ['rohan-demo', 'Rohan Das', 'Learning by rebuilding things.', 55, true, ['Java', 'Kotlin'], [
    ['split-karo', 'Split hostel bills without the arguments', ['Kotlin'], 'shipped', 10, 17],
    ['chess-clock', 'A clean chess clock for Android', ['Kotlin'], 'paused', 3, 96]]],
  ['nila-demo', 'Nila Suresh', 'Maps and open data.', 47, false, ['Python', 'JavaScript', 'Django'], [
    ['chennai-floods', 'Map of past waterlogging, street by street', ['Python', 'Django'], 'shipped', 24, 33]]],
  ['farhan-demo', 'Farhan Ali', 'Games with one button.', 38, false, ['C#', 'JavaScript'], [
    ['one-more-jump', 'A one-button platform game', ['C#'], 'wip', 6, 48]]],
  ['tara-demo', 'Tara Nair', 'First year. Everything is new.', 24, true, ['Python', 'Flask'], [
    ['book-swap', 'Swap second-hand textbooks on campus', ['Python', 'Flask'], 'wip', 2, 58],
    ['hello-flask', 'My first web app', ['Flask'], 'abandoned', 0, 390]]],
];

const USERS = PEOPLE.map(([username, name, bio, momentum_score, is_claimed, stack, projects]) => ({
  id: username, github_username: username, github_url: REPO, name, bio, location: 'Chennai', website: null,
  stack, momentum_score, is_claimed,
  total_projects: projects.filter((p) => p[3] === 'shipped').length,
  last_commit_at: daysAgo(Math.min(...projects.map((p) => p[5]))),
  projects: projects.map(([title, description, s, status, stars, last]) => ({
    id: `${username}/${title}`, name: title, description, stack: s, status, stars, github_url: REPO, demo_url: null, last_commit_at: daysAgo(last),
  })),
}));

export const demoUsernames = USERS.map((u) => u.github_username);

const ORDER: Record<string, (u: (typeof USERS)[number]) => number> = {
  recent: (u) => Date.parse(u.last_commit_at),
  shipped: (u) => u.total_projects,
  momentum: (u) => u.momentum_score,
};

export const demoApi = {
  feed: (sort = 'momentum', page = 1, limit = 20) => {
    const by = ORDER[sort] ?? ORDER.momentum;
    const all = [...USERS].sort((a, b) => by(b) - by(a) || b.momentum_score - a.momentum_score);
    return { users: all.slice((page - 1) * limit, page * limit), total: all.length, page, limit, hasMore: page * limit < all.length };
  },
  trending: () => USERS.filter((u) => Date.now() - Date.parse(u.last_commit_at) < 7 * DAY),
  stats: () => ({
    verified: USERS.filter((u) => u.is_claimed).length, onFire: USERS.filter((u) => u.momentum_score >= 80).length,
    active: USERS.filter((u) => u.momentum_score >= 60).length, total: USERS.length,
  }),
  profile: (username: string) => USERS.find((u) => u.github_username === username) ?? null,
  /** A year of commits that looks the same on every visit and is busier for builders with more momentum. */
  activity: (username: string) => {
    const user = demoApi.profile(username);
    if (!user) return [];
    let seed = [...username].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
    const rows = [];
    for (let i = 363; i >= 0; i--) {
      const busy = (user.momentum_score / 100) * (0.35 + 0.65 * (1 - i / 364));
      const count = random() < busy ? 1 + Math.floor(random() * random() * 11) : 0;
      if (count) rows.push({ commit_date: daysAgo(i).slice(0, 10), commit_count: count });
    }
    return rows;
  },
};
