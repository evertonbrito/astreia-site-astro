/* Inner pages · content copied verbatim from the production site (astreia.space, public/*.md and src/*.html).
   Shared by V1, V2 and V3; each version dresses it in its own look. */

export const PAGES = ['about-us', 'team', 'vision', 'updates', 'contact', 'tessera', 'thor'];

export const meta = {
  'about-us': { title: 'About Astreia | Microgravity Research & Pharmaceutical Development', description: 'Learn how Astreia is developing Tessera and Thor for microgravity research, pharmaceutical applications and sample return, and explore our development status.' },
  team: { title: 'Team | Astreia Space', description: 'Meet Astreia’s leadership and advisors: Gabriel Leal, Artur Ulsenheimer, Dr. Gordon Roesler, Dr. Larry DeLucas and Dr. Iain Boyd.' },
  vision: { title: 'Manifest | Astreia Space Corporation', description: 'Astreia’s manifest: space is an environment in Earth’s service. We build factories in orbit to produce what Earth needs, starting with medicines.' },
  updates: { title: 'Mission Updates | Astreia Space Corporation', description: 'Read Astreia’s updates on orbital infrastructure, microgravity research, pharmaceutical applications and sample return.' },
  contact: { title: 'Join the mission | Astreia Space Corporation', description: 'Contact Astreia to discuss microgravity research, pharmaceutical applications, orbital infrastructure and potential collaborations.' },
  tessera: { title: 'Tessera — Work in orbit | Astreia', description: 'Explore Tessera, Astreia’s orbital platform, through the official R049 model and its component architecture.' },
  thor: { title: 'Thor The way home from orbit | Astreia', description: 'Explore Thor, Astreia’s orbital return vehicle. A concept study of the spacecraft, its payload architecture and the journey home.' },
  article: { title: 'Building the Infrastructure in Low Earth Orbit to Revolutionize Life on Earth | Astreia', description: 'A different environment can open a different path for pharmaceutical research.' },
};

