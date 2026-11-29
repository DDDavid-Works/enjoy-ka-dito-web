'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { testimonialsApi } from '@/lib/api'
import { formatTravelDate, type Testimonial } from '@/types/testimonial'
import styles from './TestimonialsList.module.css'

export default function TestimonialsList() {
  const [items, setItems] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    testimonialsApi
      .list()
      .then((data) => {
        if (!cancelled) setItems(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load testimonials.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const previous = items
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    setItems(next)
    setBusy(true)
    setError(null)
    try {
      await testimonialsApi.reorder(next.map((t) => t.id))
    } catch (err) {
      setItems(previous)
      setError(err instanceof Error ? err.message : 'Failed to save the new order.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleFeatured(item: Testimonial) {
    setError(null)
    try {
      const saved = await testimonialsApi.update(item.id, { isFeatured: !item.isFeatured })
      setItems((prev) => prev.map((t) => (t.id === saved.id ? saved : t)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update the testimonial.')
    }
  }

  async function handleDelete(item: Testimonial) {
    if (!confirm(`Delete the testimonial from "${item.name}"? This can't be undone.`)) return
    try {
      await testimonialsApi.remove(item.id)
      setItems((prev) => prev.filter((t) => t.id !== item.id))
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete the testimonial.')
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <img src="/images/logo-square.png" alt="Enjoy Ka Dito" className={styles.logo} />
      </header>

      <main className={styles.content}>
        <Link href="/admin" className={styles.backLink}>
          ← Back to Dashboard
        </Link>

        <div className={styles.header}>
          <h1 className={styles.title}>Testimonials</h1>
          <button type="button" className={styles.newButton} onClick={() => router.push('/admin/testimonials/new')}>
            + New Testimonial
          </button>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        {!loading && items.length === 0 && !error && (
          <p className={styles.empty}>No testimonials yet. Add the first one from a happy client.</p>
        )}

        {items.length > 0 && (
          <>
            <p className={styles.note}>
              The website shows published testimonials in this order. Starred ones also appear on the home page.
            </p>
            <table className={styles.table}>
              <colgroup>
                <col style={{ width: '9%' }} />
                <col style={{ width: '64px' }} />
                <col style={{ width: '27%' }} />
                <col style={{ width: '14%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '15%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Order</th>
                  <th></th>
                  <th>Name</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Home page</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const details = [item.tourName, formatTravelDate(item.travelDate)].filter(Boolean).join(' · ')
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className={styles.moveButtons}>
                          <button
                            type="button"
                            aria-label={`Move ${item.name} up`}
                            disabled={busy || index === 0}
                            onClick={() => move(index, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${item.name} down`}
                            disabled={busy || index === items.length - 1}
                            onClick={() => move(index, 1)}
                          >
                            ↓
                          </button>
                        </div>
                      </td>
                      <td>
                        {item.photoUrl ? (
                          <img src={item.photoUrl} alt="" className={styles.thumb} />
                        ) : (
                          <span className={styles.thumb} />
                        )}
                      </td>
                      <td>
                        {item.name}
                        {item.location && <span className={styles.sub}>{item.location}</span>}
                        {details && <span className={styles.sub}>{details}</span>}
                      </td>
                      <td>
                        {item.rating ? (
                          <span className={styles.stars} aria-label={`${item.rating} out of 5 stars`}>
                            {'★'.repeat(item.rating)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <span className={`${styles.badge} ${item.isPublished ? styles.published : styles.draft}`}>
                          {item.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.featureToggle}
                          aria-pressed={item.isFeatured}
                          title={item.isFeatured ? 'Shown on the home page (click to remove)' : 'Show on the home page'}
                          onClick={() => toggleFeatured(item)}
                        >
                          ★
                        </button>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <button type="button" onClick={() => router.push(`/admin/testimonials/${item.id}/edit`)}>
                            Edit
                          </button>
                          <button type="button" className={styles.delete} onClick={() => handleDelete(item)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </>
        )}
      </main>
    </div>
  )
}
