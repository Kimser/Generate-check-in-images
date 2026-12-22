import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { MomentCard } from './MomentCard'
import { avatars, DEFAULT_NICKNAME, fileStamp, pickLikes, posters, texts } from './data'

const STAGE_WIDTH = 390
const PROFILE_KEY = 'checkin-profile'
const avatarUrls = avatars.map((item) => item.url)

export function App() {
  const wide = useWide()
  const [profile] = useState(readProfile)
  const [textIndex, setTextIndex] = useState(() => randomIndex(texts.length))
  const [posterIndex, setPosterIndex] = useState(() => randomIndex(posters.length))
  const [nickname, setNickname] = useState(profile.nickname)
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl)
  const [customAvatar, setCustomAvatar] = useState<string | null>(profile.customAvatar)
  const [likes, setLikes] = useState(() =>
    pickLikes(avatarUrls.filter((url) => url !== (profile.customAvatar ?? profile.avatarUrl))),
  )
  const [now, setNow] = useState(() => new Date())
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const [saveUrl, setSaveUrl] = useState<string | null>(null)
  const filmRef = useRef<HTMLDivElement>(null)

  const text = texts[textIndex] ?? ''
  const poster = posters[posterIndex]
  const publisherAvatar = customAvatar ?? avatarUrl
  const shownName = nickname.trim() || DEFAULT_NICKNAME

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    writeProfile({
      nickname,
      avatarId: avatars.find((item) => item.url === avatarUrl)?.id ?? '',
      custom: customAvatar?.startsWith('data:') ? customAvatar : undefined,
    })
  }, [nickname, avatarUrl, customAvatar])

  const filmReady = useRef(false)
  useEffect(() => {
    const selected = filmRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    selected?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: filmReady.current ? 'smooth' : 'auto' })
    filmReady.current = true
  }, [posterIndex])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('modern-screenshot')
    }, 2500)
    return () => window.clearTimeout(timer)
  }, [])

  function likePool() {
    return avatarUrls.filter((url) => url !== publisherAvatar)
  }

  function shuffleLikes() {
    setLikes(pickLikes(likePool()))
  }

  function chooseAvatar(url: string) {
    if (customAvatar) URL.revokeObjectURL(customAvatar)
    setCustomAvatar(null)
    setAvatarUrl(url)
    setLikes(pickLikes(avatarUrls.filter((item) => item !== url)))
  }

  async function uploadAvatar(file: File | undefined) {
    if (!file) return
    try {
      const url = await fileToAvatar(file)
      setCustomAvatar(url)
    } catch {
      setError('头像保存失败，请换一张图')
    }
  }

  function stepText(delta: number) {
    if (texts.length === 0) return
    setTextIndex((current) => (current + delta + texts.length) % texts.length)
  }

  async function exportImage() {
    if (!poster || exporting) return
    setError('')
    setExporting(true)
    const stamp = new Date()
    flushSync(() => setNow(stamp))

    const host = document.createElement('div')
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText =
      'position:fixed;left:0;top:0;width:390px;transform:translate3d(-100%,0,0);pointer-events:none;'
    document.body.appendChild(host)
    const root = createRoot(host)

    try {
      flushSync(() => {
        root.render(
          <MomentCard
            text={text}
            posterUrl={poster.url}
            nickname={shownName}
            avatarUrl={publisherAvatar}
            time={stamp}
            likes={likes}
          />,
        )
      })
      const node = host.querySelector('.moment')
      if (!(node instanceof HTMLElement)) throw new Error('缺少详情卡片')
      await waitForImages(node)
      const { domToBlob } = await import('modern-screenshot')
      const blob = await domToBlob(node, {
        scale: 3,
        backgroundColor: '#ffffff',
      })
      await savePng(blob, `moment-${fileStamp(stamp)}.png`, (url) => {
        setSaveUrl((current) => {
          if (current) URL.revokeObjectURL(current)
          return url
        })
      })
    } catch {
      setError('导出失败，请再试一次')
    } finally {
      root.unmount()
      host.remove()
      setExporting(false)
    }
  }

  function closeSaveSheet() {
    setSaveUrl((current) => {
      if (current) URL.revokeObjectURL(current)
      return null
    })
  }

  const card = poster ? (
    <MomentCard
      text={text}
      posterUrl={poster.url}
      nickname={shownName}
      avatarUrl={publisherAvatar}
      time={now}
      likes={likes}
    />
  ) : (
    <p className="empty">把海报放进 images 文件夹后重新构建。</p>
  )

  const identity = (
    <IdentityEditor
      nickname={nickname}
      onNickname={setNickname}
      avatars={avatarUrls}
      selected={publisherAvatar}
      custom={Boolean(customAvatar)}
      onChoose={chooseAvatar}
      onUpload={uploadAvatar}
    />
  )

  return (
    <div className="app">
      {wide ? null : (
      <section className="top" aria-label="选择素材">
        {identity}
        <div className="film" ref={filmRef} role="listbox" aria-label="海报">
          {posters.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className="thumb"
              role="option"
              aria-selected={index === posterIndex}
              aria-pressed={index === posterIndex}
              aria-label={`海报 ${index + 1}`}
              onClick={() => setPosterIndex(index)}
            >
              <img
                src={item.thumb}
                alt=""
                decoding="async"
                loading={index === posterIndex ? 'eager' : 'lazy'}
                fetchPriority={index === posterIndex ? 'auto' : 'low'}
              />
            </button>
          ))}
        </div>
        <div className="stepper">
          <button type="button" onClick={() => stepText(-1)} disabled={texts.length < 2}>
            上一条
          </button>
          <span>
            文案 {texts.length === 0 ? 0 : textIndex + 1}/{texts.length}
          </span>
          <button type="button" onClick={() => stepText(1)} disabled={texts.length < 2}>
            下一条
          </button>
        </div>
      </section>
      )}

      {wide ? (
      <aside className="panel">
        <div className="panel-body">
          <h2>发布者</h2>
          {identity}
          <h2>文案</h2>
          <ul className="copy-list">
            {texts.map((item, index) => (
              <li key={item}>
                <button
                  type="button"
                  className="copy"
                  aria-pressed={index === textIndex}
                  onClick={() => setTextIndex(index)}
                >
                  <span className="copy-index">{index + 1}</span>
                  <span className="copy-body">{item}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <Dock exporting={exporting} error={error} onShuffle={shuffleLikes} onExport={exportImage} />
      </aside>
      ) : null}

      <main className="stage">
        <ScaledPreview>{card}</ScaledPreview>
      </main>

      {wide ? (
      <aside className="library">
        <h2>海报</h2>
        <div className="poster-grid" role="listbox" aria-label="海报">
          {posters.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className="grid-thumb"
              role="option"
              aria-selected={index === posterIndex}
              aria-pressed={index === posterIndex}
              aria-label={`海报 ${index + 1}`}
              onClick={() => setPosterIndex(index)}
            >
              <img src={item.thumb} alt="" decoding="async" loading="lazy" />
            </button>
          ))}
        </div>
      </aside>
      ) : null}

      {wide ? null : (
      <div className="phone-dock">
        <Dock exporting={exporting} error={error} onShuffle={shuffleLikes} onExport={exportImage} />
      </div>
      )}
      {saveUrl ? <SaveSheet url={saveUrl} onClose={closeSaveSheet} /> : null}
    </div>
  )
}

