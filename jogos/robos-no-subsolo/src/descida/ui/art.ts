import { arquivo } from '../arquivos';
export type Ability = 'roll' | 'arc' | 'flare' | 'od';

export const abilityArt = (a: Ability) => arquivo(`ui/${a}.webp`);

export const abilityIcon = (a: Ability) => {
  const src = abilityArt(a);
  return `<img src="${src}" alt="" draggable="false"><img class="lit" src="${src}" alt="" draggable="false">`;
};
