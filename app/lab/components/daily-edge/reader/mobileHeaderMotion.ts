/** Follow the gesture rather than launching a second animation during a swipe. */
export function mobileHeaderProgress(scrollTop:number,contentHeight:number,viewportHeight:number) {
 return contentHeight>viewportHeight?Math.min(1,Math.max(0,scrollTop)/180):0;
}

/** Hysteresis only chooses the accessible layer; it never switches layout heights. */
export function mobileHeaderShouldCompact(previous:boolean,scrollTop:number,contentHeight:number,viewportHeight:number) {
  const progress=mobileHeaderProgress(scrollTop,contentHeight,viewportHeight);
  return previous?progress>0.35:progress>=0.65;
}

/** Keep CSS out of the native module: model contract tests also import it in plain Node. */
export const mobileHeaderMotionStyles={
  frame:"relative shrink-0 overflow-hidden [contain:layout_style] [overflow-anchor:none]",
  layer:"absolute inset-x-0 top-0 transition-none motion-reduce:transition-none",
  active:"pointer-events-auto opacity-100",
  inactive:"pointer-events-none opacity-0",
} as const;
