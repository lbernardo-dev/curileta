export interface HiDpiCanvasSurface {
  ctx: CanvasRenderingContext2D;
  resize: () => void;
  dispose: () => void;
}

/**
 * Keeps a canvas backing store matched to its rendered CSS size and device pixel ratio
 * while exposing a stable logical drawing space (logicalWidth x logicalHeight).
 */
export function createHiDpiCanvasSurface(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
): HiDpiCanvasSurface | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const cssWidth = rect.width > 0 ? rect.width : logicalWidth;
    const cssHeight = rect.height > 0 ? rect.height : logicalHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetWidth = Math.max(1, Math.round(cssWidth * dpr));
    const targetHeight = Math.max(1, Math.round(cssHeight * dpr));
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }
    ctx.setTransform(canvas.width / logicalWidth, 0, 0, canvas.height / logicalHeight, 0, 0);
  };

  resize();

  let observer: ResizeObserver | null = null;
  const handleWindowResize = () => resize();
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', handleWindowResize);
  }

  return {
    ctx,
    resize,
    dispose: () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', handleWindowResize);
    },
  };
}
