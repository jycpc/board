import type { BoardMember, Team } from './types'

// https://github.com/silverfoxxxy/silverfoxxxy.github.io/blob/main/converter.js
function combinedScore(member: BoardMember, field: 'rating' | 'maxRating') {
  const cf = member.codeforces?.[field]
  const at = member.atcoder?.[field]
  const hasCF = cf != null && Number.isFinite(cf) && cf > 0
  const hasAT = at != null && Number.isFinite(at) && at > 0
  const count = Number(hasCF) + Number(hasAT)
  if (!count) return null

  const cfScore = hasCF ? cf * 5155 : 0
  const atScore = hasAT ? (at + 940) * 3900 : 0
  return (cfScore + atScore) * (2 / count)
}

export function compareMembers(a: BoardMember, b: BoardMember) {
  const currentDifference = (combinedScore(b, 'rating') ?? -1) - (combinedScore(a, 'rating') ?? -1)
  if (currentDifference) return currentDifference

  const highestDifference = (combinedScore(b, 'maxRating') ?? -1) - (combinedScore(a, 'maxRating') ?? -1)
  if (highestDifference) return highestDifference

  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
}

function averageTeamScore(team: Team, field: 'rating' | 'maxRating') {
  if (!team.members.length) return null

  const total = team.members.reduce((sum, member) => sum + (combinedScore(member, field) ?? 0), 0)
  return total / team.members.length
}

export function compareTeams(a: Team, b: Team) {
  const currentDifference = (averageTeamScore(b, 'rating') ?? -1) - (averageTeamScore(a, 'rating') ?? -1)
  if (currentDifference) return currentDifference

  const highestDifference = (averageTeamScore(b, 'maxRating') ?? -1) - (averageTeamScore(a, 'maxRating') ?? -1)
  if (highestDifference) return highestDifference

  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
}
