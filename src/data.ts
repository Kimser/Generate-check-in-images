import copies from '../text.json'

const posterMap = import.meta.glob('../images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const avatarMap = import.meta.glob('../public/avatars/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export const texts: string[] = copies

export const DEFAULT_NICKNAME = 'Smile'

export const posters = Object.entries(posterMap)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({
    id: path.split('/').pop() ?? path,
    url,
  }))

export const avatars = Object.entries(avatarMap)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({
    id: path.split('/').pop() ?? path,
    url,
  }))

export function pickLikes(pool: string[], count = 5): string[] {
  const bag = [...pool]
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = bag[i]
    bag[i] = bag[j]
    bag[j] = current
  }
  return bag.slice(0, Math.min(count, bag.length))
}

export function formatMomentTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${hours}:${minutes}`
}

export function fileStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
}
