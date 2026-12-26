// The eight films on the home page, in order.
// Paste a YouTube link into `youtube` and give it a title. Slots without a link show "Coming soon".
// `project` (optional) is a slug from projects.js: the film then also plays on that project's page.
export const films = [
  { title: 'Brookwood', youtube: 'https://youtu.be/eVp335KDNVc', project: 'brookwood' },
  { title: 'Space Project', youtube: 'https://youtu.be/iNQzHBPWZKo', project: 'between-space-and-infinity' },
  { title: 'Potter’s Wheel', youtube: 'https://youtu.be/2inw5dBNJyg', project: 'potters-wheel' },
  { title: 'Pond Shot', youtube: 'https://youtu.be/Gw8aTXD5CME', project: 'misty-pond' },
  { title: 'HD Version', youtube: 'https://youtu.be/p5LMA2R8nzA', project: '' },
  { title: 'Flags of Silent Sky', youtube: 'https://youtu.be/rNOhOwAom0g', project: 'flags-of-silent-sky' },
  { title: 'The Vee', youtube: 'https://youtu.be/UtCkMz3nmdg', project: 'the-vee-mountain-pass' },
  { title: 'Compilation', youtube: 'https://youtu.be/veJqdBrqTts', project: 'teaser' },
];
export const youtubeId = (u) => u?.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? '';
