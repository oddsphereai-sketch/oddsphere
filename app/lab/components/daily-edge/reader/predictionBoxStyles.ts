/** Pure presentation tokens: shared native-reader imports also run in Node model tests. */
export const predictionBoxStyles = {
  strip: "grid grid-cols-3 gap-3 border-b border-white/[0.07] bg-black/15 px-5 py-[18px] max-[600px]:gap-[9px] max-[600px]:px-3 max-[600px]:py-3.5 max-[359px]:gap-2 max-[359px]:px-2.5 max-[359px]:py-3",
  box: "flex min-h-[140px] min-w-0 cursor-pointer flex-col items-start rounded-xl border border-[color-mix(in_srgb,var(--grade)_38%,transparent)] bg-[linear-gradient(140deg,var(--wash),#111019)] px-[18px] py-4 text-left text-[#f7f5fc] transition-[border-color,box-shadow,background-color] duration-150 hover:border-[color:var(--grade)] aria-selected:border-[color:var(--grade)] aria-selected:shadow-[inset_0_3px_var(--grade),0_0_0_2px_#0d0d14,0_0_0_3px_color-mix(in_srgb,var(--grade)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-[600px]:min-h-[132px] max-[600px]:rounded-[10px] max-[600px]:px-2.5 max-[600px]:py-3 max-[359px]:px-2",
  category: "text-[10px] leading-[1.5] font-[750] tracking-[.11em] text-[#d2cdda] uppercase max-[600px]:text-[9px] max-[600px]:tracking-[.05em]",
  prediction: "mt-2.5 block text-[20px] leading-[1.25] font-[850] [overflow-wrap:anywhere] max-[600px]:mt-[9px] max-[600px]:text-[16px] max-[359px]:text-[15px]",
  probability: "mt-[5px] block text-[12px] leading-[1.4] text-[#c6bfce] tabular-nums max-[600px]:text-[11px]",
  grade: "mt-auto inline-flex items-center gap-[5px] pt-3 text-[12px] leading-[1.4] font-[750] text-[color:var(--grade)] [&>span]:text-[13px] max-[600px]:gap-1 max-[600px]:pt-2.5 max-[600px]:text-[11px] max-[359px]:flex-wrap max-[359px]:gap-x-[3px] max-[359px]:text-[10px]",
} as const;

export const predictionBoxTone:Record<string,string> = {
  no_play: "[--grade:#b9bdc9] [--wash:#ffffff07]",
  best_angle: "[--grade:#6ee7b7] [--wash:#10b98129]",
  lean: "[--grade:#7dd3fc] [--wash:#0ea5e929]",
  watchlist: "[--grade:#a5b4fc] [--wash:#6366f129]",
  caution: "[--grade:#fcd34d] [--wash:#f59e0b29]",
};

/** Only the scrolled phone sheet uses this denser treatment; desktop stays unchanged. */
export const compactPredictionBoxStyles = {
  strip: "grid grid-cols-3 gap-2 border-b border-white/[0.07] bg-black/15 px-2.5 py-2",
  box: "flex min-h-[78px] min-w-0 cursor-pointer flex-col items-start rounded-lg border border-[color-mix(in_srgb,var(--grade)_38%,transparent)] bg-[linear-gradient(140deg,var(--wash),#111019)] px-2 py-2 text-left text-[#f7f5fc] transition-[border-color,box-shadow,background-color] duration-150 hover:border-[color:var(--grade)] aria-selected:border-[color:var(--grade)] aria-selected:shadow-[inset_0_3px_var(--grade),0_0_0_2px_#0d0d14,0_0_0_3px_color-mix(in_srgb,var(--grade)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
  category: "text-[9px] leading-[1.4] font-[750] tracking-[.04em] text-[#d2cdda] uppercase",
  prediction: "mt-1 block text-[14px] leading-[1.25] font-[850] [overflow-wrap:anywhere]",
  probability: "sr-only",
  grade: "mt-auto inline-flex items-center gap-1 pt-1 text-[10px] leading-[1.4] font-[750] text-[color:var(--grade)] [&>span]:text-[11px]",
} as const;
