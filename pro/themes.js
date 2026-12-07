// Per-site wording: chapter names, hero lines and small decorations.
// The facts themselves come from content.js and are shared by all three.

const LEDE = "I'm Priyanshu Paswan, a physics undergraduate at IISc Bangalore working on experimental particle and nuclear physics, from charm decays at the Belle II experiment in Japan to detector development at BARC.";

export const THEMES = {
  physics: {
    key: 'physics',
    docTitle: 'Priyanshu Paswan · Experimental physics',
    description: 'Priyanshu Paswan, physics undergraduate at IISc Bangalore: Belle II charm physics, CP violation, detector development at BARC.',
    themeColor: '#06080D',
    brandSub: 'Experimental physics · IISc',
    prefix: 'Chapter',
    chapters: ['Injection', 'About', 'Belle II', 'The collision', 'The mirror', 'Detectors & data', 'Toolkit', 'Off the beam', 'Contact'],
    headline: 'Chasing the smallest|asymmetries in nature.',
    lede: LEDE,
    deco: 'SuperKEKB · e⁺e⁻ · Tsukuba',
    decoSmall: '',
    cue: 'Scroll to enter the beamline',
    h2: {
      belle: 'Charm, one collision at a time.',
      why: 'The mirror is not quite perfect.',
      work: 'Detectors, data and the lab bench.',
      toolkit: 'Toolkit & training.',
      beyond: 'Off the beam.',
      contact: "Let's talk physics.",
    },
    closing: 'The beam is still running. So is the work.',
  },
  temple: {
    key: 'temple',
    docTitle: 'Priyanshu Paswan · A thousand gates',
    description: 'Priyanshu Paswan, physics undergraduate at IISc Bangalore: Belle II charm physics, CP violation, detector development at BARC.',
    themeColor: '#0A0B14',
    brandSub: 'Physics · IISc Bangalore',
    prefix: 'Gate',
    chapters: ['The first gate', 'About', 'Belle II', 'The thesis', 'Why it matters', 'Experience', 'Toolkit', 'Off the path', 'Contact'],
    headline: 'A long climb,|one gate at a time.',
    lede: LEDE,
    deco: '千本鳥居',
    decoSmall: 'a thousand gates',
    cue: 'Scroll to climb',
    h2: {
      belle: 'Charm, one collision at a time.',
      why: 'Why matter won.',
      work: 'Detectors, data and the lab bench.',
      toolkit: 'Toolkit & training.',
      beyond: 'Off the path.',
      contact: 'The last gate is open.',
    },
    closing: 'There are always more gates above.',
  },
  space: {
    key: 'space',
    docTitle: 'Priyanshu Paswan · Mostly matter',
    description: 'Priyanshu Paswan, physics undergraduate at IISc Bangalore: Belle II charm physics, CP violation, detector development at BARC.',
    themeColor: '#04030A',
    brandSub: 'Physics · IISc Bangalore',
    prefix: 'Epoch',
    chapters: ['Origin', 'About', 'Belle II', 'The asymmetry', 'Why matter won', 'Experience', 'Toolkit', 'Off the clock', 'Contact'],
    headline: 'Why is the universe|made of matter?',
    lede: LEDE,
    deco: 'η ≈ 6 × 10⁻¹⁰',
    decoSmall: 'baryons per photon',
    cue: 'Scroll to begin',
    h2: {
      belle: 'Charm, one collision at a time.',
      why: 'For every billion, one extra.',
      work: 'Detectors, data and the lab bench.',
      toolkit: 'Toolkit & training.',
      beyond: 'Off the clock.',
      contact: 'Say hello.',
    },
    closing: 'Still here, because matter won.',
  },
};

export const VERSIONS = [
  { key: 'physics', label: 'Particle physics', href: '../physics/' },
  { key: 'temple', label: 'Japanese temple', href: '../temple/' },
  { key: 'space', label: 'Deep space', href: '../space/' },
  { key: 'choose', label: 'All three versions', href: '../' },
];
