// ─────────────────────────────────────────────────────────────────────────────
//  ALL THE WORDS ON THE SITE LIVE HERE.
//  Edit text, lists and links in this file; the 3D world reads from it.
//  Panels are lists of "blocks":
//    { p: 'paragraph' }                       a paragraph
//    { h: 'Heading' }                         a small heading
//    { list: ['a', 'b'] , ordered: true }     a list (ordered optional)
//    { links: [{ label, href }] }             a row of link buttons
//    { entries: [{ title, meta, points: [] }]} CV-style entries
//    { photo: 'hall' }                        the photo for a room (see PHOTOS)
//    { scram: true }                          the reactor's SCRAM button
// ─────────────────────────────────────────────────────────────────────────────

export const SITE = {
  name: 'Priyanshu Paswan',
  title: "Priyanshu's World",
  tagline: 'Physics @ IISc Bangalore · experimental nuclear & particle physics',
  email: 'priyanshup@iisc.ac.in',
  cvUrl: 'https://drive.google.com/file/d/1kNuhPEhxuRW-MQhFOkn_rzU5NQdRVgKM/view?usp=sharing',
};

// Room names shown in the top-left label and on the map.
export const ROOMS = {
  yard: 'Front yard',
  hall: 'The hall',
  childhood: 'Childhood room',
  school: 'School days · cricket ground',
  college: 'College · reactor room',
  secret: 'The future',
};

// Photo frames: drop your pictures into public/photos/ with these names.
// (JPG or PNG; roughly 4:3, landscape, works best.)
export const PHOTOS = {
  hall: { src: 'photos/hall.jpg', caption: '' },
  childhood: { src: 'photos/childhood.jpg', caption: '' },
  school: { src: 'photos/school.jpg', caption: '' },
  college: { src: 'photos/college.jpg', caption: '' },
};

// The four companion creatures. Each line is one page of dialogue.
export const NPCS = {
  ember: {
    name: 'Ember',
    lines: [
      'Do you know about the first generation of Pokémon? I used to watch it with my sisters when I was 9–10 years old!',
      'Psst… every room is a chapter. Childhood is on the left, school days in the middle and college on the right. Rumour has it the college room hides something…',
    ],
  },
  sparky: {
    name: 'Sparky',
    lines: ["Hello! I think I'd have been Nikola Tesla's favourite."],
  },
  pitch: {
    name: 'Pitch',
    lines: [
      'Hey there! Fun fact: I still have many of the Pokémon cards I had in my childhood.',
      'Try nudging the ball on the pitch into the stumps…',
    ],
  },
  ripple: {
    name: 'Ripple',
    lines: [
      'Did you know Eevee can evolve into 8 different forms? College is just like that, full of opportunities!',
      "That blue glow in the pool is Cherenkov radiation: particles moving faster than light does in water. Don't worry, this reactor is a toy.",
    ],
  },
};

const YT = [
  { label: 'Veritasium', href: 'https://www.youtube.com/@veritasium' },
  { label: 'Mohak Mangal', href: 'https://www.youtube.com/@mohakmangal' },
  { label: 'Smarter Every Day', href: 'https://www.youtube.com/@smartereveryday' },
  { label: 'Will Tennyson', href: 'https://www.youtube.com/@WillTennyson' },
  { label: 'Dude Perfect', href: 'https://www.youtube.com/@dudeperfect' },
  { label: 'Last Week Tonight', href: 'https://www.youtube.com/@LastWeekTonight' },
];

