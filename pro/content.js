// ─────────────────────────────────────────────────────────────────────────────
//  Every word on the three cinematic sites (physics, temple, space) lives here.
//  Edit this file and all three update. Keep it factual: it is your portfolio.
// ─────────────────────────────────────────────────────────────────────────────

export const PERSON = {
  name: 'Priyanshu Paswan',
  short: 'Pri P.',
  role: 'Physics undergraduate · IISc Bangalore',
  focus: 'Experimental nuclear & particle physics',
  email: 'priyanshup@iisc.ac.in',
  cv: 'https://pp1517.github.io/pri-p-world/cv.pdf',
  github: 'https://github.com/pp1517',
  location: 'Bangalore, India',
  interests: [
    'Experimental nuclear physics',
    'Detector instrumentation',
    'Particle physics',
    'Machine learning for nuclear physics',
    'Radiation detection',
  ],
};

export const ABOUT = {
  statement: 'I work on experiments: building and calibrating detectors, then pulling physics out of the data they record.',
  body: [
    "I'm a B.Sc. (Research) student at the Indian Institute of Science, Bangalore, majoring in physics with a minor in Earth & Environmental Sciences, graduating in 2027.",
    "My research so far spans particle physics with the Belle II experiment, detector development and machine learning at BARC's Nuclear Physics Division, and trace-metal geochemistry at IISc.",
    "I hope to contribute to India's nuclear science and energy programmes in the future.",
  ],
};

export const STATS = [
  { n: '03', label: 'Research groups' },
  { n: '02', label: 'Thesis decay channels' },
  { n: '06', label: 'Term papers' },
  { n: '2027', label: 'B.Sc. (Research)' },
];

export const BELLE = {
  org: 'Belle II Collaboration',
  place: 'IISc Bangalore',
  role: 'Research Student',
  when: 'Aug 2023 – present',
  lead: 'Supervisor: Prof. Minakshi Nayak',
  summary: 'Belle II records electron–positron collisions at the SuperKEKB collider at KEK in Tsukuba, Japan. I reconstruct charm-meson decays in that data.',
  points: [
    'Reconstructed D⁰ → K⁻π⁺ and D*⁺ → D⁰π⁺ decays from e⁺e⁻ collision data with ROOT and PyROOT.',
    'ΔM = M(D*) − M(D⁰) analysis, using the low Q-value of the D* decay to raise signal purity and suppress combinatorial background.',
    'Invariant-mass and lifetime extraction with unbinned maximum-likelihood fits, using Gaussian and exponential models to separate signal from background.',
    'Monte Carlo truth-matching to study background topologies and signal efficiencies.',
  ],
  tags: ['ROOT', 'PyROOT', 'basf2', 'Unbinned ML fits', 'MC truth-matching'],
};

export const THESIS = {
  kicker: "Bachelor's thesis",
  title: 'CP violation in D⁰ → K⁺K⁻π⁰ and D⁰ → π⁺π⁻π⁰',
  body: [
    'In 2019 LHCb made the first observation of CP violation in charm, using the two-body decays D⁰ → K⁺K⁻ and D⁰ → π⁺π⁻. My thesis looks at their three-body cousins: the same final states with an extra neutral pion.',
    'That π⁰ decays to two photons, which is where Belle II shines. Clean e⁺e⁻ collisions and a crystal calorimeter make neutral particles far easier to reconstruct than at a hadron collider.',
  ],
  status: [
    'Now: generating and studying signal Monte Carlo for both channels with basf2 on the KEK computing cluster.',
    'Next: reconstruct the decays, select clean samples and measure the CP asymmetry between D⁰ and D̄⁰.',
  ],
};

export const WHY = {
  title: 'Why matter won',
  body: [
    'C swaps every particle for its antiparticle; P mirrors space. If nature were CP-symmetric, a decay and its mirrored antimatter twin would happen at exactly the same rate. They don’t, quite.',
    'The Big Bang should have made matter and antimatter in equal amounts, yet the universe is made almost entirely of matter. Sakharov showed in 1967 that explaining this needs CP violation, and the Standard Model’s share of it is far too small. Precise matter–antimatter comparisons are one of the cleanest places to look for more.',
    'Charm is the only place to study CP violation in mesons built from up-type quarks, and the expected effects are tiny, around 10⁻⁴ to 10⁻³. Measuring many decay channels is how we find out whether they fit the Standard Model.',
  ],
  formula: 'A_CP = [Γ(D⁰→f) − Γ(D̄⁰→f)] / [Γ(D⁰→f) + Γ(D̄⁰→f)]',
  timeline: [
    { y: '1964', t: 'Kaons · Cronin & Fitch' },
    { y: '2001', t: 'B mesons · BaBar & Belle' },
    { y: '2019', t: 'Charm · LHCb' },
  ],
};

