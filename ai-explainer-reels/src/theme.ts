// One palette, one font family (Poppins), per style-spec.md.
export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const FONT = 'Poppins';

export const C = {
  cream: '#FFF5EA',
  creamDeep: '#EDDFD4',
  ink: '#2B2235',
  inkSoft: '#6B5E78',
  chip: '#1D2030',
  white: '#FFFFFF',
  purple: '#8D6FD8',
  purpleSoft: '#E6DDFB',
  purpleDeep: '#4E3E86',
  green: '#2E9E7E',
  greenSoft: '#D5F3E6',
  greenDeep: '#1E6B57',
  red: '#D2555A',
  amber: '#F2C14E',
  amberSoft: '#FCEFC7',
  navy: '#1C2A3E',
  skin: '#C98E6B',
  skinShade: '#B07A58',
  hair: '#2A2230',
};

export type Accent = 'purple' | 'green' | 'red' | 'amber';
export const accent = (a?: string) => {
  switch (a) {
    case 'green':
      return {main: C.green, soft: C.greenSoft, deep: C.greenDeep};
    case 'red':
      return {main: C.red, soft: '#F8DADB', deep: '#8E2F33'};
    case 'amber':
      return {main: C.amber, soft: C.amberSoft, deep: '#8A6512'};
    default:
      return {main: C.purple, soft: C.purpleSoft, deep: C.purpleDeep};
  }
};

// Background gradient per act (spec: act1 purple->pink, act2 teal, act3 light aqua)
export const ACT_BG: Record<number, [string, string, string]> = {
  1: ['#3E3250', '#654D71', '#A95579'],
  2: ['#1E3E4E', '#2E7273', '#3B8F84'],
  3: ['#A6ECEF', '#61C5D5', '#45AFC9'],
};

// Layout bands (px) in a 1080x1920 frame
export const LAYOUT = {
  titleY: 330, // centre line of the top title
  cardTop: 450,
  cardBottom: 1090,
  captionY: 1185, // centre line of the caption chip
  // everything below ~1300 stays background only (Instagram UI)
};
