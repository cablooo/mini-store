export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

/** Shared look for text inputs and selects. */
export const fieldClass =
  'w-full rounded-xl border border-line bg-shell px-4 py-3 text-[15px] text-ink placeholder:text-umber/60 transition focus:border-cobalt focus:ring-4 focus:ring-cobalt/10 focus:outline-none focus-visible:outline-none aria-invalid:border-oxide';
