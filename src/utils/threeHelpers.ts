import * as THREE from 'three';

/**
 * Detect software WebGL rasterizers (SwiftShader / llvmpipe) so Three.js loops
 * degrade gracefully (capped DPR, no shadow maps, afterDraw frame pacing).
 */
export function detectSoftwareWebGL(existingGl?: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  try {
    let gl = existingGl ?? null;
    let tempCanvas: HTMLCanvasElement | null = null;
    if (!gl) {
      tempCanvas = document.createElement('canvas');
      gl = (tempCanvas.getContext('webgl2') || tempCanvas.getContext('webgl')) as WebGLRenderingContext | null;
    }
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      const vendorStr = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
      if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(`${rendererStr} ${vendorStr}`)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function scheduleNextThreeFrame(
  isSoftwareGl: boolean,
  tickFn: (now: number) => void,
): {rafId: number | null; timerId: number | null} {
  if (isSoftwareGl) {
    const timerId = window.setTimeout(() => tickFn(performance.now()), 16);
    return {rafId: null, timerId};
  }
  const rafId = window.requestAnimationFrame(tickFn);
  return {rafId, timerId: null};
}

export function makeProceduralCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  options?: {repeat?: [number, number]; srgb?: boolean; pixelated?: boolean},
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (options?.repeat) {
    tex.repeat.set(options.repeat[0], options.repeat[1]);
  }
  if (options?.pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}
