import { parseText } from './parseText'

/** Text with its web addresses turned into links. */
export function LinkedText({ text }: { text: string }) {
  return (
    <p className="m-0 min-w-0 text-[0.9375rem] leading-[1.45] text-ink whitespace-pre-wrap break-words [text-wrap:pretty] select-text">
      {parseText(text).map((part) =>
        part.kind === 'link' ? (
          <a
            key={part.start}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline decoration-accent/35 underline-offset-[2.5px] transition-colors hover:decoration-accent [overflow-wrap:anywhere]"
          >
            {part.value}
          </a>
        ) : (
          <span key={part.start}>{part.value}</span>
        ),
      )}
    </p>
  )
}