/* Paragraph strings may carry inline links as [text](url); pages render them. */
export const about = {
  label: 'About us',
  intro: { lines: ['Ἀστραῖα left Earth for the stars.', 'We are going to meet her'],
    body: ['In the old story, Astraea was the last of the gods to leave a declining world. She climbed into the sky and became a constellation, and the myth says her return would mark the beginning of a golden age. People have been waiting for that return for two thousand years.',
      'We took her name and turned the story around. We are not waiting for the golden age to come back down to us.'],
    close: 'We are building the road up.' },
  sections: [
    { id: 'who-we-are', h: 'Who we are', p: [
      'Astreia Space Corporation is developing orbital infrastructure for microgravity research and in-space manufacturing, with a focus on pharmaceutical applications. Our work connects a place to run experiments in orbit with a way to bring samples back to Earth.',
      'Somewhere in the last few billion years, matter arranged itself into something that could look up, ask what the lights were, and decide to go find out. That is not a metaphor. Every atom in this building, every atom in you, was forged inside a star and scattered when it died. We are the ash of dead suns that learned to ask questions.',
      'Astreia is what happens when that question turns into a company.',
      'Tessera is our orbital platform in development for research and manufacturing in microgravity. Thor is our return vehicle in development, intended to bring samples and materials from orbit back to Earth. Together, they form the proposed experiment-and-return workflow illustrated on this website.',
      'Our intended role is to provide orbital infrastructure for pharmaceutical, biotechnology and research teams. The research team defines the scientific question, the molecule or biological model, and the measurements needed to evaluate it.',
      'The hardware is downstream of a conviction: that the boundary between Earth and everything else is not a wall. It is a frontier. And frontiers exist to be crossed.',
      'We are dreamers who can build, and builders who can dream. The company only works if you are both.'] },
    { id: 'research', h: 'Microgravity research and pharmaceutical development', p: [
      'Our research interests include protein crystallization, formulation studies and three-dimensional cell and tissue models. Comparing an orbital experiment with a matched Earth control can help researchers investigate how gravity affects a particular process. Any benefit depends on the molecule, model and experimental conditions.',
      'Microgravity research already has a substantial history aboard the International Space Station. Astreia is developing infrastructure intended to support further work in this field. Research in orbit does not by itself establish a medicine’s safety, efficacy or readiness for manufacturing.',
      'Read our [overview of orbital infrastructure and pharmaceutical research](@article) for the scientific context and references.'] },
    { id: 'development-status', h: 'What stage is Astreia at?', p: [
      'Tessera and Thor are in development. The mission, station interiors, assay responses and formulation scenes on this website are illustrative. They are not flight results, measured research outcomes or evidence of a clinically validated treatment.',
      'Mission dates, available capacity and experiment requirements must be confirmed directly with the team. This website does not offer an approved medicine or promise a clinical outcome.'] },
    { id: 'work-with-us', h: 'How can a research team work with Astreia?', p: [
      '[Contact the team](@contact) to discuss a potential research collaboration. Describe the scientific question, sample or model, proposed Earth control, measurements and return needs. An initial discussion establishes research fit and feasibility; it is not a confirmed flight booking.'] },
    { id: 'how-we-got-here', h: 'How we got here', p: [
      'The whole story is a story about looking up.',
      'For almost all of human history, the sky was a ceiling. Beautiful, unreachable, full of gods and navigation and myth, but closed. You could chart it. You could worship it. You could not touch it.',
      'Then, in a single lifetime, we did. A satellite. A footprint on the Moon. The sky stopped being a ceiling and became a coastline: an edge with something on the other side.',
      'For fifty years we built ships to reach that coast. In the last decade, the ships got cheap. Launch became a scheduled service. You book a port on a rocket the way you book space on a container ship. Getting to orbit went from a miracle to a line item.',
      'That is the world Astreia was born into, in 2026. Standing in it, we saw something most of the industry had walked past.',
      { quote: 'Reaching a place is not the same as working there.' },
      'Orbital research has already produced valuable work in crystallization, cell biology and materials science. Translating those experiments into repeatable processes requires both scientific validation and reliable access. We see an opportunity to develop infrastructure around that need.',
      'We had learned to cross the ocean and forgotten to build the port on the far shore.',
      'The industry spent twenty years optimizing one direction: up. We looked at the three questions nobody was answering. What do you make there. How do you bring it home. Who commands it all. The frontier was not in space. It was in what nobody had built yet.',
      'So we started building it.'] },
    { id: 'where-were-going', h: 'Where we’re going', lead: 'First a loop. Then an ecosystem. Then the stars.',
      terms: [
        ['Near term', 'develop and validate the loop. Our proposed architecture connects Tessera’s orbital platform with Thor’s sample-return capability. Demonstrating that workflow is an engineering objective, not a completed mission.'],
        ['Mid term', 'the ecosystem. Our ambition is to make orbital experiments and sample return a repeatable part of a research program. Expansion depends on technical validation, mission performance and the needs of research teams.'],
        ['Long term', 'the reason. Here is the part we do not usually say out loud, so we will say it on the page about who we are.']],
      p: [
        'A species that can only make things on one planet is a species with a single point of failure. A species that can build off Earth is something else: not a passenger on this rock, but a builder with somewhere to go. The factory in orbit is not the destination. It is the first rung. Learn to make things in space, to move mass through it precisely, to command machines across it, and you have learned the grammar of everything that comes after: stations, depots, ships, and eventually a second place to stand.',
        'We will not finish this. That is the point. We are laying the first course of stone in a cathedral whose spire we will never see, so that the people who come after us inherit a larger world than we did. One where the stars are not scenery, but destinations.'] },
    { id: 'come-build', h: 'Come build the road up', p: [
      'The star-maiden went up alone. This time, we are bringing the whole species with us.',
      'We are a small team carrying a large mission. We hire the people who need this work, not the ones who merely want it. Speed is the weapon, and fast is not enough.',
      'If the scale of this reads as a warning, this is not the place for you.',
      { quote: 'If it reads as an invitation, come build the road up.' }] },
  ],
};

