export type Testimonial = {
  id: string
  name: string
  location: string | null
  tourName: string | null
  rating: number | null
  travelDate: string | null
  photoUrl: string | null
  // Sanitized HTML (the API cleans it on save).
  body: string
  isPublished: boolean
  isFeatured: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type TestimonialInput = Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt' | 'sortOrder'>

// "March 2026" from "2026-03-14"; null when there is no date.
export function formatTravelDate(date: string | null): string | null {
  if (!date) return null
  const [year, month] = date.split('-').map(Number)
  if (!year || !month) return null
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}