function IdentityEditor({
  nickname,
  onNickname,
  avatars: pool,
  selected,
  custom,
  onChoose,
  onUpload,
}: {
  nickname: string
  onNickname: (value: string) => void
  avatars: string[]
  selected: string
  custom: boolean
  onChoose: (url: string) => void
  onUpload: (file: File | undefined) => void
}) {
  return (
    <div className="identity">
      <label className="nick">
        昵称
        <input
          value={nickname}
          maxLength={20}
          placeholder={DEFAULT_NICKNAME}
          onChange={(event) => onNickname(event.target.value)}
        />
      </label>
      <div className="avatar-film" role="listbox" aria-label="头像">
        {pool.map((url, index) => (
          <button
            key={url}
            type="button"
            className="avatar-pick"
            role="option"
            aria-selected={!custom && selected === url}
            aria-pressed={!custom && selected === url}
            aria-label={`头像 ${index + 1}`}
            onClick={() => onChoose(url)}
          >
            <img src={url} alt="" decoding="async" />
          </button>
        ))}
        <label className={custom ? 'upload is-on' : 'upload'}>
          上传
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              onUpload(event.target.files?.[0])
              event.currentTarget.value = ''
            }}
          />
        </label>
      </div>
    </div>
  )
}

function Dock({
  exporting,
  error,
  onShuffle,
  onExport,
}: {
  exporting: boolean
  error: string
  onShuffle: () => void
  onExport: () => void
}) {
  return (
    <div className="dock">
      <button type="button" className="ghost" onClick={onShuffle} disabled={avatarUrls.length === 0}>
        换一批点赞
      </button>
      <button type="button" className="primary" onClick={onExport} disabled={exporting || !posters.length}>
        {exporting ? '导出中…' : '导出图片'}
      </button>
      {error ? <p className="export-error">{error}</p> : null}
    </div>
  )
}

