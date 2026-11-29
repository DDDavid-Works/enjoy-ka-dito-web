'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { testimonialsApi } from '@/lib/api'
import { cleanRichText, isBlankHtml } from '@/lib/richText'
import RichTextField from '@/components/RichTextField'
import ImageUploadField from '../packages/ImageUploadField'
import type { TestimonialInput } from '@/types/testimonial'
import styles from './TestimonialForm.module.css'

type FormState = Omit<TestimonialInput, 'location' | 'tourName' | 'travelDate' | 'photoUrl'> & {
  location: string
  tourName: string
  travelDate: string
  photoUrl: string
}

const EMPTY: FormState = {
  name: '',
  location: '',
  tourName: '',
  rating: 5,
  travelDate: '',
  photoUrl: '',
  body: '',
  isPublished: false,
  isFeatured: false,
}

export default function TestimonialForm() {
  const { id } = useParams<{ id?: string }>()
  const isEditing = Boolean(id)
  const router = useRouter()

  const [form, setForm] = useState<FormState>(EMPTY)
  const [loading, setLoading] = useState(isEditing)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (!isEditing || !id) return
    testimonialsApi
      .get(id)
      .then((t) =>
        setForm({
          name: t.name,
          location: t.location ?? '',
          tourName: t.tourName ?? '',
          rating: t.rating,
          travelDate: t.travelDate ?? '',
          photoUrl: t.photoUrl ?? '',
          body: t.body,
          isPublished: t.isPublished,
          isFeatured: t.isFeatured,
        }),
      )
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load the testimonial.'))
      .finally(() => setLoading(false))
  }, [id, isEditing])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setSuccess(null)
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    const body = cleanRichText(form.body)
    if (isBlankHtml(body) && !body.includes('<img')) {
      setError('Write the testimonial text before saving.')
      return
    }

    const data: TestimonialInput = {
      ...form,
      name: form.name.trim(),
      location: form.location.trim() || null,
      tourName: form.tourName.trim() || null,
      travelDate: form.travelDate || null,
      photoUrl: form.photoUrl || null,
      body,
    }

    setSubmitting(true)
    try {
      if (isEditing && id) {
        const saved = await testimonialsApi.update(id, data)
        // Show what the server kept (it removes formatting the site doesn't allow).
        setForm((prev) => ({ ...prev, body: saved.body }))
        setSuccess('Testimonial saved.')
      } else {
        await testimonialsApi.create(data)
        router.push('/admin/testimonials')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save the testimonial.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return null

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <img src="/images/logo-square.png" alt="Enjoy Ka Dito" className={styles.logo} />
      </header>

      <main className={styles.content}>
        <Link href="/admin/testimonials" className={styles.backLink}>
          ← Back to Testimonials
        </Link>

        <h1 className={styles.title}>{isEditing ? 'Edit Testimonial' : 'New Testimonial'}</h1>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="t-name">Client Name</label>
              <input
                id="t-name"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Maria S."
                maxLength={200}
                required
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="t-location">From (optional)</label>
              <input
                id="t-location"
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="e.g. Quezon City"
                maxLength={200}
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="t-tour">Tour or Service (optional)</label>
              <input
                id="t-tour"
                value={form.tourName}
                onChange={(e) => updateField('tourName', e.target.value)}
                placeholder="e.g. Boracay 4D3N Family Tour"
                maxLength={200}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="t-date">Travel Date (optional)</label>
              <input
                id="t-date"
                type="date"
                value={form.travelDate}
                onChange={(e) => updateField('travelDate', e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label id="t-rating">Rating</label>
            <div className={styles.starPicker} role="radiogroup" aria-labelledby="t-rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={form.rating === n}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  className={form.rating && n <= form.rating ? styles.on : ''}
                  onClick={() => updateField('rating', n)}
                >
                  ★
                </button>
              ))}
              {form.rating ? (
                <button type="button" className={styles.clear} onClick={() => updateField('rating', null)}>
                  No rating
                </button>
              ) : (
                <span className={styles.hint}>No rating</span>
              )}
            </div>
          </div>

          <ImageUploadField
            label="Client Photo (optional)"
            value={form.photoUrl}
            onChange={(url) => updateField('photoUrl', url)}
            itemName="testimonial"
          />

          <div className={styles.field}>
            <label id="t-body">Testimonial</label>
            <RichTextField
              rich
              ariaLabel="Testimonial"
              value={form.body}
              onChange={(html) => updateField('body', html)}
              placeholder="What the client said about their trip…"
            />
            <span className={styles.hint}>
              Use “+ Photo” to add trip photos inside the text. You can also paste or drop photos in.
            </span>
          </div>

          <div className={styles.checks}>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => updateField('isPublished', e.target.checked)}
              />
              Published (shown on the website)
            </label>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => updateField('isFeatured', e.target.checked)}
              />
              Feature on the home page
            </label>
          </div>

          {error && <p className={styles.error}>{error}</p>}
          {success && (
            <p className={styles.success} role="status">
              {success}
            </p>
          )}

          <div className={styles.actions}>
            <button type="submit" className={styles.submit} disabled={submitting}>
              {submitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Testimonial'}
            </button>
            <button type="button" className={styles.cancel} onClick={() => router.push('/admin/testimonials')}>
              Cancel
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