export const signature = { name: 'Gabriel Leal', role: 'Co-founder & CEO', photo: '/inner/company/gabriel-leal-960.webp', sign: '/inner/company/gabriel-leal-signature.webp', alt: 'Gabriel Leal speaking on stage at the Turing branding event' };

export const vision = {
  label: 'Vision', h: 'Manifest',
  intro: {
    body: [
      'Since the first time we looked up at the sky, we have asked the same question: what is that, who made it, and why are we here to see it.',
      'We are a species that lives, at most, a hundred years, trying to understand a universe that took thirteen billion to produce us. The disproportion is absurd.',
    ],
    close: { quote: 'It is also what moves us.' },
  },
  sections: [
    { id: 'why-we-explore', h: 'Why we explore', p: [
      'We believe that what is mysterious should be explored, not contemplated from a distance.',
      'And that space is not a destination. It is an environment. Microgravity reduces settling and buoyancy-driven convection, offering different conditions for experiments in crystallization, materials and cell biology. Those conditions can open new research possibilities. The outcome depends on the experiment, and the benefit must be demonstrated.',
    ] },
    { id: 'in-service-of-earth', h: 'In service of Earth', p: [
      'Astreia exists to use that environment. Not as an escape from Earth, but in its service. We build factories in orbit to produce what Earth needs and cannot make on its own, starting with medicines.',
      'Reaching the stars is not our final goal. It is the first one. Every kilogram that goes up and comes back is a step: to understand, to explore, to create opportunity, and to return the result to as many people as possible, responsibly.',
    ] },
    { id: 'our-place-in-the-universe', h: 'Our place in the universe', p: [
      'Carl Sagan reminded us that we are a pale blue dot. Recognizing our size before the infinite is not a humility that paralyzes. It is the first step toward an equally infinite motivation to answer the great questions: where we came from, and where we are going.',
      'Astreia’s steps are small. They are the first of an ambitious species on its way to the stars.',
    ] },
  ],
  // V1 and V2 display the original continuous text.
  get p() {
    return [...this.intro.body, this.intro.close, ...this.sections.flatMap(s => s.p)];
  },
};

// Shared by the advisor cards and the full alumni list.
const darpa = ['DARPA', '/inner/team/darpa.webp', ['Gordon Roesler · Program manager']];
const mit = ['Massachusetts Institute of Technology', '/inner/team/mit.webp', ['Gordon Roesler · Ph.D.']];
const nasa = ['NASA', '/inner/team/nasa-worm.webp', ['Larry DeLucas · Astronaut']];
const uab = ['University of Alabama at Birmingham', '/inner/team/uab.webp', ['Larry DeLucas · Professor']];
const boulder = ['University of Colorado Boulder', '/inner/team/boulder.webp', ['Iain Boyd · Professor']];
const michigan = ['University of Michigan', '/inner/team/michigan.webp', ['Iain Boyd · Professor']];

