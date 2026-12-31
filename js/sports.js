// Sporty. d: zjazdowy (zjazdy i wyciągi), motor: nie liczy się do dystansu w celach.
export const SPORTS = {
  ski: { n: 'Narty', i: '⛷️', d: 1 }, snowboard: { n: 'Snowboard', i: '🏂', d: 1 }, freeride: { n: 'Freeride', i: '🏔️', d: 1 }, telemark: { n: 'Telemark', i: '🎿', d: 1 }, sled: { n: 'Sanki', i: '🛷', d: 1 }, mono: { n: 'Monoski', i: '🎿', d: 1 },
  xc: { n: 'Biegówki', i: '🎿' }, tour: { n: 'Skitury', i: '🧗' }, shoe: { n: 'Rakiety śnieżne', i: '👣' }, hike: { n: 'Zimowa wędrówka', i: '🥾' }, skate: { n: 'Łyżwy', i: '⛸️' }, run: { n: 'Bieg po śniegu', i: '🏃' }, fat: { n: 'Rower na śniegu', i: '🚵' }, kite: { n: 'Snowkite', i: '🪁' }, dogs: { n: 'Psi zaprzęg', i: '🐕' }, skijor: { n: 'Skijöring', i: '🐎' }, moto: { n: 'Skuter śnieżny', i: '🛵', motor: 1 },
};
export const of = d => SPORTS[d?.sport] ?? SPORTS.ski, down = d => !!of(d).d;
