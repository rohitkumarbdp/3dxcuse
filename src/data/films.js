// The eight films on the home page, in order.
// Paste a YouTube link into `youtube` and give it a title. Slots without a link show "Coming soon".
// `project` (optional) is a slug from projects.js: the film then also plays on that project's page.
export const films = [
  { title: 'Film 1', youtube: '', project: '' },
  { title: 'Film 2', youtube: '', project: '' },
  { title: 'Film 3', youtube: '', project: '' },
  { title: 'Film 4', youtube: '', project: '' },
  { title: 'Film 5', youtube: '', project: '' },
  { title: 'Film 6', youtube: '', project: '' },
  { title: 'Film 7', youtube: '', project: '' },
  { title: 'Film 8', youtube: '', project: '' },
];
export const youtubeId = (u) => u?.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? '';