export const team = {
  label: 'Team', h: 'Dream Team',
  leadership: [
    { name: 'Gabriel Leal', role: 'CEO & Co-founder', photo: '/inner/company/gabriel-leal-960.webp',
      bio: 'Founded Psyche Aerospace and led development of four autonomous aircraft and two rovers, including the Harpia P-71, the world’s largest agricultural drone, and the Tatu and Golias ground robots. Designed brushless motors, wrote ESC firmware and built Turing, an agricultural AI platform.',
      email: 'gabriel@astreia.space', links: [['Psyche Aerospace', 'https://psycheaerospace.com/en/']] },
    { name: 'Artur Ulsenheimer', role: 'Co-founder', photo: '/inner/company/artur-ulsenheimer-960.webp',
      bio: 'Co-developed a high-temperature testing method at Ohio State’s MATX Lab that extracted 474 creep curves from a single 7.5-hour test. Worked on thermoplastic composites at Embraer and contributed to Ohio State’s autonomous cryogenic refueling project, which won Best Prototype at NASA’s 2025 Human Lander Challenge.',
      email: 'artur.leonel@astreia.space', links: [['Gradient temperature creep — Preprint', 'https://doi.org/10.21203/rs.3.rs-6728451/v1'], ['NASA Human Lander Challenge 2025', 'https://mae.osu.edu/news/2025/07/student-team-wins-best-prototype-nasa-human-lander-challenge']] },
  ],
  alumni: [
    darpa,
    mit,
    ['Psyche Aerospace', '/inner/team/psyche.webp', ['Gabriel Leal · Founder', 'Artur Ulsenheimer · Intern']],
    ['The Ohio State University', '/inner/team/osu.webp', ['Artur Ulsenheimer · B.S.']],
    ['Embraer', '/inner/team/embraer.webp', ['Artur Ulsenheimer · Materials intern']],
    nasa,
    boulder,
    uab,
    ['Cornell University', '/inner/team/cornell.webp', ['Iain Boyd · Professor']],
    michigan,
    ['United States Navy', '/inner/team/navy.webp', ['Gordon Roesler · Submarine officer']],
    ['University of Southern California', '/inner/team/usc.webp', ['Gordon Roesler · Center director']],
  ],
  advisors: [
    { name: 'Dr. Gordon Roesler', role: 'Advisor', photo: '/inner/company/gordon-roesler.webp',
      specialty: 'Former DARPA program manager',
      affiliations: [darpa, mit],
      bio: 'Former DARPA program manager who led Robotic Servicing of Geosynchronous Satellites (RSGS). Created SUMO, which demonstrated autonomous spacecraft grappling in the lab, and initiated FREND, which developed a prototype robotic arm for spaceflight. President of Robots in Space with a PhD in Physics from MIT, bringing space robotics and mission development experience to Astreia’s orbital infrastructure.',
      links: [['Robots in Space', 'https://robots-in.space/'], ['DARPA RSGS — IEEE Spectrum', 'https://spectrum.ieee.org/inside-darpas-mission-to-send-a-repair-robot-to-geosynchronous-orbit']] },
    { name: 'Dr. Larry DeLucas', role: 'Advisor', photo: '/inner/company/larry-delucas-flight-suit.webp',
      specialty: 'Former NASA astronaut',
      affiliations: [nasa, uab],
      bio: 'Former NASA astronaut and payload specialist on Space Shuttle Columbia’s STS-50 mission (1992), where he conducted protein crystal growth experiments in orbit. Led ISS protein crystallization studies and developed spaceflight hardware and protein technologies commercialized through biotech ventures. Brings decades of experience in structural biology and drug discovery to Astreia’s mission of advancing pharmaceutical research in microgravity.',
      links: [['STS-50 — NASA', 'https://www.nasa.gov/mission/sts-50/'], ['Biotech ventures — UAB', 'https://www.uab.edu/cas/news/arts-sciences-magazine/seeds-of-success']] },
    { name: 'Dr. Iain Boyd', role: 'Advisor', photo: '/inner/company/iain-boyd.webp',
      specialty: 'Hypersonic reentry expert, CU Boulder',
      affiliations: [boulder, michigan],
      bio: 'Iain Boyd co-developed MONACO with Stefan Dietrich to simulate how gas molecules move and collide around spacecraft in the thin upper atmosphere. A professor of aerospace engineering at the University of Colorado Boulder, Boyd also led ACCESS, a NASA-funded institute studying how heat shields protect spacecraft during atmospheric entry. He brings that expertise to Astreia as it develops Thor to return research samples from orbit.',
      links: [['Faculty profile — CU Boulder', 'https://www.colorado.edu/aerospace/iain-boyd'], ['ACCESS research institute', 'https://www.colorado.edu/engineering/2021/03/30/cu-boulder-lead-new-15m-nasa-space-tech-research-institute']] },
  ],
};

