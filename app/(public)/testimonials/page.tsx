import type { Metadata } from 'next'
import Link from 'next/link'
import JsonLd, { breadcrumb } from '@/components/JsonLd'
import CoverImage from '@/components/CoverImage'
import TestimonialCard from '@/components/TestimonialCard'
import { getTestimonials } from '@/lib/testimonials'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import type { Testimonial } from '@/types/testimonial'
import styles from './page.module.css'

export const metadata: Metadata = {
  title: 'Testimonials and Reviews from Our Travelers',
  description:
    'Read what families, teams and travelers say about their Philippine and international trips planned by Enjoy Ka Dito. Plan your own trip with a free quote.',
  alternates: { canonical: '/testimonials' },
}

function plainText(html: string, max = 600) {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

// Individual reviews only. No aggregateRating: Google ignores star ratings a business publishes about itself.
function reviewsLd(items: Testimonial[]) {
  return items.map((item) => ({
    '@type': 'Review',
    author: { '@type': 'Person', name: item.name },
    reviewBody: plainText(item.body),
    itemReviewed: { '@type': 'TravelAgency', name: SITE_NAME, url: SITE_URL },
    ...(item.rating ? { reviewRating: { '@type': 'Rating', ratingValue: item.rating, bestRating: 5, worstRating: 1 } } : {}),
    datePublished: item.createdAt.slice(0, 10),
  }))
}

export default async function TestimonialsPage() {
  const testimonials = await getTestimonials()

  return (
    <main>
      <JsonLd data={[breadcrumb('Testimonials', '/testimonials'), ...reviewsLd(testimonials)]} />
      <section className={styles.hero}>
        <CoverImage
          src="/images/family-senior-tours.jpg"
          alt="A family enjoying a guided tour"
          sizes="100vw"
          preload
          behind
        />
        <div className={styles.heroContent}>
          <h1 className={styles.title}>
            <span className="h1-eyebrow">Testimonials &amp; Reviews</span>
            Stories from the people we&rsquo;ve travelled with.
          </h1>
          <p className={styles.subtext}>Families, teams and friends share how their trips with Enjoy Ka Dito went.</p>
        </div>
      </section>

      <section className={styles.list}>
        {testimonials.length > 0 ? (
          <div className={styles.columns}>
            {testimonials.map((testimonial) => (
              <TestimonialCard key={testimonial.id} testimonial={testimonial} />
            ))}
          </div>
        ) : (
          <p className={styles.empty}>Our travelers&rsquo; stories are coming soon.</p>
        )}
      </section>

      <section className={styles.closing}>
        <h2 className={styles.closingTitle}>Ready to make your own memories?</h2>
        <Link href="/request-a-quote" className={styles.cta}>
          Request a quote
        </Link>
      </section>
    </main>
  )
}
