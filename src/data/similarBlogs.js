import { BLOGS } from './blogsData'

const BLOG_BUCKETS = {
  'A Level Maths': [
    'a-level-maths-problem-solving-tuition',
    'a-level-maths-tuition-tackle-challenging-topics'
  ],
  'GCSE and A Level Maths': [
    'gcse-a-level-maths-online-tuition',
    'gcse-to-a-level-maths-online-tutor',
    'a-level-maths-problem-solving-tuition'
  ],
  'GCSE Maths': [
    'online-gcse-maths-tutoring-measures-learning-progress',
    'gcse-maths-foundation-vs-higher-tier',
    'gcse-maths-online-learning',
    'gcse-maths-tuition-turn-common-mistakes-into-better-grades'
  ],
  Maths: [
    'maths-as-life-skill-study-online-confidence',
    'online-maths-courses-expert-tutors-guide',
    'build-strong-maths-skills-online-learning-at-home',
    'maths-without-mental-blocks'
  ],
  'Maths Online': [
    'learn-maths-online-personalised-tutoring',
    'mathematics-online-classes-build-study-habits',
    'online-mathematics-tutors-and-courses-smarter-way-to-learn-maths',
    'online-maths-tutoring-difficult-concepts-easier'
  ],
  'Maths Tutor': [
    'better-results-maths-tuition-private-maths-tutor',
    'best-maths-tutors-online'
  ]
}

export function getSimilarBlogs(slug) {
  const buckets = Object.entries(BLOG_BUCKETS)
    .filter(([, slugs]) => slugs.includes(slug))
    .map(([bucket]) => bucket)
  const relatedSlugs = new Set(
    buckets.flatMap(bucket => BLOG_BUCKETS[bucket] || [])
  )

  relatedSlugs.delete(slug)

  return BLOGS.filter(post => relatedSlugs.has(post.slug)).slice(0, 3)
}
