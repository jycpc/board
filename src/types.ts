export interface PlatformRating {
  rating: number
  maxRating: number
}

export interface BoardMember {
  name: string
  cfHandle: string
  atHandle: string
  captain?: boolean
  codeforces: PlatformRating | null
  atcoder: PlatformRating | null
}

export interface Team {
  name: string
  members: BoardMember[]
}

export interface GradeGroup {
  grade: string
  teams: Team[]
}

export interface BoardData {
  generatedAt: string
  grades: GradeGroup[]
}
