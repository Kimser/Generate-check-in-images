import { forwardRef } from 'react'
import { formatMomentTime } from './data'

export const SOURCE = '51Talk无忧英语'

type MomentCardProps = {
  text: string
  posterUrl: string
  nickname: string
  avatarUrl: string
  time: Date
  likes: string[]
}

export const MomentCard = forwardRef<HTMLElement, MomentCardProps>(function MomentCard(
  { text, posterUrl, nickname, avatarUrl, time, likes },
  ref,
) {
  return (
    <article className="moment" ref={ref} aria-label="朋友圈详情预览">
      <header className="moment-nav">
        <span className="moment-back" aria-hidden="true">
          <svg width="12" height="20" viewBox="0 0 12 20" fill="none">
            <path
              d="M10 2.2 2.2 10 10 17.8"
              stroke="#111"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <h1 className="moment-title">详情</h1>
      </header>

      <div className="moment-post">
        <img className="moment-avatar" src={avatarUrl} alt="" decoding="async" />
        <div className="moment-main">
          <div className="moment-name">{nickname}</div>
          <p className="moment-text">{text}</p>
          <img className="moment-poster" src={posterUrl} alt="" width={750} height={1334} fetchPriority="high" />
          <div className="moment-source">{SOURCE}</div>
          <div className="moment-meta">
            <time dateTime={time.toISOString()}>{formatMomentTime(time)}</time>
            <span className="moment-more" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
      </div>

      <div className="moment-likes">
        <span className="moment-heart" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 19.6s-6.6-4-6.6-8.3A3.7 3.7 0 0 1 9.5 7.4c1.2 0 2.2.6 2.5 1.6.3-1 1.3-1.6 2.5-1.6a3.7 3.7 0 0 1 4.1 3.9c0 4.3-6.6 8.3-6.6 8.3Z"
              stroke="#5d7198"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="moment-like-row">
          {likes.map((url) => (
            <img key={url} src={url} alt="" decoding="async" />
          ))}
        </div>
      </div>
    </article>
  )
})