// Every interactive object's panel. `style` picks the look:
// 'card' (default), 'laptop', 'shelf', 'board', 'tv', 'console', 'void'
export const PANELS = {
  // ── Front yard ──────────────────────────────────────────────────────────
  'yard-sign': {
    title: 'How to explore',
    style: 'board',
    blocks: [
      { list: [
        'Walk: WASD or arrow keys (hold Shift to run)',
        'Or click / tap anywhere on the floor to walk there',
        'Interact: E, Enter or Space, or click / tap the object',
        'Zoom: mouse wheel or pinch · Map: M',
      ] },
      { p: 'Every glowing ring marks something to discover. Can you find them all?' },
    ],
  },
  'yard-mailbox': {
    title: 'Say hello',
    blocks: [
      { p: "I'm always happy to talk physics, research opportunities, cricket or anime." },
      { p: 'Email: priyanshup@iisc.ac.in' },
      { links: [
        { label: 'Email me', href: 'mailto:priyanshup@iisc.ac.in' },
        { label: 'Open my CV', href: SITE.cvUrl },
      ] },
    ],
  },

  // ── Hall ────────────────────────────────────────────────────────────────
  'hall-welcome': {
    title: "Hello! I'm Priyanshu.",
    style: 'board',
    blocks: [
      { p: "I'm a B.Sc. (Research) student at IISc Bangalore, majoring in Physics with a minor in Earth & Environmental Sciences (graduating 2027)." },
      { p: "My research so far spans particle physics with the Belle II experiment, detector development and machine learning at BARC's Nuclear Physics Division, and trace-metal geochemistry at IISc." },
      { h: 'Research interests' },
      { list: [
        'Experimental Nuclear Physics',
        'Detector Instrumentation',
        'Particle Physics',
        'Machine Learning for Nuclear Physics',
        'Radiation Detection',
      ] },
      { p: "I hope to contribute to India's nuclear science and energy programmes in the future." },
      { p: 'Each room in this house is a chapter: childhood on the left, school days in the middle, college on the right. Feel free to explore!' },
    ],
  },
  'hall-research': {
    title: 'Research experience',
    style: 'board',
    blocks: [
      { entries: [
        {
          title: 'Bhabha Atomic Research Centre (BARC), Mumbai',
          meta: 'Research Intern, Nuclear Physics Division · May – Jul 2026 · Guide: Dr. Yogesh Kumar Gupta',
          points: [
            'Characterised and tested an Annular Parallel Plate Avalanche Counter (APPAC) for charged-particle detection.',
            'Built supervised machine-learning workflows for particle identification from pulse-shape discrimination data.',
            'Developed ROOT/PyROOT workflows for detector signal analysis; detector calibration and data validation.',
            'Worked with detector electronics and data-acquisition systems.',
          ],
        },
        {
          title: 'Belle II Collaboration, IISc Bangalore',
          meta: 'Research Student · Aug 2023 – present · Supervisor: Prof. Minakshi Nayak',
          points: [
            'Reconstructed D⁰ → K⁻π⁺ and D*⁺ → D⁰π⁺ decays from e⁺e⁻ collision data using ROOT and PyROOT.',
            'ΔM = M(D*) − M(D⁰) analysis, exploiting the low Q-value of the D* decay to suppress combinatorial background.',
            'Invariant-mass and lifetime extraction with unbinned maximum-likelihood fits.',
            'Monte Carlo truth-matching to study background topologies and signal efficiencies.',
          ],
        },
        {
          title: 'Geochemistry Research Unit, IISc Bangalore',
          meta: 'Research Student · Aug – Dec 2025 · Supervisor: Prof. Sambuddha Misra',
          points: [
            'Trace-element analysis on ICP-MS Triple Quad and ICP-OES instruments.',
            'Environmental sample preparation, including organic digestion protocols.',
            'Quantified lead and other heavy metals in grocery items and alternative-medicine samples.',
          ],
        },
      ] },
    ],
  },
  'hall-degree': {
    title: 'Academic journey',
    blocks: [
      { entries: [
        {
          title: 'Indian Institute of Science (IISc), Bangalore',
          meta: 'B.Sc. (Research) · Major: Physics · Minor: Earth & Environmental Sciences · expected 2027',
          points: [
            'Coursework: Advanced Quantum Mechanics, Nuclear Physics, Particle Physics, Statistical Mechanics, Quantum Mechanics, Solid State Physics, Electronics, Data Analysis, Mechanical Engineering, Geophysics, Isotope Geochemistry, Earth System Science.',
          ],
        },
        {
          title: 'Ryan International Group of Institutions',
          meta: 'Class 1–12 · 2010 – 2023',
          points: [],
        },
      ] },
      { p: 'Currently exploring nuclear science, detectors, particle physics and scientific computing.' },
    ],
  },
  'hall-sofa': {
    title: 'A place for ideas',
    blocks: [
      { p: "Whether it's physics, books, movies, science documentaries or random late-night thoughts, many interesting ideas begin here." },
      { p: 'Some of the best ideas arrive when I am simply relaxing and thinking.' },
    ],
  },
  'hall-photo': { title: 'The hall', style: 'photo', blocks: [{ photo: 'hall' }] },
  'hall-exit': {
    title: 'Thank you for visiting!',
    blocks: [
      { p: 'This portfolio is a collection of my interests, experiences and aspirations.' },
      { p: 'From childhood curiosities to current research in physics, each room represents a different part of the journey.' },
      { p: 'The future room remains unfinished because the most interesting chapters are still being written.' },
      { links: [
        { label: 'Open my CV', href: SITE.cvUrl },
        { label: 'Email me', href: 'mailto:priyanshup@iisc.ac.in' },
      ] },
    ],
  },

  // ── Childhood room ──────────────────────────────────────────────────────
  'child-laptop': {
    title: 'Anime',
    style: 'laptop',
    url: 'priyanshu.os/anime',
    blocks: [
      { p: 'I really enjoy watching some anime when I have time. Some of my favourites:' },
      { list: [
        'Attack on Titan',
        'Death Note',
        'Psycho-Pass',
        'Demon Slayer',
        'Monster',
        'Parasyte',
        'The Promised Neverland',
      ] },
    ],
  },
  'child-bed': {
    title: 'My thinking station 😄',
    blocks: [
      { p: "Some of my best ideas arrive when I'm supposed to be sleeping." },
      { p: 'Physics questions, project ideas and random curiosities about the universe often begin here.' },
    ],
  },
  'child-photo': { title: 'Childhood', style: 'photo', blocks: [{ photo: 'childhood' }] },

  // ── School room (cricket ground) ────────────────────────────────────────
  'school-laptop': {
    title: 'My favourite YouTube channels',
    style: 'laptop',
    url: 'priyanshu.os/subscriptions',
    blocks: [{ links: YT, big: true }],
  },
  'school-shelf': {
    title: 'Movies & series',
    style: 'shelf',
    blocks: [
      { h: 'Favourites (in no particular order, of course)' },
      { ordered: true, list: [
        'Baahubali franchise',
        'The Hunger Games / The Lord of the Rings',
        'Love Aaj Kal',
        'Yeh Jawaani Hai Deewani',
        'Marvel (before 2020)',
        'Zindagi Na Milegi Dobara',
        'A Man Called Otto',
        'Jab We Met',
        'Shutter Island',
        '3 Idiots',
      ] },
      { h: 'Still to watch' },
      { ordered: true, list: [
        'Parasite',
        'Star Wars',
        'The Godfather',
        'Dune',
        'The Matrix',
        "Schindler's List",
        'Oppenheimer / Interstellar',
        'Avatar',
      ] },
    ],
  },
  'school-honours': {
    title: 'Honours board',
    style: 'board',
    blocks: [
      { list: [
        'Ryan Prince Award: third-highest academic performer in the graduating class, for dual excellence in academics and sports.',
        'High School Council: Prime Minister (2021) and Sports Minister (2019).',
        'Captain of the IISc Undergraduate Cricket Team & Mumbai Indians Junior Championship.',
        'Class 12: 93.3% (A+) · Class 10: 95.6% (A+), Ryan International.',
      ] },
    ],
  },
  'school-photo': { title: 'School days', style: 'photo', blocks: [{ photo: 'school' }] },

  // ── College room (reactor) ──────────────────────────────────────────────
  'college-laptop': {
    title: 'Curriculum Vitae',
    style: 'laptop',
    url: 'priyanshu.os/cv.pdf',
    blocks: [
      { links: [{ label: 'Open my CV (Google Drive)', href: SITE.cvUrl }], big: true },
      { h: 'In short' },
      { list: [
        'B.Sc. (Research) Physics, IISc Bangalore · minor in Earth & Environmental Sciences · 2027',
        'Research Intern, Nuclear Physics Division, BARC (2026)',
        'Research Student, Belle II Collaboration (2023 – present)',
        'Research Student, Geochemistry Research Unit, IISc (2025)',
        'Python · C++ · ROOT / PyROOT · scikit-learn · XGBoost · Git · LaTeX',
      ] },
    ],
  },
  'college-shelf-read': {
    title: "Books I've read",
    style: 'shelf',
    blocks: [{ ordered: true, list: [
      'Silas Marner',
      'The Adventures of Tom Sawyer',
      'The Spider',
      'Sunrise on the Reaping',
      'The Alchemist',
    ] }],
  },
  'college-shelf-toread': {
    title: 'Books I want to read',
    style: 'shelf',
    blocks: [{ ordered: true, list: ['Pines', 'To Kill a Mockingbird', 'The Shining'] }],
  },
  'college-tv': {
    title: 'Favourite series',
    style: 'tv',
    blocks: [{ ordered: true, list: [
      'Modern Family',
      'Dexter',
      'Special Ops',
      'The Family Man',
      'House M.D.',
      'How I Met Your Mother / Friends',
    ] }],
  },
  'college-console': {
    title: 'Reactor console: projects & skills',
    style: 'console',
    blocks: [
      { entries: [
        { title: 'APPAC detector development', meta: 'BARC',
          points: ['Development and characterisation of an Annular Parallel Plate Avalanche Counter for nuclear-fission particle detection: assembly, mechanical integration and signal testing.'] },
        { title: 'Machine learning for particle identification', meta: 'Python · ROOT · NumPy · Pandas · XGBoost · scikit-learn',
          points: ['Supervised learning for particle ID from pulse-shape discrimination data, with feature engineering, domain-adaptation studies and cross-detector generalisation.'] },
        { title: 'Belle II charm reconstruction', meta: 'ROOT · PyROOT · Python · C++',
          points: ['D⁰ → K⁻π⁺ and D*⁺ → D⁰π⁺ from large Belle II datasets; ΔM reconstruction and unbinned maximum-likelihood fits; MC truth-matching.'] },
        { title: 'Heavy metals in consumer products', meta: 'ICP-MS · ICP-OES',
          points: ['Sample preparation and geochemical interpretation of heavy-metal concentrations in groceries and homeopathic medicines.'] },
      ] },
      { h: 'Term papers' },
      { list: [
        'Machine Learning Based Particle Identification Using Pulse Shape Discrimination and Investigation of Cross-Domain Generalization Across Different Detector Systems (BARC)',
        'Development and Characterization of an Annular Parallel Plate Avalanche Counter (BARC)',
        'Coherent Light Imaging (Physics)',
        "Geoneutrinos and Geoscience: Investigating Earth's Radiogenic Heat (EES)",
        'Speleothems as Archives of Paleoclimate (EES)',
        'Analysis of Heavy Metals in Groceries and Homeopathic Medicines (EES)',
      ] },
      { h: 'Skills' },
      { list: [
        'Experimental: gas and scintillation detectors for fission fragments, radiation detection, pulse-shape discrimination, ICP-MS, ICP-OES',
        'Programming: Python, C++, ROOT, PyROOT, Git, LaTeX, NumPy, Pandas, scikit-learn',
        'ISRO Summer School on Remote Sensing & GIS for Environmental Sciences',
      ] },
      { scram: true },
    ],
  },
  'college-photo': { title: 'College', style: 'photo', blocks: [{ photo: 'college' }] },
  'college-secret': {
    title: 'A hollow wall…',
    blocks: [{ p: 'The wall slides away with a low rumble. Something dark lies beyond.' }],
  },

  // ── The secret room ─────────────────────────────────────────────────────
  'secret-future': {
    title: 'Future: still in progress',
    style: 'void',
    blocks: [
      { p: 'The future room remains unfinished because the most interesting chapters are still being written.' },
    ],
  },
};
