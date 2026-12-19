/**
 * Post-build script: generates a separate index.html for every route
 * with the correct <title>, <meta name="description">, and <link rel="canonical">
 * baked in. This makes Ctrl+U / view-source show the right data per page,
 * and improves social-media scraper compatibility.
 *
 * Run automatically via the `postbuild` npm script.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir   = join(__dirname, '..')
const distDir   = join(rootDir, 'dist')

// ── Route meta map ────────────────────────────────────────────────────────────
const BASE = 'https://skillbridgetutors.com'

const ROUTES = [
  // Static pages
  {
    route: '/',
    title: "Maths Tuition | UK's Trusted Online Tuition Platform",
    description: "Boost your child's confidence with expert maths tuition from the UK's trusted online tuition platform. Personalised lessons, experienced tutors, and proven results.",
    canonical: `${BASE}/`,
  },
  {
    route: '/courses',
    title: 'Mathematics Online Classes | Learn & Study Maths Online Courses',
    description: "Join the UK's trusted Mathematics Online Classes and Online Math Courses to learn and study maths online with expert tutors and flexible lessons.",
    canonical: `${BASE}/courses`,
  },
  {
    route: '/blogs',
    title: 'Latest GCSE Blogs and Study Tips | SkillBridge Tutors',
    description: 'Practical advice, subject guides and exam strategies to help students prepare confidently for their GCSEs.',
    canonical: `${BASE}/blogs`,
  },
  {
    route: '/gcse-maths-tutor',
    title: 'GCSE Maths Course Online, Online GCSE Maths Tutor, Tuition & Learning',
    description: 'Join a GCSE Maths Course Online with GCSE Maths Online Learning, expert GCSE Online Maths Tutor support and personalised GCSE Maths Tuition to boost confidence.',
    canonical: `${BASE}/gcse-maths-tutor`,
  },
  {
    route: '/maths-a-level-tutor',
    title: 'A Level Maths Tutor Online, Maths A Level Tutor & Tuition Online',
    description: 'Get expert support from a Maths A Level Tutor Online at SkillBridge Tutors, with personalised A Level Maths Tuition to build confidence and prepare effectively for exams.',
    canonical: `${BASE}/maths-a-level-tutor`,
  },
  {
    route: '/maths-tutor',
    title: 'Online Mathematics Tutors | Maths Tutoring & Private Tuition',
    description: 'Find expert Online Mathematics Tutors for personalised Online Maths Tutoring, Maths Tuition, and support from a dedicated Private Maths Tutor for exam success.',
    canonical: `${BASE}/maths-tutor`,
  },
  // Blog posts
  {
    route: '/blogs/gcse-revision-tips',
    title: 'Top 10 GCSE Revision Tips for Students | SkillBridge Tutors',
    description: 'Preparing for GCSE exams can feel overwhelming. Here are 10 practical revision tips to help students manage time, stay organised, and boost performance.',
    canonical: `${BASE}/blogs/gcse-revision-tips`,
  },
  {
    route: '/blogs/best-maths-tutors-online',
    title: 'Best Maths Tutors Online | Maths Tutoring - SkillBridge Tutors',
    description: 'Choose the Best Maths Tutors Online at SkillBridge Tutors for personalised Maths Tutoring, expert support, and flexible lessons to build confidence and skills.',
    canonical: `${BASE}/blogs/best-maths-tutors-online`,
  },
  {
    route: '/blogs/mastering-gcse-maths',
    title: 'Mastering GCSE Maths: A Complete Guide | SkillBridge Tutors',
    description: 'Maths is one of the most important GCSE subjects. Learn key strategies, common exam pitfalls, and how to tackle problem-solving questions effectively.',
    canonical: `${BASE}/blogs/mastering-gcse-maths`,
  },
  {
    route: '/blogs/excel-in-gcse-english',
    title: 'How to Excel in GCSE English Exams | SkillBridge Tutors',
    description: 'GCSE English requires strong reading, writing, and analytical skills. Here\'s how students can prepare effectively for both Language and Literature papers.',
    canonical: `${BASE}/blogs/excel-in-gcse-english`,
  },
  {
    route: '/blogs/right-mindset-for-gcse-success',
    title: 'Building the Right Mindset for GCSE Success | SkillBridge Tutors',
    description: 'Success in GCSEs isn\'t just about hard work; it\'s also about the right mindset. Learn how confidence, planning, and resilience help students succeed.',
    canonical: `${BASE}/blogs/right-mindset-for-gcse-success`,
  },
  {
    route: '/blogs/gcse-maths-online-learning',
    title: 'GCSE Maths Online Learning: Improve Your Grades from Home',
    description: 'Improve your grades with GCSE Maths online learning from home. Explore effective study tips, expert guidance, practice strategies, and flexible online support.',
    canonical: `${BASE}/blogs/gcse-maths-online-learning`,
  },
  {
    route: '/blogs/gcse-maths-tuition-turn-common-mistakes-into-better-grades',
    title: 'GCSE Maths Tuition: Turn Common Mistakes into Better Grades | SkillBridge Tutors',
    description: 'Improve GCSE Maths results with GCSE maths tuition and online math courses that fix common mistakes, strengthen weak areas, build confidence, and boost exam skills.',
    canonical: `${BASE}/blogs/gcse-maths-tuition-turn-common-mistakes-into-better-grades`,
  },
  {
    route: '/blogs/online-mathematics-tutors-and-courses-smarter-way-to-learn-maths',
    title: 'Online Mathematics Tutors and Courses | Smarter Maths Learning',
    description: 'Discover online mathematics tutors, flexible online math courses, and the best maths tutors online to build confidence, strengthen skills, and improve grades.',
    canonical: `${BASE}/blogs/online-mathematics-tutors-and-courses-smarter-way-to-learn-maths`,
  },
  {
    route: '/blogs/online-maths-tutoring-difficult-concepts-easier',
    title: 'How Online Maths Tutoring Can Make Difficult Maths Concepts Easier to Understand',
    description: 'Discover how online maths tutoring makes difficult concepts easier to understand through personalised lessons, expert guidance, interactive learning, and regular practice.',
    keywords: 'online maths tutoring, GCSE maths online learning, personalised maths lessons, online maths tutor',
    canonical: `${BASE}/blogs/online-maths-tutoring-difficult-concepts-easier`,
  },
  {
    route: '/blogs/a-level-maths-tuition-tackle-challenging-topics',
    title: 'A Level Maths Tuition: How to Tackle the Most Challenging Maths Topics',
    description: 'Explore how A Level Maths tuition helps students tackle challenging topics, improve problem-solving skills, build confidence, and achieve better exam results.',
    keywords: 'A Level Maths tuition, A-Level maths tutor, challenging A Level maths topics, problem-solving, exam preparation',
    canonical: `${BASE}/blogs/a-level-maths-tuition-tackle-challenging-topics`,
  },
  {
    route: '/blogs/maths-without-mental-blocks',
    title: 'Maths Without Mental Blocks Build a Better Learning Routine',
    description: 'Build a simple learning routine with maths tuition online, personalised lessons, and regular practice to boost confidence, overcome challenges, and improve maths skills.',
    canonical: `${BASE}/blogs/maths-without-mental-blocks`,
  },
  {
    route: '/blogs/gcse-a-level-maths-online-tuition',
    title: 'GCSE and A Level Maths Success with Online Tuition - SkillBridge Tutors',
    description: 'Prepare for GCSE and A Level Maths with a maths tutor gcse online, personalised lessons, past paper practice, and structured revision to boost confidence and exam skills.',
    canonical: `${BASE}/blogs/gcse-a-level-maths-online-tuition`,
  },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Escape text for safe insertion into an HTML attribute value */
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function injectMeta(html, { title, description, keywords, route }) {
  const normalizedRoute = route === '/' ? '/' : route.replace(/\/+$/, '')
  const canonical = `${BASE}${normalizedRoute}`
  let result = html

  // Replace <title>…</title>
  result = result.replace(/<title>[^<]*<\/title>/, `<title>${escHtml(title)}</title>`)

  // Replace existing <meta name="description" …>
  result = result.replace(
    /<meta\s+name="description"[^>]*>/,
    `<meta name="description" content="${escHtml(description)}">`
  )

  if (keywords) {
    if (/<meta\s+name="keywords"[^>]*>/.test(result)) {
      result = result.replace(
        /<meta\s+name="keywords"[^>]*>/,
        `<meta name="keywords" content="${escHtml(keywords)}">`
      )
    } else {
      result = result.replace(
        '</head>',
        `    <meta name="keywords" content="${escHtml(keywords)}">\n</head>`
      )
    }
  }

  // Inject / replace canonical <link>
  if (canonical) {
    if (result.includes('rel="canonical"')) {
      result = result.replace(
        /<link\s+rel="canonical"[^>]*>/,
        `<link rel="canonical" href="${escHtml(canonical)}">`
      )
    } else {
      result = result.replace(
        '</head>',
        `    <link rel="canonical" href="${escHtml(canonical)}">\n</head>`
      )
    }
  }

  return result
}

// ── Generate files ────────────────────────────────────────────────────────────

const fallbackHtml = readFileSync(join(distDir, 'index.html'), 'utf-8')

let generated = 0

for (const page of ROUTES) {
  const segments = page.route.split('/').filter(Boolean)
  const outputDir = segments.length
    ? join(distDir, ...segments)
    : distDir

  mkdirSync(outputDir, { recursive: true })

  // Use the pre-rendered file for this route if it already exists (from
  // vite-plugin-prerender), otherwise fall back to the base dist/index.html.
  const routeFile = join(outputDir, 'index.html')
  const sourceHtml = existsSync(routeFile)
    ? readFileSync(routeFile, 'utf-8')
    : fallbackHtml

  const html = injectMeta(sourceHtml, page)
  writeFileSync(routeFile, html, 'utf-8')
  console.log(`  ✓  ${page.route}`)
  generated++
}

console.log(`\n[inject-meta] ${generated} pages generated.\n`)
