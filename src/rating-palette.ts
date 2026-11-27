type RatingPlatform = 'codeforces' | 'atcoder'
type RatingColor = 'unrated' | 'gray' | 'brown' | 'green' | 'cyan' | 'blue' | 'violet' | 'yellow' | 'orange' | 'red'

interface RatingTier {
  min: number
  label?: string
  color: RatingColor
}

const ratingPalettes: Record<RatingPlatform, readonly RatingTier[]> = {
  codeforces: [
    { min: 0, label: 'Newbie', color: 'gray' },
    { min: 1200, label: 'Pupil', color: 'green' },
    { min: 1400, label: 'Specialist', color: 'cyan' },
    { min: 1600, label: 'Expert', color: 'blue' },
    { min: 1900, label: 'Candidate Master', color: 'violet' },
    { min: 2100, label: 'Master', color: 'orange' },
    { min: 2300, label: 'International Master', color: 'orange' },
    { min: 2400, label: 'Grandmaster', color: 'red' },
    { min: 2600, label: 'International Grandmaster', color: 'red' },
    { min: 3000, label: 'Legendary Grandmaster', color: 'red' },
  ],
  atcoder: [
    { min: 0, color: 'gray' },
    { min: 400, color: 'brown' },
    { min: 800, color: 'green' },
    { min: 1200, color: 'cyan' },
    { min: 1600, color: 'blue' },
    { min: 2000, color: 'yellow' },
    { min: 2400, color: 'orange' },
    { min: 2800, color: 'red' },
  ],
}

const unratedTier: RatingTier = { min: 0, color: 'unrated' }

// https://magurofly.blogspot.com/2020/10/atcodertourist.html
const atcoderGradings = [
  ...[1, 2, 3, 5, 8, 13, 20, 33, 54, 90, 147, 243, 400, 600, 800, 1000, 1200, 1400, 1600, 1800]
    .map((min, index) => ({ min, label: `${20 - index} Kyu` })),
  ...Array.from({ length: 10 }, (_, index) => ({ min: 2000 + index * 200, label: `${index + 1} Dan` })),
  { min: 4000, label: 'Legend' },
  { min: 4200, label: 'King' },
]

export function atcoderGrade(highestRating: number | null | undefined) {
  if (highestRating == null || !Number.isFinite(highestRating) || highestRating <= 0) return 'Unrated'
  for (let index = atcoderGradings.length - 1; index >= 0; index -= 1) {
    const grading = atcoderGradings[index]
    if (grading && highestRating >= grading.min) return grading.label
  }
  return 'Unrated'
}

export function ratingTier(platform: RatingPlatform, rating: number | null | undefined): RatingTier {
  if (rating == null || !Number.isFinite(rating) || rating <= 0) return unratedTier
  const tiers = ratingPalettes[platform]
  for (let index = tiers.length - 1; index >= 0; index -= 1) {
    const tier = tiers[index]
    if (tier && rating >= tier.min) return tier
  }
  return unratedTier
}

export function ratingClass(platform: RatingPlatform, rating: number | null | undefined) {
  return `rating-${ratingTier(platform, rating).color}`
}
