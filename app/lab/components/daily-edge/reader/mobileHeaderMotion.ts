/** Presentation-only thresholds: scrolling the pane must not repeatedly change its own bounds. */
export function mobileHeaderShouldCompact(previous:boolean,scrollTop:number,contentHeight:number,viewportHeight:number) {
  if(scrollTop<=4)return false;
  if(previous)return true;
  // A short panel would lose its scroll offset as the header gives space back.
  return scrollTop>=112&&contentHeight>viewportHeight;
}

/** Keep CSS out of the native module: model contract tests also import it in plain Node. */
export const mobileHeaderMotionStyles={
  frame:"relative shrink-0 overflow-hidden transition-[height] duration-[280ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
  layer:"absolute inset-x-0 top-0 transition-opacity duration-[160ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none motion-reduce:delay-0",
  active:"pointer-events-auto opacity-100 delay-[60ms]",
  inactive:"pointer-events-none opacity-0 delay-0",
} as const;
