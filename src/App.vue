<script setup lang="ts">
import { computed, onMounted, ref, watchPostEffect } from 'vue'
import type { BoardData } from './types'
import { atcoderGrade, ratingClass, ratingTier } from './rating-palette'
import { compareMembers, compareTeams } from './ranking'
import codeforcesLogo from './assets/codeforces.svg'
import atcoderLogo from './assets/atcoder.svg'

const board = ref<BoardData | null>(null)
const loadError = ref('')
const activeGrade = ref('')
const gradeTrack = ref<HTMLElement | null>(null)
const panelHeight = ref<number>()
const activeTabIndex = computed(() => Math.max(
  0,
  board.value?.grades.findIndex((grade) => grade.grade === activeGrade.value) ?? 0,
))

onMounted(async () => {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}data/ratings.json`, { cache: 'no-store' })
    if (!response.ok) throw new Error('Could not load the rating data.')
    const snapshot = await response.json() as BoardData
    board.value = snapshot
    activeGrade.value = snapshot.grades[0]?.grade ?? ''
  } catch {
    loadError.value = 'Could not load the rating data. Please try again.'
  }
})

const grades = computed(() => board.value?.grades.map((grade) => ({
  ...grade,
  teams: [...grade.teams].sort(compareTeams).map((team) => ({
    ...team,
    members: [...team.members].sort(compareMembers),
  })),
})) ?? [])

watchPostEffect((onCleanup) => {
  const panel = gradeTrack.value?.children[activeTabIndex.value]
  if (!panel) return
  const observer = new ResizeObserver(() => {
    panelHeight.value = panel.getBoundingClientRect().height
  })
  observer.observe(panel)
  onCleanup(() => observer.disconnect())
})

function selectGrade(grade: string) {
  if (grade === activeGrade.value) return
  const nextIndex = board.value?.grades.findIndex((item) => item.grade === grade) ?? -1
  if (nextIndex < 0) return
  activeGrade.value = grade
  document.getElementById(`grade-tab-${grade}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

let swipeStart: { id: number; x: number; y: number } | null = null
let swipeMoved = false

function startSwipe(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY }
  swipeMoved = false
}

function moveSwipe(event: PointerEvent) {
  if (!swipeStart || swipeStart.id !== event.pointerId) return
  if (!event.buttons) {
    swipeStart = null
    return
  }
  const x = Math.abs(event.clientX - swipeStart.x)
  const y = Math.abs(event.clientY - swipeStart.y)
  if (y > x && y > 10) {
    swipeStart = null
    return
  }
  if (x < 10 || x <= y) return
  swipeMoved = true
  const panel = event.currentTarget as HTMLElement
  panel.setPointerCapture(event.pointerId)
  event.preventDefault()
}

function endSwipe(event: PointerEvent) {
  if (!swipeStart || swipeStart.id !== event.pointerId) return
  const x = event.clientX - swipeStart.x
  const y = event.clientY - swipeStart.y
  swipeStart = null
  if (event.type === 'pointercancel' || Math.abs(x) < 48 || Math.abs(x) <= Math.abs(y)) return
  const grade = board.value?.grades[activeTabIndex.value + (x < 0 ? 1 : -1)]?.grade
  if (grade) selectGrade(grade)
}

function handleSwipeClick(event: MouseEvent) {
  if (!swipeMoved || event.detail === 0) return
  swipeMoved = false
  event.preventDefault()
  event.stopPropagation()
}

let wheelDistance = 0
let lastWheelTime = 0
let wheelSwitched = false

function handleWheel(event: WheelEvent) {
  const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0)
  if (event.ctrlKey || !delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) return
  event.preventDefault()
  if (event.timeStamp - lastWheelTime > 200) {
    wheelDistance = 0
    wheelSwitched = false
  }
  lastWheelTime = event.timeStamp
  if (wheelSwitched) return
  wheelDistance += delta * (event.deltaMode === 1 ? 16 : 1)
  if (Math.abs(wheelDistance) < 48) return
  wheelSwitched = true
  const grade = board.value?.grades[activeTabIndex.value + Math.sign(wheelDistance)]?.grade
  if (grade) selectGrade(grade)
}

function handleTabKey(event: KeyboardEvent, index: number) {
  const grades = board.value?.grades ?? []
  if (!grades.length) return
  let nextIndex = index
  switch (event.key) {
    case 'ArrowRight': nextIndex = (index + 1) % grades.length; break
    case 'ArrowLeft': nextIndex = (index - 1 + grades.length) % grades.length; break
    case 'Home': nextIndex = 0; break
    case 'End': nextIndex = grades.length - 1; break
    default: return
  }
  const nextGrade = grades[nextIndex]?.grade
  if (!nextGrade) return
  event.preventDefault()
  selectGrade(nextGrade)
  document.getElementById(`grade-tab-${nextGrade}`)?.focus()
}

const updatedLabel = computed(() => {
  if (!board.value) return ''
  return new Intl.DateTimeFormat('en', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date(board.value.generatedAt))
})
</script>