export const article = {
  slug: 'building-the-infrastructure', tag: 'Article',
  title: 'Building the Infrastructure in Low Earth Orbit to Revolutionize Life on Earth',
  date: 'October 19, 2026', updated: 'Updated October 31, 2026',
  img: '/inner/updates/building-the-infrastructure-2048.webp', thumb: '/inner/updates/building-the-infrastructure-1024.webp',
  alt: 'Scholars in a candlelit study examine a reentry vehicle and a small luminous vial, with a hexagonal spacecraft above Earth in the painting behind them',
  intro: {
    body: [
      'A different environment can open a different path for pharmaceutical research.',
      'Astreia Space Corporation is developing orbital infrastructure for microgravity research and manufacturing, with a focus on pharmaceutical applications.',
    ],
    close: 'The proposed architecture connects Tessera, an orbital platform, with Thor, a return vehicle. Both are in development.',
  },
  sections: [
    { id: 'research-in-microgravity', h: 'Research in microgravity', p: [
      'Gravity remains present in orbit. A spacecraft and its contents are in continuous free fall, creating a microgravity environment that reduces settling and buoyancy-driven convection. That changes how materials move through a solution. It does not eliminate every disturbance or guarantee a better experimental outcome.',
      'Protein crystallization is one research application. Microgravity can help researchers investigate crystal growth under different transport conditions, with potential benefits for structural studies. Results depend on the protein and process. NASA’s [guide to macromolecular crystal growth](https://www.nasa.gov/science-research/for-researchers/a-researchers-guide-to-macromolecular-crystal-growth/) describes the research background.',
      'The opportunity is to connect that scientific work with repeatable access, suitable experiment hardware and sample return.',
    ] },
    { id: 'the-scarcest-laboratory-we-have', h: 'The scarcest laboratory we have', p: [
      'An orbital experiment requires more than a scientific hypothesis. A research team must plan sample preparation, payload integration, environmental conditions, measurements, controls and recovery. Each part affects what can be learned from the experiment.',
      'The International Space Station and commercial providers have already enabled substantial research. Astreia’s ambition is to contribute additional infrastructure to this field, not to claim that orbital research or manufacturing begins with us.',
      'Scientific validation and infrastructure development have to advance together. A useful platform must support an experiment that answers a defined question, and the result must be interpreted against appropriate controls.',
      'When access is rare, people use it carefully, for small experiments with modest ambitions. When access becomes routine, they start building on it. That is the transition we care about.',
    ] },
    { id: 'what-infrastructure-means', h: 'What infrastructure means', p: [
      'Infrastructure is what turns a rare capability into a routine one. It is not a single breakthrough. It is a system that removes, one by one, the reasons something cannot be done at scale.',
      'For microgravity, that system has three parts.',
      'The first is a place to work. Tessera is our orbital platform in development, intended to host research and manufacturing payloads. Experiment accommodation, environmental requirements and available capacity must be established through engineering validation and mission planning.',
      'The second is a way home. Thor is our return vehicle in development, intended to bring samples and materials back to Earth for further analysis. The proposed workflow includes transfer from Tessera to Thor, reentry and recovery.',
      'The third is the loop between them. Our objective is a repeatable experiment-and-return workflow. Return dates, operating cadence and performance are development goals to validate, not services demonstrated by the illustrations on this website.',
      'Think of a port. A single ship crossing an ocean is an expedition. A harbor with cranes, warehouses, and a published schedule is an economy. The ocean did not change. What changed is that crossing it stopped being the hard part.',
    ] },
    { id: 'medicine-first', h: 'Medicine first', p: [
      'Pharmaceutical research is our initial focus. We are interested in how orbital infrastructure could support crystallization, formulation studies and biological models alongside experiments on Earth.',
      'For example, published [pembrolizumab crystallization research](https://pmc.ncbi.nlm.nih.gov/articles/PMC6889310/) investigated the properties of crystalline suspensions produced in microgravity and on Earth. It illustrates a formulation research question; it does not establish that any medicine can become a home injection simply by growing crystals in orbit.',
      'Three-dimensional biological models offer another research direction. NASA’s [3D Tissue Chips program](https://science.nasa.gov/mission/3d-tissue-chips/) studies biological responses to spaceflight stressors and their relevance to disease models and drug development. Three-dimensional cultures also exist on Earth. An orbital model must be evaluated for the question it is intended to answer.',
      'The intended division of work is clear: research teams provide the scientific program; Astreia develops the orbital platform and return architecture. Paired Earth controls, reproducibility and analysis remain central to interpreting results.',
      'These studies provide scientific context, not evidence of Astreia flight results or partnerships with their authors. The mission’s assay signals, crystals and pill are illustrative. They do not represent an approved medicine, a measured treatment response or a promise of clinical benefit.',
    ] },
    { id: 'earth-is-the-point', h: 'Earth is the point', p: [
      'Astreia exists to use space in Earth’s service. Our goal is to connect work in orbit with samples, data and further research on the ground.',
      'Our next steps are development and validation of the platform and return architecture. Research teams can [contact Astreia](@contact) to discuss a scientific question and potential collaboration. Our [company overview](@about) explains the research focus and current development status.',
      'The universe took thirteen billion years to produce us. We get about a hundred. It seems reasonable to spend some of them making the view from orbit useful to the people who will never see it.',
      'That is the infrastructure we are building in low Earth orbit. Not to change life in space. To change life on Earth.',
    ] },
  ],
  // The legacy article template expects a lead and a flat list with inline headings.
  get lead() { return this.intro.body[0]; },
  get body() {
    return [
      [this.intro.body[1], this.intro.close].join(' '),
      ...this.sections.flatMap((s, i) => i === 0 ? s.p : [{ h: s.h }, ...s.p]),
    ];
  },
};

