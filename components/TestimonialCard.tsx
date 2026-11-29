import Image from 'next/image'
import { canOptimize } from '@/lib/images'
import { formatTravelDate, type Testimonial } from '@/types/testimonial'
import styles from './TestimonialCard.module.css'

type Props = {
  testimonial: Testimonial
  // Short version for the home page: clamped text, no inline photos.
  compact?: boolean
  headingLevel?: 'h2' | 'h3'
}

// One testimonial. `body` must already be sanitized (lib/testimonials.ts does it).
export default function TestimonialCard({ testimonial, compact = false, headingLevel = 'h2' }: Props) {
  const { name, location, tourName, rating, travelDate, photoUrl, body } = testimonial
  const Heading = headingLevel
  const details = [tourName, formatTravelDate(travelDate)].filter(Boolean).join(' · ')

  return (
    <article className={`${styles.card} ${compact ? styles.compact : ''}`}>
      {photoUrl && (
        <div className={styles.photo}>
          <Image
            src={photoUrl}
            alt={`${name}${tourName ? ` on ${tourName}` : ''}`}
            fill
            sizes={compact ? '(max-width: 900px) 100vw, 400px' : '(max-width: 900px) 100vw, 560px'}
            unoptimized={!canOptimize(photoUrl)}
            style={{ objectFit: 'cover' }}
          />
        </div>
      )}
      <div className={styles.inner}>
        <header className={styles.author}>
          <Heading className={styles.name}>{name}</Heading>
          {location && <p className={styles.meta}>{location}</p>}
          {details && <p className={styles.meta}>{details}</p>}
        </header>
        {rating ? (
          <p className={styles.stars} role="img" aria-label={`Rated ${rating} out of 5`}>
            {'★'.repeat(rating)}
            <span className={styles.starsOff}>{'★'.repeat(5 - rating)}</span>
          </p>
        ) : null}
        <div className={styles.body} dangerouslySetInnerHTML={{ __html: body }} />
      </div>
    </article>
  )
}
