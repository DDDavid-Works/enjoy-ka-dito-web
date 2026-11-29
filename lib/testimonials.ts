import { cacheLife, cacheTag } from 'next/cache'
import sanitizeHtml from 'sanitize-html'
import { FAILURE_LIFE } from './cache'
import type { Testimonial } from '@/types/testimonial'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'

// The API already cleans the HTML on save; this second pass protects the page from anything written to the
// database another way. It matches the API's allowlist (api/src/testimonials/sanitize-body.ts).
function cleanBody(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'em', 'u', 's', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'a', 'img'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'loading', 'decoding'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => frame.tag === 'img' && !/\/media\/[0-9a-f-]{36}$/i.test(frame.attribs.src ?? ''),
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer nofollow' }),
      // Testimonial headings sit under the card's own heading (the client's name, an h2/h3).
      h2: 'h3',
      h3: 'h4',
      // Inline photos load lazily; they are below the fold on most screens.
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy', decoding: 'async' } }),
    },
  })
}

// Published testimonials only (server fetches are anonymous). Refreshed by the API webhook (tag "testimonials").
export async function getTestimonials(options: { featured?: boolean } = {}): Promise<Testimonial[]> {
  'use cache'
  cacheTag('testimonials')
  cacheLife('minutes')

  try {
    const response = await fetch(`${API_URL}/testimonials${options.featured ? '?featured=true' : ''}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const items: Testimonial[] = await response.json()
    return items.map((item) => ({ ...item, body: cleanBody(item.body) }))
  } catch {
    // An API outage shouldn't be cached as "no testimonials": retry soon.
    cacheLife(FAILURE_LIFE)
    return []
  }
}