export const status = {
  h: 'Development status',
  p: 'Astreia Space Corporation is developing orbital infrastructure for microgravity research and in-space manufacturing, with a focus on pharmaceutical applications. Our work connects a place to run experiments in orbit with a way to bring samples back to Earth.',
  link: '[Current development status](@status). Mission dates, capacity and experiment requirements must be confirmed with the team.',
};

export const products = {
  tessera: { name: 'Tessera', code: 'TESSERA-1', tag: 'WORK IN ORBIT', kind: 'Orbital platform', hero: '/inner/tessera/hero.webp', video: '/video/tessera-loop.mp4', poster: '/inner/tessera/poster.webp', base: '/inner/tessera/tour/desktop/',
    parts: [['Primary structure', 'The hexagonal core and its integrated structural frames.'], ['Solar arrays', 'The deployed photovoltaic wings and their supporting booms.'], ['Array drive', 'The drive and bearing assembly at the root of the solar wing.'], ['Access doors', 'The compact hinged doors and their connection to the platform.'], ['Payload cassettes', 'The paired cassette enclosures within the core.'], ['Cassette carrier', 'The rails and support frame surrounding each cassette.']],
    x3: { model: '/models/tessera-xp.glb', view: { yaw: -0.55, pitch: 0.32, fit: 1.15 },
      parts: [
        ['structure', { structure: [0, 0, 0] }],
        ['wings', { 'wings.1': [2.6, 0, 0], 'wings.2': [-2.6, 0, 0] }],
        ['docking', { 'docking.1': [0, 2.8, 0], 'docking.2': [0, -2.8, 0] }],
        ['rcs', { 'rcs.1': [0, 0.5, -1.5], 'rcs.2': [0, 0.5, 1.5], 'rcs.3': [0, -0.5, -1.5], 'rcs.4': [0, -0.5, 1.5] }],
        ['radiator', { radiator: [-2.1, 0, 1.0] }]] },
    xp: { base: '/inner/tessera/xp/', w: 1535, h: 887, intro: 'Five assemblies, one lab. Choose a part to isolate it.',
      parts: [
        ['structure', 'Primary structure', 'The core frame that carries every subsystem of the lab.', [43, 56], [20, 88]],
        ['wings', 'Solar wings', 'Two deployed arrays that power the lab around the clock.', [86, 58], [90, 33]],
        ['docking', 'Docking ports', 'Forward and aft iris doors at each docking interface.', [50, 9], [63, 6]],
        ['rcs', 'RCS pods', 'Four thruster pods for attitude control and station keeping.', [56.5, 23], [71, 18]],
        ['radiator', 'Radiator', 'A deployed panel that rejects the lab\'s heat to space.', [33, 57], [7, 64]]] },
    cta: { h: 'Reserve a slot on Tessera.', p: 'Bring your research to orbit. Talk to our team about a place for your payload aboard Tessera.', b: 'Reserve a slot', q: 'tessera' } },
  thor: { name: 'Thor', code: 'THOR XR-1', tag: 'ORBIT TO EARTH', kind: 'Orbital return vehicle', hero: '/inner/thor/hero-frontal.webp', video: '/video/thor-loop.mp4', poster: '/inner/thor/poster.webp', base: '/inner/thor/tour/desktop/',
    parts: [['Docking system', 'The forward interface at the nose of Thor.'], ['Avionics', 'The electronics assembly inside the forward section.'], ['Cold gas tank', 'The tank and its integration within the central structure.'], ['Ballistic parachute', 'The parachute pack, positioned ahead of the payload bay.'], ['Payload bay', 'The return compartment and the frame surrounding the payload.'], ['Control surface', 'The aft surfaces and their connection to the body.']],
    x3: { model: '/models/thor-xp.glb', view: { yaw: 0.55, pitch: 0.38, zoom: 0.3, sway: 0.45, fit: 0.92 },
      parts: [
        ['nose', { nose: [-0.75, 0, 0] }], ['forward', { forward: [-0.36, 0, 0] }], ['centre', { centre: [0, 0, 0] }],
        ['bay', { bay: [0.36, 0, 0] }], ['aft', { aft: [0.75, 0, 0] }]] },
    xp: { base: '/inner/thor/xp/', w: 1223, h: 612, intro: 'Five sections, nose to tail. Choose one to isolate it.',
      parts: [
        ['nose', 'Nose and docking', 'The forward interface where Thor docks with Tessera.', [9.2, 28.8], [9.5, 9]],
        ['forward', 'Avionics section', 'The electronics assembly inside the forward section.', [25.3, 36.7], [24, 64]],
        ['centre', 'Tank and parachute', 'The cold gas tank and the ballistic parachute pack, ahead of the payload bay.', [42.6, 45.1], [42, 20]],
        ['bay', 'Payload bay', 'The return compartment and the frame surrounding the payload.', [62.9, 55.4], [62, 84]],
        ['aft', 'Aft section', 'The aft body and its control surfaces.', [85.4, 67], [86, 40]]] },
    cta: { h: 'Book a flight with Thor.', p: 'Your payload. Its journey home. Talk to our team about planning your return from orbit.', b: 'Book a flight', q: 'thor' } },
};
export const FRAMES = ['028', '056', '084', '112', '140', '168'];

