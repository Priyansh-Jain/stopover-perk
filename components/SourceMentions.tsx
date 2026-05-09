'use client';

import { useState } from 'react';
import type { RedditPost } from '@/types/airport';

interface SourceMentionsProps {
  posts: RedditPost[];
}

export default function SourceMentions({ posts }: SourceMentionsProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? posts : posts.slice(0, 3);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Sources</h3>
        <span className="text-xs text-slate-400">
          {posts.length} Reddit discussion{posts.length === 1 ? '' : 's'}
        </span>
      </div>
      <ul className="mt-4 space-y-2">
        {visible.map((post) => (
          <li key={post.id}>
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-xl bg-slate-50 ring-1 ring-inset ring-slate-200/60 p-4 transition-all duration-200 hover:bg-white hover:ring-slate-300/70 hover:shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)]"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                  r/{post.subreddit}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5l7.5-7.5m0 0l7.5 7.5M12 3v18" />
                  </svg>
                  {post.score}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                  </svg>
                  {post.numComments}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-900 group-hover:text-indigo-700 transition-colors">
                {post.title}
              </p>
            </a>
          </li>
        ))}
      </ul>
      {posts.length > 3 && (
        <button
          onClick={() => setShowAll((prev) => !prev)}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <span>{showAll ? 'Show fewer sources' : `Show all ${posts.length} sources`}</span>
          <svg
            className={`h-3.5 w-3.5 transition-transform ${showAll ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
      )}
    </section>
  );
}