function ScaledPreview({ children }: { children: ReactNode }) {
  const slotRef = useRef<HTMLDivElement>(null)
  const scalerRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ scale: 1, width: 0, height: 0, fill: false })

  useLayoutEffect(() => {
    const slot = slotRef.current
    const scaler = scalerRef.current
    if (!slot || !scaler) return

    const measure = () => {
      const card = scaler.firstElementChild
      const natural = card instanceof HTMLElement ? card.offsetHeight : 0
      const pad = window.matchMedia('(min-width: 800px)').matches
      const scale = pad ? 1 : Math.min(1, slot.clientWidth / STAGE_WIDTH)
      const fill = false
      const width = STAGE_WIDTH * scale
      const height = natural * scale
      setBox((prev) =>
        prev.scale === scale && prev.width === width && prev.height === height && prev.fill === fill
          ? prev
          : { scale, width, height, fill },
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(slot)
    if (slot.parentElement) observer.observe(slot.parentElement)
    const card = scaler.firstElementChild
    if (card) observer.observe(card)
    const media = window.matchMedia('(min-width: 800px)')
    media.addEventListener('change', measure)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', measure)
    }
  }, [children])

  return (
    <div
      className="slot"
      ref={slotRef}
      style={
        box.fill
          ? { width: box.width || undefined, height: box.height || undefined, flex: 'none' }
          : { height: box.height || undefined }
      }
    >
      <div
        className="scaler"
        ref={scalerRef}
        style={{
          transform: box.scale === 1 ? undefined : `scale(${box.scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  )
}

async function waitForImages(root: ParentNode) {
  const images = [...root.querySelectorAll('img')]
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = () => reject(new Error('图片加载失败'))
        })
      }
      if (img.decode) await img.decode().catch(() => undefined)
    }),
  )
}

function SaveSheet({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div className="save-sheet" role="dialog" aria-modal="true" aria-label="保存图片">
      <p>长按图片，保存到相册</p>
      <img src={url} alt="打卡图片" />
      <button type="button" className="primary" onClick={onClose}>
        完成
      </button>
    </div>
  )
}

function useWide() {
  const query = '(min-width: 800px)'
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setWide(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return wide
}

function randomIndex(length: number) {
  if (length <= 1) return 0
  return Math.floor(Math.random() * length)
}

function readProfile() {
  const fallback = {
    nickname: DEFAULT_NICKNAME,
    avatarUrl: avatars[0]?.url ?? '',
    customAvatar: null as string | null,
  }
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as { nickname?: unknown; avatarId?: unknown; custom?: unknown }
    const nickname = typeof parsed.nickname === 'string' ? parsed.nickname : fallback.nickname
    const customAvatar = typeof parsed.custom === 'string' && parsed.custom.startsWith('data:image/') ? parsed.custom : null
    const match = avatars.find((item) => item.id === parsed.avatarId)
    return {
      nickname,
      avatarUrl: match?.url ?? fallback.avatarUrl,
      customAvatar,
    }
  } catch {
    return fallback
  }
}

function writeProfile(profile: { nickname: string; avatarId: string; custom?: string }) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // 本地空间不够时继续使用当前页面上的选择
  }
}

async function fileToAvatar(file: File) {
  const bitmap = await createImageBitmap(file)
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法处理头像')
  const scale = Math.max(size / bitmap.width, size / bitmap.height)
  const width = bitmap.width * scale
  const height = bitmap.height * scale
  context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

function needsInPageSave() {
  const ua = navigator.userAgent
  const ipadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return ipadOs || /iPhone|iPad|iPod|MicroMessenger/i.test(ua)
}

async function savePng(blob: Blob, filename: string, openSheet: (url: string) => void) {
  const file = new File([blob], filename, { type: 'image/png' })
  if (needsInPageSave()) {
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: '朋友圈打卡' })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    openSheet(URL.createObjectURL(blob))
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}
