// Everything you read on the page about projects, shops and services stands here.
// vite.config.js turns it into plain HTML when the site is built.

export const PROJECTS = [
  {
    id: 'tarazu',
    name: 'Tarazu',
    line: 'Stock, invoices and payments for a small shop.',
    made: 'Next.js, TypeScript, PostgreSQL',
    live: 'https://tarazu-erp.vercel.app/',
    code: 'https://github.com/miftikhar8539/tarazu',
    shots: [
      ['Start page of Tarazu with a scale', 'Tarazu means scale. It hangs to one side until the invoice is paid.'],
      ['Overview with invoiced, received and late payments', 'In the morning the owner sees who pays late and what runs low.'],
      ['An invoice with the amount still owed', 'Issue an invoice and the goods leave the stock by themselves.'],
      ['Stock list with prices and amounts', 'Two people sell the last box at once? Only one of them can.'],
    ],
  },
  {
    id: 'eventhub',
    name: 'EventHub',
    line: 'Publish an event, sell the seats, see who comes.',
    made: 'Laravel, PHP, SQL',
    live: 'https://eventhub-laravel.vercel.app/',
    code: 'https://github.com/miftikhar8539/EventHub',
    shots: [
      ['Start page of EventHub with the next event', 'EventHub shows what is on, and how many seats are left.'],
      ['List of upcoming events with a search form', 'Guests search by name, category, date and place.'],
      ['Page of one event with free seats', 'It counts tickets, so nobody gets a seat that does not exist.'],
      ['Dashboard of an organiser with sales', 'The organiser follows the sales and puts the next event online.'],
    ],
  },
  {
    id: 'hunarview',
    name: 'Hunarview',
    line: 'Shows how well a resume fits a job, and why.',
    made: 'React, TypeScript, Python, Flask',
    live: 'https://hunarview.vercel.app/',
    code: null,
    shots: [
      ['Start page of Hunarview with a sample score', 'Hunarview reads a resume and marks the skills the job asks for.'],
      ['The same resume compared with another job', 'Same resume, other job: the score drops, and you see what is missing.'],
      ['List of open jobs', 'Companies post jobs and get the applications sorted by score.'],
      ['Page of one job', 'Candidates practise the interview first, by typing or speaking.'],
    ],
  },
];

export const SHOPS = [
  ['hijabaya', 'Hijabaya', 'Shopify shop for abayas and hijabs, Netherlands', 'https://www.hijabaya.nl/'],
  ['royal', 'Royal Properties', 'WordPress website of a real estate company, Lahore', 'https://royalpropertiesofficial.com/'],
  ['grounding', 'Grounding Force', 'Shopify shop on the Dawn theme, grounding sheets and mats', 'https://groundingforce.com/'],
  ['jwsteel', 'JW Steel Crafts', 'Shopify shop for handmade knives and axes', 'https://www.jwsteelcrafts.com/'],
  ['avele', 'Studio Avele', 'Shopify shop for swimwear and clothing, Canada', 'https://studioavele.com/'],
  ['kiran', 'Kiran Apparel', 'Shopify shop for womenswear, Lahore. No longer online', null],
  ['pandion', 'Pandion Solutions', 'Website of an ecommerce studio in Lahore', 'https://pandionsolutions.com/'],
  ['crewbizz', 'Crewbizz', 'Website of an agency for Amazon listings', 'https://crewbizz.com/'],
  ['alimurtaza', 'Ali Murtaza', 'Portfolio of a designer, moved with GSAP', 'https://alimurtaza.art/'],
];

export const SERVICES = [
  {
    name: 'Shopify repairs and sections',
    text: 'Something in your shop is broken, or the theme cannot do what you want. I repair it in the theme code, without another monthly app.',
    points: ['Cart, menu, layout and product page faults', 'New Liquid sections you edit yourself', 'Lighter pages', 'I work on a copy, your old theme stays as a backup'],
  },
  {
    name: 'WordPress repairs and speed',
    text: 'Your site is slow, looks broken on phones or shows a white screen. I make a backup, find the cause and repair it.',
    points: ['Faults after updates and plugin conflicts', 'Lighter pictures, fonts and scripts', 'Changes in theme code and PHP', 'A speed test before and after'],
  },
  {
    name: 'Web apps in Laravel and PHP',
    text: 'You need a web app for bookings, orders, members or stock, with an admin panel you can use without a developer.',
    points: ['Login with roles, so staff see only what they should', 'Admin panel to add, edit and search', 'Works on phone and computer', 'The full code belongs to you'],
  },
  {
    name: 'Vibe coded apps, finished',
    text: 'You built an app with Lovable, Bolt, Cursor or Claude Code and now it is stuck. I take it from there.',
    points: ['I read the code and tell you in plain English what is wrong', 'Faults repaired, missing parts finished', 'Login, access and database checked', 'Online on your own address'],
  },
];

export const SKILLS = [
  ['Shops and sites', 'Shopify, Liquid, WordPress, page speed, on-page SEO'],
  ['Backend', 'PHP, Laravel, SQL, MySQL'],
  ['Frontend', 'HTML, CSS, JavaScript, React'],
  ['AI tools', 'Claude Code, Cursor, Gemini, ChatGPT'],
  ['Also in my projects', 'Next.js, TypeScript, PostgreSQL, Python, Flask'],
];

export const LINKS = [
  ['LinkedIn', 'https://www.linkedin.com/in/muhammad-iftikhar-web/'],
  ['GitHub', 'https://github.com/miftikhar8539'],
  ['Fiverr', 'https://www.fiverr.com/iftikharwebdev'],
  ['YouTube', 'https://www.youtube.com/@iftikharweb'],
  ['Instagram', 'https://www.instagram.com/iftikharweb/'],
  ['Facebook', 'https://www.facebook.com/iftikharwebdev'],
  ['TikTok', 'https://www.tiktok.com/@iftikharwebdev'],
  ['X', 'https://x.com/iftikharweb'],
  ['Pinterest', 'https://www.pinterest.com/iftikharweb/'],
];
