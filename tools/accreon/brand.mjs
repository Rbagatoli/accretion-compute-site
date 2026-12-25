// The one place for the new site's name, address and logo.
// build.mjs takes the finished pages of the main site and turns them into the accreoncompute.com version from these values.
export const brand = {
  name: 'Accreon Compute',
  domain: 'accreoncompute.com',
  pagesProject: 'accreon-compute-site',   // the Cloudflare Pages project behind the new address
  logoFiles: 'accreon-compute-',          // assets/logos/accreon-compute-*.svg, kept in tools/accreon/assets/logos
  wordmark: [1233.9, 122],                // width and height of the wordmark file
  horizontal: [1355, 300],                // and of the horizontal logo file

  // Which of the two addresses search engines may list. While both sites run side by side this is the old one.
  // Forwarding day: change it to 'accreoncompute.com'. Canonicals, sitemap.xml and robots.txt all follow from this line.
  searchAddress: 'accretioncompute.com',

  // One quiet line under the copyright, on the new site only: "Formerly Accretion Compute." (the owner's choice)
  formerlyLine: false,

  // What is more than a name change. "find" is the text after the name change; it must be on the page exactly once, or the build stops.
  edits: [
    {
      page: 'about.html',                 // "The name" section: one added sentence
      find: 'compute gathers around a source of energy. Our mark is drawn from an accretion disk.',
      put: 'compute gathers around a source of energy. The name joins accretion with eon, an age, because what we build around that energy is meant to last. Our mark is drawn from an accretion disk.'
    },
    {
      page: 'how-it-works.html',          // "The deal" drawing: on phones the longer name breaks onto two lines, like its two neighbours
      find: '<span class="dl nm" style="left:50%;top:5%">Accreon Compute</span>',
      put: '<span class="dl nm" style="left:50%;top:5%">Accreon<span class="ph-br"></span> Compute</span>'
    },
    {
      page: 'privacy.html',               // this version of the page, with the new name and address, dates from December
      find: 'Last updated October 2026.',
      put: 'Last updated December 2026.'
    }
  ],

  // What the main site says today
  from: {
    name: 'Accretion Compute',
    word: 'Accretion',                    // used alone for the company in places; becomes the full new name
    domain: 'accretioncompute.com',
    pagesProject: 'accretion-compute-site',
    logoFiles: 'accretion-compute-',
    wordmark: [1320, 122],
    horizontal: [1430, 300]
  },

  // The only places where the old word may stay on the new site, each with its reason. Anything else stops the build, also the
  // science word in a new sentence: if that sentence is right, add it here.
  keep: [
    { text: /linkedin\.com\/company\/accretion-compute(?=")/, why: 'address of our LinkedIn page, not renamed yet' },
    { text: /crunchbase\.com\/organization\/accretion-compute(?=")/, why: 'address of our Crunchbase page, not renamed yet' },
    { text: /https:\/\/accretioncompute\.com\//, why: 'canonical: tells search engines to list the old address for now', only: 'canonical' },
    { text: /Formerly Accretion Compute\./, why: 'the optional quiet footer line' },
    { file: 'about.html', text: /accretion is how matter gathers/, why: 'the science word' },
    { file: 'about.html', text: /The name (joins accretion with eon|is accretion plus eon)/, why: 'the science word' },
    { file: 'about.html', text: /drawn from an accretion disk/, why: 'the science word' },
    { file: 'site.js', text: /The accretion disk \(horizon lines/, why: 'the science word, in a code note' },
    { file: 'site.js', text: /Real accretion: each parcel/, why: 'the science word, in a code note' },
    { file: 'styles.css', text: /Accretion disk animation/, why: 'the science word, in a code note' },
    { file: 'assets/sizings/sizing.css', text: /accretion-control tools\/sizing/, why: 'folder name in a code note visitors never see' }
  ]
};