export const EXPERIENCE = [
  {
    org: 'Bhabha Atomic Research Centre (BARC)',
    place: 'Mumbai',
    role: 'Research Intern, Nuclear Physics Division',
    when: 'May – Jul 2026',
    lead: 'Guide: Dr. Yogesh Kumar Gupta',
    points: [
      'Characterised and tested an Annular Parallel Plate Avalanche Counter (APPAC) for charged-particle detection.',
      'Built supervised machine-learning workflows for particle identification from pulse-shape discrimination data.',
      'Developed ROOT/PyROOT workflows for detector signal analysis; calibration and data validation.',
      'Worked with detector electronics and data-acquisition systems.',
    ],
    note: 'Technical details are omitted in line with institute confidentiality guidelines.',
  },
  {
    org: 'Geochemistry Research Unit, IISc',
    place: 'Bangalore',
    role: 'Research Student',
    when: 'Aug – Dec 2025',
    lead: 'Supervisor: Prof. Sambuddha Misra',
    points: [
      'Trace-element analysis on ICP-MS Triple Quad and ICP-OES instruments.',
      'Environmental sample preparation, including organic digestion protocols.',
      'Quantified lead and other heavy metals in grocery items and alternative-medicine samples.',
    ],
  },
];

export const PROJECTS = [
  {
    title: 'APPAC detector development',
    where: 'BARC',
    text: 'Assembly, mechanical integration and signal testing of an Annular Parallel Plate Avalanche Counter for detecting fission fragments.',
    tags: ['Gas detectors', 'Signal testing'],
  },
  {
    title: 'Machine learning for particle identification',
    where: 'BARC',
    text: 'Supervised learning on pulse-shape discrimination data, with feature engineering, domain adaptation and cross-detector generalisation.',
    tags: ['Python', 'XGBoost', 'scikit-learn', 'ROOT'],
  },
  {
    title: 'Belle II charm reconstruction',
    where: 'IISc · Belle II',
    text: 'D⁰ → K⁻π⁺ and D*⁺ → D⁰π⁺ from large Belle II datasets, ΔM background suppression and unbinned likelihood fits for mass and lifetime.',
    tags: ['ROOT', 'PyROOT', 'C++'],
  },
  {
    title: 'Heavy metals in consumer products',
    where: 'IISc · Geochemistry',
    text: 'Sample preparation and geochemical interpretation of heavy-metal concentrations in groceries and homeopathic medicines.',
    tags: ['ICP-MS', 'ICP-OES'],
  },
];

export const PAPERS = [
  { t: 'Machine-learning particle identification with pulse-shape discrimination, and cross-domain generalisation across detector systems', w: 'BARC' },
  { t: 'Development and characterisation of an Annular Parallel Plate Avalanche Counter', w: 'BARC' },
  { t: 'Coherent light imaging', w: 'Physics' },
  { t: 'Geoneutrinos and geoscience: investigating Earth’s radiogenic heat', w: 'EES' },
  { t: 'Speleothems as archives of paleoclimate', w: 'EES' },
  { t: 'Analysis of heavy metals in groceries and homeopathic medicines', w: 'EES' },
];

export const SKILLS = [
  { h: 'Experimental', items: ['Gas detectors', 'Scintillation detectors', 'Radiation detection', 'Pulse-shape discrimination', 'ICP-MS', 'ICP-OES'] },
  { h: 'Analysis', items: ['ROOT', 'PyROOT', 'basf2', 'Unbinned maximum-likelihood fits', 'Monte Carlo truth-matching'] },
  { h: 'Code', items: ['Python', 'C++', 'NumPy', 'Pandas', 'scikit-learn', 'XGBoost', 'Git', 'LaTeX'] },
];

export const EDUCATION = [
  {
    where: 'Indian Institute of Science (IISc), Bangalore',
    what: 'B.Sc. (Research) · Physics major, Earth & Environmental Sciences minor',
    when: 'Expected 2027',
    detail: 'Advanced quantum mechanics, nuclear physics, particle physics, statistical mechanics, solid-state physics, electronics, data analysis, geophysics, isotope geochemistry.',
  },
  { where: 'Ryan International Group of Institutions', what: 'Class 12 · 93.3% (A+)', when: '2022 – 2023' },
  { where: 'Ryan International Group of Institutions', what: 'Classes 1–10 · 95.6% (A+)', when: '2010 – 2020' },
];

export const HONOURS = [
  { t: 'Ryan Prince Award', d: 'Third-highest academic performer in the graduating class, for excellence in both academics and sports.' },
  { t: 'Captain, IISc undergraduate cricket team', d: 'Also captained in the Mumbai Indians Junior Championship.' },
  { t: 'High School Council', d: 'Prime Minister (2021) and Sports Minister (2019).' },
  { t: 'ISRO Summer School', d: 'Remote sensing and GIS for environmental sciences.' },
];

export const BEYOND = [
  { h: 'Games', items: ['Cyberpunk 2077 + Phantom Liberty', 'Metro series', 'Tomb Raider series', 'SOMA', 'Outlast', 'Sleeping Dogs', 'Hitman', 'Where Winds Meet', 'Pacify'] },
  { h: 'Reading', items: ['All the Light We Cannot See', 'The Alchemist', "I'll Keep You Safe", 'The Death Instinct', 'Dexter in the Dark', 'Next up: Pines, To Kill a Mockingbird, The Shining'] },
  { h: 'Anime', items: ['Attack on Titan', 'Death Note', 'Monster', 'Psycho-Pass', 'Parasyte', 'Demon Slayer', 'The Promised Neverland'] },
  { h: 'Watching', items: ['Veritasium', 'Smarter Every Day', 'Passenger Paramvir', 'Will Tennyson', 'Shutter Island', '3 Idiots', 'Zindagi Na Milegi Dobara'] },
];