export const contact = {
  label: 'Astreia', h: 'Join the mission',
  intro: 'Every mission begins with a conversation. Tell us what you’re building or How we can help and where gravity stands in the way. A human on our team replies within two business days, or open a direct channel at [contact@astreia.space](mailto:contact@astreia.space).',
  researchIntents: [
    { l: 'Run an experiment on the ground', prompt: 'What would you like to test on Earth? Tell us what you want to measure and why.' },
    { l: 'Explore biotech research', prompt: 'What question are you exploring in biotech? What would you like to learn from a study on Earth or in orbit?' },
    { l: 'Explore materials science', prompt: 'Which material are you studying? What property would you like to measure or improve?' },
  ],
  intents: [
    { k: 'payload', l: 'Fly a payload',
      prompt: 'What would you like to fly? Tell us what you want to learn in orbit and what you need back on Earth.',
      fields: [['Company', 'text', 'Your company or research institution'], ['Field', ['Pharma & biologics', 'Cell & gene therapy', 'Protein crystallization', 'Materials & semiconductors', 'Life sciences research', 'Other']], ['Payload stage', ['Concept', 'Ground-tested', 'Flown before']], ['Timeline', ['Next 12 months', '1–2 years', 'Exploring']]] },
    { k: 'partner', l: 'Partner with us',
      prompt: 'What would you like to build together? Tell us what your team brings and where Astreia could help.',
      fields: [['Organization', 'text', 'Your company, lab or institution'], ['Partnership type', ['Launch & rideshare', 'Hardware & components', 'Manufacturing & test', 'Ground segment & recovery', 'Research institution']]] },
    { k: 'government', l: 'Government',
      prompt: 'What is your agency working toward? Share your priorities, timeline and how Astreia could help.',
      fields: [['Government / country', 'text', 'ex. United States'], ['Interest', ['Hypersonic & reentry test', 'Rapid sample return', 'Orbital infrastructure', 'Dual-use R&D']], ['Agency / program', 'text', 'ex. MACH-TB, DIU, AEB']] },
    { k: 'invest', l: 'Invest',
      prompt: 'What do you invest in, and what would you like to know about Astreia?',
      fields: [['VC / fund', 'text', 'Your VC firm, fund or investor name'], ['Investor type', ['VC', 'Angel', 'Family office', 'Strategic', 'Government fund']], ['Stage', ['Pre-seed', 'Seed', 'Series A+', 'Any']]] },
    { k: 'build', l: 'Build with us',
      prompt: 'Tell us about a project you’re proud of. What was the hardest challenge you faced, and how did you solve it?',
      fields: [['Headquarters:', ['San Jose, CA']], ['University', 'text', 'University you graduated from (if applicable)'], ['Area', ['Composite manufacturing engineering', 'Robotics', 'Biotech: payload design', 'Biotech: cell culture & bioreactors', 'Biotech: protein crystallization', 'Electronics: avionics hardware', 'Electronics: embedded software & testing', 'Space systems: reentry, TPS & structures', 'Space systems: mission, propulsion, ADCS, integration & licensing', 'Aerospace machining & welding (AWS D17.1)', 'Quality & mission assurance', 'Ground segment & mission software (OPERA)', 'Commercial']], ['Portfolio / LinkedIn', 'text', 'Link']] },
    { k: 'press', l: 'Press & Media',
      prompt: 'What story are you working on? Let us know who you’d like to speak with and when you need a response.',
      fields: [['Media org name', 'text', 'Your publication, channel or media organization']] },
    { k: 'other', l: 'Something else',
      prompt: 'What’s on your mind? Tell us how we can help.',
      fields: [] },
  ],
  base: [['Full name', 'text', 'Your name'], ['Work email', 'email', 'name@company.com']],
  intentLabel: 'I want to…', select: 'Select', message: 'Message',
  submit: 'Join the mission',
};

/* turn [text](url) into links; @tokens resolve per version */
export const linkify = (s, base) => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => {
  const map = { '@article': `${base}/updates/building-the-infrastructure`, '@contact': `${base}/contact`, '@about': `${base}/about-us`, '@status': `${base}/about-us#development-status` };
  const href = base === '/v3' && map[u] ? map[u].replace(/(?=#|$)/, '/') : map[u] || u;
  const ext = /^https?:/.test(href);
  return `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
});