<template>
  <main class="rating-board">
    <header class="board-header">
      <h1>Rating Board</h1>
      <time v-if="board" class="board-caption" :datetime="board.generatedAt">Updated {{ updatedLabel }}</time>
    </header>

    <p v-if="loadError" class="board-message" role="alert">{{ loadError }}</p>
    <p v-else-if="!board" class="board-message" role="status">Loading ratings…</p>

    <template v-else-if="board.grades.length">
      <div class="grade-tabs-viewport">
        <div class="grade-tabs" role="tablist" aria-label="Grade" :style="{ '--active-tab': activeTabIndex, '--tab-count': board.grades.length }">
          <button
            v-for="(grade, index) in board.grades"
            :id="`grade-tab-${grade.grade}`"
            :key="grade.grade"
            type="button"
            role="tab"
            :aria-selected="activeGrade === grade.grade"
            :aria-controls="`grade-panel-${grade.grade}`"
            :tabindex="activeGrade === grade.grade ? 0 : -1"
            @click="selectGrade(grade.grade)"
            @keydown="handleTabKey($event, index)"
          >{{ grade.grade }}</button>
        </div>
      </div>

      <div
        class="grade-panels"
        :style="{ height: panelHeight == null ? undefined : `${panelHeight}px` }"
        @pointerdown="startSwipe"
        @pointermove="moveSwipe"
        @pointerup="endSwipe"
        @pointercancel="endSwipe"
        @click.capture="handleSwipeClick"
        @dragstart.prevent
        @wheel="handleWheel"
      >
        <div ref="gradeTrack" class="grade-track" :style="{ '--active-tab': activeTabIndex }">
          <section
            v-for="(grade, gradeIndex) in grades"
            :id="`grade-panel-${grade.grade}`"
            :key="grade.grade"
            class="grade-panel"
            role="tabpanel"
            :aria-labelledby="`grade-tab-${grade.grade}`"
            :aria-hidden="gradeIndex !== activeTabIndex"
            :inert="gradeIndex !== activeTabIndex"
          >
            <p v-if="!grade.teams.length" class="board-message">No teams in this grade.</p>
            <fieldset v-for="team in grade.teams" :key="team.name" class="team-card">
              <legend class="team-title">
                <h2>{{ team.name }}</h2>
              </legend>
              <ul class="member-list">
                <li v-if="!team.members.length" class="empty-team">No members yet.</li>
                <li v-for="(member, index) in team.members" :key="member.name" class="member-row">
                  <span class="member-rank" :data-rank="index + 1" :aria-label="`Rank ${index + 1}`">#{{ index + 1 }}</span>
                  <strong v-if="member.captain" class="member-name member-name-captain">{{ member.name }}</strong>
                  <span v-else class="member-name">{{ member.name }}</span>
                  <div class="member-accounts">
                    <a
                      v-if="member.cfHandle"
                      class="account-link"
                      :class="ratingClass('codeforces', member.codeforces?.rating)"
                      :href="`https://codeforces.com/profile/${encodeURIComponent(member.cfHandle)}`"
                      :title="member.cfHandle"
                      :aria-label="`${member.name} · Codeforces · ${member.cfHandle} · ${(member.codeforces?.rating ?? 0) > 0 ? `${ratingTier('codeforces', member.codeforces?.rating).label} · ${member.codeforces?.rating} (max. ${member.codeforces?.maxRating})` : 'Unrated'}`"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <img class="platform-logo" :src="codeforcesLogo" alt="" aria-hidden="true" />
                      <template v-if="(member.codeforces?.rating ?? 0) > 0">
                        <span class="account-rating">
                          <span class="rating-value">{{ member.codeforces?.rating }}</span>
                          <span class="rating-max-label">
                            (max. <span class="rating-value" :class="ratingClass('codeforces', member.codeforces?.maxRating)">{{ member.codeforces?.maxRating }}</span>)
                          </span>
                        </span>
                        <span class="account-grade">{{ ratingTier('codeforces', member.codeforces?.rating).label }}</span>
                      </template>
                      <span v-else class="account-unrated">Unrated</span>
                    </a>
                    <a
                      v-if="member.atHandle"
                      class="account-link"
                      :class="ratingClass('atcoder', member.atcoder?.rating)"
                      :href="`https://atcoder.jp/users/${encodeURIComponent(member.atHandle)}`"
                      :title="member.atHandle"
                      :aria-label="`${member.name} · AtCoder · ${member.atHandle} · ${(member.atcoder?.rating ?? 0) > 0 ? `${atcoderGrade(member.atcoder?.maxRating)} · ${member.atcoder?.rating} (max. ${member.atcoder?.maxRating})` : 'Unrated'}`"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <img class="platform-logo atcoder-logo" :src="atcoderLogo" alt="" aria-hidden="true" />
                      <template v-if="(member.atcoder?.rating ?? 0) > 0">
                        <span class="account-rating">
                          <span class="rating-value">{{ member.atcoder?.rating }}</span>
                          <span class="rating-max-label">
                            (max. <span class="rating-value" :class="ratingClass('atcoder', member.atcoder?.maxRating)">{{ member.atcoder?.maxRating }}</span>)
                          </span>
                        </span>
                        <span class="account-grade" :class="ratingClass('atcoder', member.atcoder?.maxRating)">{{ atcoderGrade(member.atcoder?.maxRating) }}</span>
                      </template>
                      <span v-else class="account-unrated">Unrated</span>
                    </a>
                  </div>
                </li>
              </ul>
            </fieldset>
          </section>
        </div>
      </div>
    </template>
    <p v-else class="board-message">No grades yet.</p>
  </main>
</template>
