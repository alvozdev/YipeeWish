// Short, editable dedications that fit the artwork in all five export formats.
// Shared by the thumbnail renderer and editor; URLs contain only the key.
const dedications: Record<string, string> = {
  mom: 'With all my love, Mom.',
  dad: 'For you, Dad, with love.',
  wife: 'For my favorite person.',
  husband: 'Life is sweeter with you.',
  girlfriend: 'You make my days brighter.',
  boyfriend: 'I’m so glad I found you.',
  friend: 'For a friend who’s one of a kind.',
  'best-friend': 'Wouldn’t do life without you.',
  sister: 'For my first and forever friend.',
  brother: 'Lucky to have you as my brother.',
  grandma: 'Sending you the biggest hug, Grandma.',
  grandpa: 'With a whole lot of love, Grandpa.',
  son: 'So proud of the person you are.',
  daughter: 'You make the world a brighter place.',
  kid: 'A big hug for someone amazing.',
  coworker: 'Here’s to good days and great company.',
  boss: 'With my warmest wishes.',
  team: 'For the people who make it happen.',
  teacher: 'For someone who makes a difference.',
};
export const recipientDedication = (key: string) =>
  Object.hasOwn(dedications, key) ? dedications[key] : undefined;
