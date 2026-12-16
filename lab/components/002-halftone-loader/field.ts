import { fragmentShader, vertexShader } from "./shader";

export type FieldOptions = {
  dotSize: number;
  radius: number;
  padding: number;
  speed: number;
  dark: boolean;
  // Draw a single frame instead of animating.
  still: boolean;
  // Draw, but hold the clock at the start.
  paused: boolean;
};

export type Field = {
  update: (options: FieldOptions) => void;
  setImage: (image: HTMLImageElement) => void;
  reveal: () => void;
  flush: () => void;
  destroy: () => void;
};

const STILL_TIME = 2;
const FIELD_SECONDS = 1.3;
// The image starts fading in before the dots have finished forming.
const IMAGE_DELAY = 0.85;
const IMAGE_SECONDS = 0.8;

const uniformNames = [
  "uSize", "uImgScale", "uImgOffset", "uTime", "uReveal", "uImage",
  "uDot", "uRadius", "uPad", "uDark", "uDpr", "uTex",
] as const;

type Uniforms = Record<(typeof uniformNames)[number], WebGLUniformLocation | null>;

function smoothstep(value: number) {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.warn(gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn(gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

// Returns null when WebGL is not available.
export function createField(
  canvas: HTMLCanvasElement,
  initial: FieldOptions,
  onLost: () => void,
): Field | null {
  const context = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!context || context.isContextLost()) return null;
  const gl: WebGLRenderingContext = context;
  const program = link(gl);
  if (!program) return null;

  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
    new Uint8Array([22, 22, 22, 255]),
  );

  const uniforms = Object.fromEntries(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Uniforms;
  gl.uniform1i(uniforms.uTex, 0);

  let options = initial;
  let width = 0;
  let height = 0;
  let aspect = 1;
  let time = 0;
  let last = 0;
  let frame = 0;
  let revealedAt: number | null = null;
  let onScreen = true;

  const progress = () =>
    revealedAt === null ? 0 : Math.max(0, (performance.now() - revealedAt) / 1000);

  function draw() {
    if (width < 1 || height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    gl.viewport(0, 0, pixelWidth, pixelHeight);

    // Cover fit: crop whichever side of the image is too long.
    const panel = width / height;
    const scaleX = aspect > panel ? panel / aspect : 1;
    const scaleY = aspect > panel ? 1 : aspect / panel;
    const elapsed = options.still ? 0 : progress();

    gl.uniform2f(uniforms.uSize, width, height);
    gl.uniform2f(uniforms.uImgScale, scaleX, scaleY);
    gl.uniform2f(uniforms.uImgOffset, (1 - scaleX) / 2, (1 - scaleY) / 2);
    gl.uniform1f(uniforms.uTime, options.still ? STILL_TIME : time);
    gl.uniform1f(uniforms.uReveal, smoothstep(elapsed / FIELD_SECONDS));
    gl.uniform1f(uniforms.uImage, smoothstep((elapsed - IMAGE_DELAY) / IMAGE_SECONDS));
    gl.uniform1f(uniforms.uDot, options.dotSize);
    gl.uniform1f(uniforms.uRadius, Math.min(options.radius, width / 2, height / 2));
    gl.uniform1f(uniforms.uPad, options.padding);
    gl.uniform1f(uniforms.uDark, options.dark ? 1 : 0);
    gl.uniform1f(uniforms.uDpr, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const shouldRun = () =>
    onScreen &&
    !document.hidden &&
    !options.still &&
    !options.paused &&
    progress() < Math.max(FIELD_SECONDS, IMAGE_DELAY + IMAGE_SECONDS);

  function tick(now: number) {
    frame = 0;
    time += (Math.min(Math.max(now - last, 0), 100) / 1000) * options.speed;
    last = now;
    draw();
    if (shouldRun()) frame = requestAnimationFrame(tick);
  }

  // Draws once right away, then keeps the loop going only if it is needed.
  function refresh() {
    draw();
    if (!shouldRun()) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  const resizes = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    refresh();
  });
  resizes.observe(canvas);

  const visibility = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
    refresh();
  });
  visibility.observe(canvas);

  const lost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    onLost();
  };
  document.addEventListener("visibilitychange", refresh);
  canvas.addEventListener("webglcontextlost", lost);

  return {
    update(next) {
      options = next;
      refresh();
    },
    setImage(image) {
      // Drawing through a 2D canvas keeps very large images within the GPU limit.
      const limit = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
      const fit = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
      const copy = document.createElement("canvas");
      copy.width = Math.max(1, Math.round(image.naturalWidth * fit));
      copy.height = Math.max(1, Math.round(image.naturalHeight * fit));
      copy.getContext("2d")?.drawImage(image, 0, 0, copy.width, copy.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
      aspect = copy.width / copy.height;
      refresh();
    },
    reveal() {
      revealedAt ??= performance.now();
      refresh();
    },
    flush() {
      draw();
      // Reading a pixel waits for the GPU, so any compile stall happens now.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    },
    destroy() {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.deleteTexture(texture);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      // Free the context early, unless the canvas stays and will be reused.
      if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
