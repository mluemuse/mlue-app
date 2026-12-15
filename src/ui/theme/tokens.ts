/**
 * Design tokens — mirror of the Figma variables & text styles in “MLUE – App Design”
 * (collection “MLUE Light”, reconciled to the owner's Page 4 design, 2026-12-16).
 * Change values in Figma first, then here.
 */
export const color = {
  surface: {
    page: '#F4F6FC',
    card: '#FFFFFF',
    sunken: '#F3F8FF', // meter track, active mode pill
    tint: '#EAF1FE', // header select chips
    chip: '#F3F7FE', // option & note chips
  },
  brand: {
    100: '#DEEDFF', // TAP button
    200: '#C7DDFF', // knob face
    300: '#C2DAFE', // mode switch track
    500: '#015AFF', // primary
    600: '#255ADF', // display numbers
    700: '#0048D6',
  },
  text: {
    ink: '#565347', // titles & labels
    muted: '#666666',
    onBrand: '#FFFFFF',
    display: '#255ADF',
  },
  border: { line: '#E3E9F3', rule: '#7C7971' },
  status: {
    inTune: '#79D322',
    inTuneSoft: '#DEFAC4',
    sharp: '#FF5D00', // out of tune (either direction)
  },
  chart: { bar: '#FF5D00', line: '#AAFF5F' },
  knob: { face: '#C7DDFF', dot: '#FFFFFF' },
  wave: '#015AFF',
} as const;

export const radius = { sm: 6, md: 10, lg: 12, full: 999 } as const;
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32 } as const;

/** Font family names as registered with expo-font in App.tsx. */
export const font = {
  sans: 'Montserrat_400Regular',
  sansMedium: 'Montserrat_500Medium',
  sansMediumItalic: 'Montserrat_500Medium_Italic',
  serif: 'Tinos_400Regular',
} as const;

export const type = {
  noteHero: { fontFamily: font.serif, fontSize: 104, lineHeight: 104 },
  numberXL: { fontFamily: font.serif, fontSize: 108, lineHeight: 108 },
  numberLG: { fontFamily: font.serif, fontSize: 60, lineHeight: 60 },
  numberMD: { fontFamily: font.serif, fontSize: 40, lineHeight: 40 },
  unit: { fontFamily: font.serif, fontSize: 22, lineHeight: 26 },
  title: { fontFamily: font.sansMediumItalic, fontSize: 15, lineHeight: 20 },
  headline: { fontFamily: font.sans, fontSize: 16, lineHeight: 21 },
  body: { fontFamily: font.sans, fontSize: 15, lineHeight: 20 },
  label: { fontFamily: font.sans, fontSize: 13, lineHeight: 17 },
  caption: { fontFamily: font.sans, fontSize: 12, lineHeight: 14, textTransform: 'uppercase' as const },
  cents: { fontFamily: font.sans, fontSize: 20, lineHeight: 24 },
  name: { fontFamily: font.sans, fontSize: 25, lineHeight: 30 },
  micro: { fontFamily: font.sans, fontSize: 9, lineHeight: 11 },
} as const;
