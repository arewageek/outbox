import { Composer } from './composer/Composer'
import { DeviceMenu } from './DeviceMenu'
import { EmptyFeed } from './EmptyFeed'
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
  const isEmpty = items.length === 0
  const connected = status === 'connected'
  const endedMessage = remembered
    ? 'Session ended. This device rejoins when Outbox starts again.'
    : 'Session ended. Open Outbox on the host computer and scan the new code.'

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <Header divided={!isEmpty}>
        {connected && (remembered || !isEmpty) ? (
          <DeviceMenu
            session={session}
            remembered={remembered}
            showAddDevice={!isEmpty}
            onForgotten={() => setRemembered(false)}
          >
            <StatusIndicator status={status} />
          </DeviceMenu>
        ) : (
          <StatusIndicator status={status} />
        )}
      </Header>

      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col px-3.5 pt-3 pb-2 sm:px-4">
        {isEmpty ? (
          <section
            className="flex flex-1 items-center justify-center py-2"
            aria-label="Start"
          >
            {status === 'expired' ? (
              <p className="m-0 max-w-xs text-center text-sm text-danger [text-wrap:pretty]">
                {endedMessage}
              </p>
            ) : (
              session !== '' && <EmptyFeed key={session} />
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

          {connected && !isEmpty && !remembered && (
            <RememberPrompt
              key={session}
              session={session}
              onRemembered={() => setRemembered(true)}
            />
          )}

          {status === 'expired' ? (
            !isEmpty && (
              <p
                role="status"
                className="m-0 rounded-2xl bg-surface px-3.5 py-2.5 text-center text-xs font-medium text-danger ring-1 ring-inset ring-danger-ring"
              >
                {endedMessage}
              </p>
            )
          ) : (
            <Composer
              connected={connected}
              reconnecting={status === 'reconnecting'}
              onSent={scrollToSent}
            />
          )}
        </div>
      </div>
    </div>
  )
}
