import { useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { BLOGS } from '../data/blogsData'
import Chatbot from '../components/Chatbot'
import FAQAccordion from '../components/FAQAccordion'
import SchemaMarkup from '../components/SchemaMarkup'
import { createBlogSchema } from '../data/pageSchemas'
import { getSimilarBlogs } from '../data/similarBlogs'

export default function BlogDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const post = BLOGS.find(item => item.slug === slug)

  useEffect(() => {
    if (!post) return

    document.title = post.metaTitle || post.title

    let metaDescription = document.querySelector('meta[name="description"]')
    if (!metaDescription) {
      metaDescription = document.createElement('meta')
      metaDescription.setAttribute('name', 'description')
      document.head.appendChild(metaDescription)
    }

    metaDescription.setAttribute('content', post.metaDescription || post.excerpt)

    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', `https://skillbridgetutors.com/blogs/${post.slug}/`)
  }, [post])

  if (!post) {
    return (
      <main className="pt-20 min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="section-wrap py-20 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-blue-600 dark:text-blue-300 mb-4">Blog not found</p>
          <h1 className="font-heading text-3xl md:text-4xl font-bold mb-6 text-slate-900 dark:text-white">We couldn’t find this article.</h1>
          <p className="text-slate-600 dark:text-slate-400 mb-8">Please pick another resource from our blogs library or return to the main blogs page.</p>
          <Link to="/blogs" className="btn-primary">Back to Blogs</Link>
        </div>
      </main>
    )
  }

  const faqBlock = post.content.find(block => typeof block !== 'string' && block.type === 'faq')
  const blogSchema = createBlogSchema({ post, faqs: faqBlock ? faqBlock.faqs : [] })
  const similarBlogs = getSimilarBlogs(post.slug)

  return (
    <>
      <SchemaMarkup data={blogSchema} />
      <main className="pt-20 min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="relative overflow-hidden bg-slate-900 text-white">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-slate-800 opacity-90" />
          <div className="section-wrap relative py-20">
            <div className="max-w-3xl mx-auto">
              <p className="text-sm uppercase tracking-[0.3em] text-blue-300 mb-4">{post.category} · {post.readingTime}</p>
              <h1 className="font-heading text-4xl md:text-5xl font-extrabold leading-tight mb-6">{post.title}</h1>
              <p className="text-slate-200 text-lg mb-8">{post.excerpt}</p>
              <div className="flex flex-wrap gap-3 items-center text-slate-300 text-sm">
                <span>{post.author}</span>
                <span className="inline-flex items-center gap-2">•</span>
                <span>{post.date}</span>
                <button
                  onClick={() => navigate('/blogs')}
                  className="ml-auto rounded-full bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20 transition"
                >
                  Back to blogs
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="section-wrap py-12 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
          <article className="space-y-8">
            {post.content.map((block, index) => {
              if (typeof block === 'string') {
                return (
                  <p key={index} className="text-slate-700 dark:text-slate-200 leading-relaxed text-base">
                    {block}
                  </p>
                )
              }

              if (block.type === 'heading') {
                if (block.text === 'Referrals and Trust') {
                  return (
                    <h3 key={index} className="font-heading text-xl md:text-2xl font-semibold text-slate-900 dark:text-white mt-4 mb-3">
                      {block.text}
                    </h3>
                  )
                }

                return (
                  <h2 key={index} className="font-heading text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-6 mb-4 leading-tight">
                    {block.text}
                  </h2>
                )
              }

              if (block.type === 'list') {
                return (
                  <ul key={index} className="space-y-2 text-slate-700 dark:text-slate-200 leading-relaxed text-base list-disc pl-6">
                    {block.items.map((item, itemIndex) => (
                      <li key={itemIndex}>{item}</li>
                    ))}
                  </ul>
                )
              }

              if (block.type === 'richText') {
                return (
                  <p key={index} className="text-slate-700 dark:text-slate-200 leading-relaxed text-base">
                    {block.segments.map((seg, i) => {
                      if (!seg.href) return <span key={i}>{seg.text}</span>

                      const link = new URL(seg.href, 'https://skillbridgetutors.com')
                      const className = 'text-blue-600 dark:text-blue-400 hover:underline font-medium'
                      if (link.origin === 'https://skillbridgetutors.com') {
                        return <Link key={i} to={`${link.pathname}${link.search}${link.hash}`} className={className}>{seg.text}</Link>
                      }

                      return <a key={i} href={seg.href} target="_blank" rel="noopener noreferrer" className={className}>{seg.text}</a>
                    })}
                  </p>
                )
              }

              if (block.type === 'faq') {
                return <FAQAccordion key={index} faqs={block.faqs} />
              }

              return (
                <p key={index} className="text-slate-700 dark:text-slate-200 leading-relaxed text-base">
                  {block.text}
                </p>
              )
            })}

            <div className="rounded-3xl overflow-hidden shadow-lg">
              <img src={post.image} alt={post.imageAlt || post.title} className={post.imageFit === 'full' ? 'w-full h-auto' : 'w-full h-72 object-cover'} />
            </div>

            {similarBlogs.length > 0 && (
              <section aria-labelledby="similar-blogs-heading" className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
                <p className="text-xs uppercase tracking-[0.28em] text-blue-600 dark:text-blue-300 mb-3">Keep exploring</p>
                <h2 id="similar-blogs-heading" className="font-heading text-2xl font-bold mb-4 text-slate-900 dark:text-white">Similar blogs</h2>
                <p className="text-slate-600 dark:text-slate-300 mb-6">Explore more practical advice and ideas for building confidence in maths.</p>
                <div className="space-y-5">
                  {similarBlogs.map(similarBlog => (
                    <article key={similarBlog.slug}>
                      <a
                        href={`/blogs/${similarBlog.slug}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-heading font-semibold text-blue-600 dark:text-blue-400 underline underline-offset-4 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                      >
                        {similarBlog.title}
                      </a>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{similarBlog.excerpt}</p>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <p className="text-xs uppercase tracking-[0.28em] text-blue-600 dark:text-blue-300 mb-3">Need targeted support?</p>
              <h2 className="font-heading text-xl font-semibold text-slate-900 dark:text-white mb-4">Book a free guidance session</h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">Speak with a tutor who can help build your revision plan and identify the most productive study topics.</p>
              <button onClick={() => navigate('/#assessmentForm')} className="btn-primary w-full">Book Free Demo</button>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <p className="text-xs uppercase tracking-[0.28em] text-slate-500 dark:text-slate-400 mb-3">Quick tips</p>
              <ul className="space-y-3 text-slate-600 dark:text-slate-300">
                <li>✓ Review one subject per session.</li>
                <li>✓ Keep revision notes short and visual.</li>
                <li>✓ Practice exam-style questions weekly.</li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
      <Chatbot />
    </>
  )
}
