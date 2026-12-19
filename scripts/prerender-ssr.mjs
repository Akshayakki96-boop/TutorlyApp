/**
 * Post-build SSR pre-rendering script.
 *
 * Flow:
 *  1. Vite builds src/entry-server.jsx into dist/server/ (SSR bundle)
 *  2. This script imports the SSR bundle and calls render(url) for each route
 *  3. The rendered HTML is injected into the dist/index.html shell
 *  4. Title, meta description, and canonical are patched per-page
 *  5. Each result is written to dist/<route>/index.html
 *  6. The temporary dist/server/ folder is cleaned up
 *
 * Run via:  node scripts/prerender-ssr.mjs
 * Invoked automatically by the `postbuild` npm script.
 */

import { build }                                    from 'vite'
import { readFileSync, writeFileSync, mkdirSync,
         rmSync, existsSync }                       from 'fs'
import { join, dirname }                            from 'path'
import { fileURLToPath, pathToFileURL }             from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir   = join(__dirname, '..')
const distDir   = join(rootDir, 'dist')
const serverDir = join(distDir, 'server')

// ── Route config ──────────────────────────────────────────────────────────────
const BASE = 'https://skillbridgetutors.com'

const ROUTES = [
  {
    route: '/',
    title: "Maths Tuition | UK's Trusted Online Tuition Platform",
    description: "Boost your child's confidence with expert maths tuition from the UK's trusted online tuition platform. Personalised lessons, experienced tutors, and proven results.",
    canonical: `${BASE}/`,
  },
  {
    route: '/quiz',
    title: 'Maths Quiz - Fun Interactive Maths Questions | SkillBridge Tutors',
    description: 'Take fun and interactive maths quizzes from KS1 to GCSE, test your knowledge, track your progress and improve your maths skills with SkillBridge Tutors.',
    canonical: `${BASE}/quiz`,
  },
  {
    route: '/about',
    title: 'About Us | SkillBridge Tutors',
    description: 'Learn about SkillBridge Tutors - the UK\'s leading online maths tutoring platform dedicated to helping students build confidence and achieve success.',
    canonical: `${BASE}/about`,
  },
  {
    route: '/services',
    title: 'Our Services | SkillBridge Tutors',
    description: 'Discover our comprehensive range of online maths tutoring services including one-to-one sessions, group tutoring, GCSE and A Level preparation, and online courses.',
    canonical: `${BASE}/services`,
  },
  {
    route: '/contact',
    title: 'Contact Us | SkillBridge Tutors',
    description: 'Get in touch with SkillBridge Tutors. We\'re here to answer your questions about our online maths tutoring services.',
    canonical: `${BASE}/contact`,
  },
  {
    route: '/course-fees',
    title: 'Course Fees & Pricing | SkillBridge Tutors',
    description: 'Quality maths tuition at affordable rates. Transparent pricing with no hidden fees. Starting from £8/hour with flexible plans.',
    canonical: `${BASE}/course-fees`,
  },
  {
    route: '/testimonials',
    title: 'Parent & Student Testimonials | SkillBridge Tutors',
    description: 'Read what parents and students say about SkillBridge Tutors online maths tuition, from Year 1 to GCSE, with personalised one-to-one lessons.',
    canonical: `${BASE}/testimonials`,
  },
  {
    route: '/daily-math-facts',
    title: 'Amazing Daily Math Facts, Fun Maths & Learning Tips | SkillBridge Tutors',
    description: 'Explore amazing daily math facts, fun maths concepts, interesting patterns and useful learning tips to make maths engaging for students from Year 1 to GCSE.',
    canonical: `${BASE}/daily-math-facts/`,
  },
  {
    route: '/courses',
    title: 'Mathematics Online Classes, Online Math Courses | SkillBridge Tutors',
    description: 'Get mathematics online classes with flexible lessons. Learn maths online at your own pace with structured courses designed to build confidence and improve skills.',
    canonical: `${BASE}/courses/`,
  },
  {
    route: '/blogs',
    title: 'Latest GCSE Blogs and Study Tips | SkillBridge Tutors',
    description: 'Practical advice, subject guides and exam strategies to help students prepare confidently for their GCSEs.',
    canonical: `${BASE}/blogs/`,
  },
  {
    route: '/gcse-maths-tutor',
    title: 'GCSE Maths Course Online, GCSE Maths Tutor | SkillBridge Tutors',
    description: 'Explore GCSE maths online learning with flexible tuition, topic-based practice and expert guidance to prepare for exams and strengthen core maths skills.',
    canonical: `${BASE}/gcse-maths-tutor/`,
  },
  {
    route: '/maths-a-level-tutor',
    title: 'A Level Maths Tuition, Maths A Level Tutor Online | SkillBridge Tutors',
    description: 'Boost your A Level Maths knowledge with online tuition focused on complex topics, problem-solving techniques and exam preparation to improve mathematical understanding.',
    canonical: `${BASE}/maths-a-level-tutor/`,
  },
  {
    route: '/maths-tutor',
    title: 'Online Mathematics Tutors, Online Maths Tutoring | SkillBridge Tutors',
    description: 'Find a private maths tutor for personalised learning. Online mathematics tutors provide flexible lessons to build confidence and improve skills with maths tuition online.',
    canonical: `${BASE}/maths-tutor/`,
  },
  {
    route: '/blogs/gcse-revision-tips',
    title: 'Top 10 GCSE Revision Tips for Students | SkillBridge Tutors',
    description: 'Preparing for GCSE exams can feel overwhelming. Here are 10 practical revision tips to help students manage time, stay organised, and boost performance.',
    canonical: `${BASE}/blogs/gcse-revision-tips/`,
  },
  {
    route: '/blogs/best-maths-tutors-online',
    title: 'Best Maths Tutors Online | Maths Tutoring - SkillBridge Tutors',
    description: 'Choose the Best Maths Tutors Online at SkillBridge Tutors for personalised Maths Tutoring, expert support, and flexible lessons to build confidence and skills.',
    canonical: `${BASE}/blogs/best-maths-tutors-online/`,
  },
  {
    route: '/blogs/mastering-gcse-maths',
    title: 'Mastering GCSE Maths: A Complete Guide | SkillBridge Tutors',
    description: 'Maths is one of the most important GCSE subjects. Learn key strategies, common exam pitfalls, and how to tackle problem-solving questions effectively.',
    canonical: `${BASE}/blogs/mastering-gcse-maths/`,
  },
  {
    route: '/blogs/excel-in-gcse-english',
    title: 'How to Excel in GCSE English Exams | SkillBridge Tutors',
    description: "GCSE English requires strong reading, writing, and analytical skills. Here's how students can prepare effectively for both Language and Literature papers.",
    canonical: `${BASE}/blogs/excel-in-gcse-english/`,
  },
  {
    route: '/blogs/right-mindset-for-gcse-success',
    title: 'Building the Right Mindset for GCSE Success | SkillBridge Tutors',
    description: "Success in GCSEs isn't just about hard work; it's also about the right mindset. Learn how confidence, planning, and resilience help students succeed.",
    canonical: `${BASE}/blogs/right-mindset-for-gcse-success/`,
  },
  {
    route: '/blogs/gcse-maths-online-learning',
    title: 'GCSE Maths Online Learning: Improve Your Grades from Home',
    description: 'Improve your grades with GCSE Maths online learning from home. Explore effective study tips, expert guidance, practice strategies, and flexible online support.',
    canonical: `${BASE}/blogs/gcse-maths-online-learning/`,
  },
  {
    route: '/blogs/gcse-maths-tuition-turn-common-mistakes-into-better-grades',
    title: 'GCSE Maths Tuition: Turn Common Mistakes into Better Grades | SkillBridge Tutors',
    description: 'Improve GCSE Maths results with GCSE maths tuition and online math courses that fix common mistakes, strengthen weak areas, build confidence, and boost exam skills.',
    canonical: `${BASE}/blogs/gcse-maths-tuition-turn-common-mistakes-into-better-grades/`,
  },
  {
    route: '/blogs/online-mathematics-tutors-and-courses-smarter-way-to-learn-maths',
    title: 'Online Mathematics Tutors and Courses | Smarter Maths Learning',
    description: 'Discover online mathematics tutors, flexible online math courses, and the best maths tutors online to build confidence, strengthen skills, and improve grades.',
    canonical: `${BASE}/blogs/online-mathematics-tutors-and-courses-smarter-way-to-learn-maths/`,
  },
  {
    route: '/blogs/build-strong-maths-skills-online-learning-at-home',
    title: 'Online Maths Tutoring Build Strong Maths Skills at Home',
    description: 'Build strong maths skills with online maths tutoring from SkillBridge Tutors. Improve understanding, boost confidence and prepare for GCSE and IGCSE exams.',
    canonical: `${BASE}/blogs/build-strong-maths-skills-online-learning-at-home/`,
  },
  {
    route: '/blogs/gcse-maths-foundation-vs-higher-tier',
    title: 'GCSE Maths Foundation vs Higher: Which Tier Is Right for You?',
    description: 'Find out whether GCSE Maths Foundation or Higher is right for you. Compare grades, topics, difficulty and future study goals before choosing a tier.',
    canonical: `${BASE}/blogs/gcse-maths-foundation-vs-higher-tier/`,
  },
  {
    route: '/blogs/maths-without-mental-blocks',
    title: 'Maths Without Mental Blocks Build a Better Learning Routine',
    description: 'Build a simple learning routine with maths tuition online, personalised lessons, and regular practice to boost confidence, overcome challenges, and improve maths skills.',
    canonical: `${BASE}/blogs/maths-without-mental-blocks/`,
  },
  {
    route: '/blogs/gcse-a-level-maths-online-tuition',
    title: 'GCSE and A Level Maths Success with Online Tuition - SkillBridge Tutors',
    description: 'Prepare for GCSE and A Level Maths with a maths tutor gcse online, personalised lessons, past paper practice, and structured revision to boost confidence and exam skills.',
    canonical: `${BASE}/blogs/gcse-a-level-maths-online-tuition/`,
  },
  {
    route: '/blogs/gcse-to-a-level-maths-online-tutor',
    title: 'GCSE to A-Level Maths: Choosing the Right Online Tutor',
    description: 'Find the right online maths tutor for the move from GCSE to A Level. Learn what experience, lesson style and support to look for with SkillBridge Tutors.',
    canonical: `${BASE}/blogs/gcse-to-a-level-maths-online-tutor/`,
  },
  {
    route: '/blogs/mathematics-online-classes-build-study-habits',
    title: 'Mathematics Online Classes | Better Maths Study Habits- SkillBridge Tutors',
    description: 'Build consistent study habits through Mathematics Online Classes and expert guidance from a GCSE Maths Tutor Online. Improve confidence with regular practice.',
    canonical: `${BASE}/blogs/mathematics-online-classes-build-study-habits/`,
  },
  {
    route: '/blogs/online-gcse-maths-tutoring-measures-learning-progress',
    title: 'How Online GCSE Maths Tutoring Measures Learning Progress',
    description: 'Learn how online GCSE maths tutors track student progress through concept understanding, problem-solving skills, accuracy and confidence, beyond examination grades.',
    canonical: `${BASE}/blogs/online-gcse-maths-tutoring-measures-learning-progress/`,
  },
  {
    route: '/blogs/maths-as-life-skill-study-online-confidence',
    title: 'Maths as a Life Skill: Study Maths Online with Confidence',
    description: 'Discover how to study maths online through real-life examples, practical problem-solving and personalised A-Level Maths guidance to build confidence.',
    canonical: `${BASE}/blogs/maths-as-life-skill-study-online-confidence/`,
  },
  {
    route: '/blogs/better-results-maths-tuition-private-maths-tutor',
    title: 'Get Better Results from Maths Tuition with a Private Maths Tutor - SkillBridge Tutors',
    description: 'Improve maths skills with SkillBridge Tutors through personalised tuition, expert guidance and regular practice to build confidence and achieve better results.',
    canonical: `${BASE}/blogs/better-results-maths-tuition-private-maths-tutor/`,
  },
  {
    route: '/blogs/learn-maths-online-personalised-tutoring',
    title: 'Learn Maths Online: How Personalised Tutoring Improves Skills',
    description: 'Discover how to learn maths online with SkillBridge Tutors through one-to-one lessons, expert guidance and tailored practice to improve skills and boost confidence.',
    canonical: `${BASE}/blogs/learn-maths-online-personalised-tutoring/`,
  },
  {
    route: '/blogs/online-maths-tutoring-difficult-concepts-easier',
    title: 'How Online Maths Tutoring Can Make Difficult Maths Concepts Easier to Understand',
    description: 'Discover how online maths tutoring makes difficult concepts easier to understand through personalised lessons, expert guidance, interactive learning, and regular practice.',
    keywords: 'online maths tutoring, GCSE maths online learning, personalised maths lessons, online maths tutor',
    canonical: `${BASE}/blogs/online-maths-tutoring-difficult-concepts-easier/`,
  },
  {
    route: '/blogs/a-level-maths-tuition-tackle-challenging-topics',
    title: 'A Level Maths Tuition: How to Tackle the Most Challenging Maths Topics',
    description: 'Explore how A Level Maths tuition helps students tackle challenging topics, improve problem-solving skills, build confidence, and achieve better exam results.',
    keywords: 'A Level Maths tuition, A-Level maths tutor, challenging A Level maths topics, problem-solving, exam preparation',
    canonical: `${BASE}/blogs/a-level-maths-tuition-tackle-challenging-topics/`,
  },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

// Pages are served from <route>/index.html, so the canonical always uses the trailing-slash URL
for (const page of ROUTES) {
  page.canonical = `${BASE}${page.route.replace(/\/+$/, '')}/`
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function patchMeta(html, { title, description, keywords, canonical }) {
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escHtml(title)}</title>`)

  if (/<meta\s+name="description"[^>]*>/.test(html)) {
    html = html.replace(
      /<meta\s+name="description"[^>]*>/,
      `<meta name="description" content="${escHtml(description)}">`
    )
  } else {
    html = html.replace('</head>', `  <meta name="description" content="${escHtml(description)}">\n</head>`)
  }

  if (keywords) {
    if (/\<meta\s+name="keywords"[^>]*>/.test(html)) {
      html = html.replace(
        /<meta\s+name="keywords"[^>]*>/,
        `<meta name="keywords" content="${escHtml(keywords)}">`
      )
    } else {
      html = html.replace('</head>', `  <meta name="keywords" content="${escHtml(keywords)}">\n</head>`)
    }
  }

  if (/<link\s+rel="canonical"[^>]*>/.test(html)) {
    html = html.replace(
      /<link\s+rel="canonical"[^>]*>/,
      `<link rel="canonical" href="${escHtml(canonical)}">`
    )
  } else {
    html = html.replace('</head>', `  <link rel="canonical" href="${escHtml(canonical)}">\n</head>`)
  }

  return html
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  // 1. Build the SSR bundle (configFile:false avoids manualChunks conflict)
  console.log('\n[prerender-ssr] Building SSR bundle…')
  await build({
    root:       rootDir,
    configFile: false,          // don't load vite.config.js — no manualChunks
    logLevel:   'warn',
    // No plugins: Vite handles JSX for .jsx files automatically
    esbuild: { jsx: 'automatic' },
    build: {
      ssr:    join(rootDir, 'src', 'entry-server.jsx'),
      outDir: serverDir,
      rollupOptions: {
        output: { format: 'esm' },
      },
    },
  })

  // 2. Import the compiled render function
  const serverEntry = join(serverDir, 'entry-server.js')
  const { render } = await import(pathToFileURL(serverEntry).href)

  // 3. Load the client HTML shell
  const template = readFileSync(join(distDir, 'index.html'), 'utf-8')

  // 4. Render every route and write its HTML file
  console.log('[prerender-ssr] Rendering routes…\n')
  let count = 0

  for (const page of ROUTES) {
    let appHtml = ''
    try {
      appHtml = render(page.route)
    } catch (err) {
      console.warn(`  ⚠  ${page.route} — render error: ${err.message}`)
    }

    // Inject rendered markup into the root div
    let html = template.replace(
      '<div id="root"></div>',
      `<div id="root">${appHtml}</div>`
    )

    // Patch SEO meta tags
    html = patchMeta(html, page)

    // Write to dist/<route>/index.html
    const segments  = page.route.split('/').filter(Boolean)
    const outputDir = segments.length ? join(distDir, ...segments) : distDir
    mkdirSync(outputDir, { recursive: true })
    writeFileSync(join(outputDir, 'index.html'), html, 'utf-8')
    console.log(`  ✓  ${page.route}`)
    count++
  }

  // 5. Remove the temporary server bundle
  rmSync(serverDir, { recursive: true, force: true })

  console.log(`\n[prerender-ssr] Done — ${count} pages pre-rendered.\n`)
}

main().catch(err => {
  console.error('\n[prerender-ssr] Fatal error:\n', err)
  process.exit(1)
})
