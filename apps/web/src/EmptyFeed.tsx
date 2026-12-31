import { AddDevice } from './AddDevice'

/** The start page, which every device sees until something is shared. */
export function EmptyFeed() {
  return (
    <div className="flex w-full flex-col items-center gap-5 sm:flex-row sm:justify-between sm:gap-10 sm:rounded-3xl sm:bg-surface sm:px-10 sm:py-9 sm:ring-1 sm:ring-hairline sm:shadow-[0_12px_36px_rgb(0_0_0/0.05)] dark:sm:shadow-[0_16px_48px_rgb(0_0_0/0.32)]">
      <div className="max-w-64 text-center sm:text-left">
        <p className="m-0 mb-3 hidden text-[11px] font-medium tracking-[0.04em] text-subtle uppercase sm:block">
          Same Wi&#8209;Fi
        </p>
        <h2 className="m-0 text-[22px] leading-[1.15] font-semibold tracking-[-0.025em] text-ink [text-wrap:balance] sm:text-[26px]">
          Add a device
        </h2>
        <p className="mt-1.5 mb-0 text-[13.5px] leading-relaxed text-muted [text-wrap:pretty] sm:mt-2.5 sm:hidden">
          Scan on the same Wi&#8209;Fi
        </p>
        <p className="mt-2.5 mb-0 hidden text-sm leading-relaxed text-muted [text-wrap:pretty] sm:block">
          Scan the code to connect another phone or laptop and share text,
          photos and files live.
        </p>
        <p className="mt-4 mb-0 hidden text-xs text-subtle sm:block">
          Everything clears when Outbox stops.
        </p>
      </div>
      <AddDevice showAddress />
    </div>
  )
}
