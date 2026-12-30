import { Composer } from './composer/Composer'
import { DeviceMenu } from './DeviceMenu'
import { FeedEntry } from './feed/FeedEntry'
import { groupItems } from './feed/groupItems'
import { useFeed } from './feed/useFeed'
import { useFeedScroll } from './feed/useFeedScroll'
import { Header } from './Header'
import { ArrowDownIcon } from './Icons'
import { RememberPrompt } from './RememberPrompt'
import { StatusIndicator } from './StatusIndicator'

export function App() {
  const { items, session, status, remembered, setRemembered } = useFeed()
  const { bottomRef, unseenCount, scrollToBottom, scrollToSent } =
    useFeedScroll(items.length, session)
  const endedMessage = describeEnd(remembered, items.length === 0)

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <Header>
        {status === 'connected' ? (
          <DeviceMenu
            session={session}
            remembered={remembered}
            onForgotten={() => setRemembered(false)}
          >
            <StatusIndicator status={status} />
          </DeviceMenu>
        ) : (
          <StatusIndicator status={status} />
        )}
      </Header>

      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col px-3.5 pt-3 pb-2 sm:px-4">
        {items.length === 0 ? (
          <section
            className="flex flex-1 items-center justify-center py-8"
            aria-label="Feed status"
          >
            {status === 'expired' ? (
              <p className="m-0 max-w-xs text-center text-sm text-danger [text-wrap:pretty]">
                {endedMessage}
              </p>
            ) : (
              <div className="max-w-xs text-center">
                <p className="m-0 text-sm font-medium text-muted">
                  Nothing shared yet
                </p>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-subtle [text-wrap:pretty]">
                  Type, paste or drop text and files. Tap a message to copy —
                  everything clears when the host stops.
                </p>
              </div>
            )}
          </section>
        ) : (
          <ol
            key={session} // item numbers repeat, so nothing may carry over
            className="mt-auto m-0 flex list-none flex-col gap-1.5 p-0"
            aria-label="Shared messages"
          >
            {groupItems(items).map((entry) => (
              <FeedEntry key={entry[0].id} items={entry} />
            ))}
          </ol>
        )}
        <div ref={bottomRef} className="h-px" aria-hidden="true" />
      </main>

      <div className="pointer-events-none sticky bottom-0 z-10 bg-gradient-to-t from-canvas from-75% via-canvas/95 to-transparent pt-3 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))]">
        <div className="pointer-events-auto relative mx-auto max-w-[40rem] px-3.5 sm:px-4">
          {unseenCount > 0 && (
            <button
              type="button"
              onClick={() => scrollToBottom()}
              className="absolute bottom-[calc(100%+0.5rem)] left-1/2 inline-flex min-h-8 pointer-coarse:min-h-10 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-xs font-medium text-ink-fg shadow-[0_6px_18px_rgb(0_0_0/0.16)] dark:shadow-[0_6px_20px_rgb(0_0_0/0.5)] transition-[background-color,transform] duration-150 hover:bg-ink-hover active:scale-95 cursor-pointer"
            >
              <ArrowDownIcon />
              <span>
                {unseenCount === 1
                  ? 'New message'
                  : `${unseenCount} new messages`}
              </span>
            </button>
          )}

          {status === 'connected' && session !== '' && !remembered && (
            <RememberPrompt
              key={session}
              session={session}
              onRemembered={() => setRemembered(true)}
            />
          )}

          {status === 'expired' ? (
            items.length > 0 && (
              <p
                role="status"
                className="m-0 rounded-2xl bg-surface px-3.5 py-2.5 text-center text-xs font-medium text-danger ring-1 ring-inset ring-danger-ring"
              >
                {endedMessage}
              </p>
            )
          ) : (
            <Composer
              connected={status === 'connected'}
              reconnecting={status === 'reconnecting'}
              onSent={scrollToSent}
            />
          )}
        </div>
      </div>
    </div>
  )
}

/** Says why nothing more arrives, and how this device gets back in. */
function describeEnd(remembered: boolean, isEmpty: boolean): string {
  if (remembered) {
    return 'Session ended. This device rejoins when Outbox starts again.'
  }
  if (isEmpty) return 'Not joined. Scan the QR code on the host computer.'
  return 'Session ended. Scan the new QR code on the host to rejoin.'
}
