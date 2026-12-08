/** Main drawing-buffer budgets, separate from the scenes' fixed shadow maps and
 * environment/reflection textures. CSS layout and camera aspect remain intact. */
export const DRAWING_PIXEL_BUDGET = Object.freeze({desktop:1_600_000,compact:900_000});

const buffers = new WeakMap();
const positive = (value,fallback) => Number.isFinite(value)&&value>0?value:fallback;

export function resizeDrawingBuffer(renderer,width,height,{maxDpr=1.5,compact=false}={}) {
  const w=Math.max(1,Math.floor(positive(width,1)));
  const h=Math.max(1,Math.floor(positive(height,1)));
  const budget=compact?DRAWING_PIXEL_BUDGET.compact:DRAWING_PIXEL_BUDGET.desktop;
  // Do not force a minimum DPR of1: a large canvas must still fit the ceiling.
  const ratio=Math.min(positive(globalThis.devicePixelRatio,1),positive(maxDpr,1),Math.sqrt(budget/(w*h)));
  const previous=buffers.get(renderer);
  if(!previous||previous.width!==w||previous.height!==h||previous.ratio!==ratio) {
    // This public Three API updates logical size and DPR together. Calling
    // setPixelRatio first would resize the old dimensions at the new DPR.
    renderer.setDrawingBufferSize(w,h,ratio);
    buffers.set(renderer,{width:w,height:h,ratio});
  }
  return ratio;
}
