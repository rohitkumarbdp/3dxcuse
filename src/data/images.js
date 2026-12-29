const files = import.meta.glob('../assets/work/*/*.webp', { eager: true, import: 'default' });

/** All images of one project, cover first. */
export const imagesOf = (slug) =>
  Object.keys(files).filter((k) => k.includes(`/work/${slug}/`)).sort().map((k) => files[k]);

// Akshat's picture: save it as src/assets/portrait.jpg (or .png, .webp) and the leaves form it.
const portraits = import.meta.glob('../assets/portrait.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });
export const portrait = Object.values(portraits)[0];

export const countLabel = (n) => (n === 1 ? '1 image' : `${n} images`);
