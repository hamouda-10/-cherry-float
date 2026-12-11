// WebGL2 live chroma-key + MP4Box/WebCodecs spliced frame cache + Lenis scroll scrubbing engine
// Built specifically for Red Tile Soda: Cherry Float (RTL Arabic layout with left-edge sieve extension)

declare global {
  interface Window {
    Lenis?: new (opts: {
      duration?: number;
      wheelMultiplier?: number;
      smoothWheel?: boolean;
      easing?: (t: number) => number;
    }) => {
      raf: (time: number) => void;
      scrollTo: (target: string | HTMLElement | number, opts?: { duration?: number; offset?: number }) => void;
      destroy: () => void;
      stop: () => void;
      start: () => void;
    };
  }
}

const CLIP_A_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_150315_39226edb-0050-43ce-8e18-5664045f3339.mp4';
const CLIP_B_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_184302_9ba11d5a-ed37-4ff5-a21d-db8b1d7336fc.mp4';
const STILL_EMPTY_RAW =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_090451_b2391564-aa45-40cf-8781-f70f9da2b319.png';
const STILL_DONE_RAW =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_100115_3e8b073c-0b4a-4dca-a752-dfcd54eff77f.png';

const proxyStill = (u: string) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(u)}&w=1080&q=85`;

const TOTAL_FRAMES = 355;
const FPS = 24;
const CLIP_END_TIME = (TOTAL_FRAMES - 1) / FPS; // 14.75s (frame index 354)
const CLIP_NOMINAL_END = 14.79;

interface NoteCue {
  from: number;
  to: number;
  text: string;
}

const ARABIC_NOTES: NoteCue[] = [
  { from: 0.5, to: 3.45, text: 'شراب الكرز الداكن' },
  { from: 3.5, to: 5.2, text: 'ثلج نقي' },
  { from: 5.25, to: 8.9, text: 'صودا باردة' },
  { from: 9.1, to: 10.45, text: 'كريمة وردية' },
  { from: 10.5, to: 11.65, text: 'رشة كاكاو' },
  { from: 11.7, to: 13.3, text: 'تقليبة هادئة' },
  { from: 13.35, to: 15.2, text: 'كرزتان على القمة' },
];

function mapScrollToTime(v: number): number {
  if (v <= 0) return 0;
  if (v < 1.05) return (v / 1.05) * 3.1;
  if (v < 2.35) return 3.1 + ((v - 1.05) / (2.35 - 1.05)) * (190 / 24 - 3.1);
  if (v < 3.35) return 190 / 24 + ((v - 2.35) / (3.35 - 2.35)) * (CLIP_NOMINAL_END - 190 / 24);
  return CLIP_NOMINAL_END;
}

function buildWorkerSource(): string {
  // Nested encoder worker encodes OffscreenCanvas frames to JPEG blobs
  const encoderCode = `
    let canvas, ctx, cw = 0, ch = 0;
    function ensure(w, h) {
      if (!canvas || cw !== w || ch !== h) {
        cw = w; ch = h;
        canvas = new OffscreenCanvas(w, h);
        ctx = canvas.getContext('2d', { alpha: false });
      }
    }
    self.onmessage = async (e) => {
      const { id, w, h, bmpA, bmpB, alphaB } = e.data;
      try {
        ensure(w, h);
        const s = w / 1080;
        if (bmpA && !bmpB) {
          ctx.globalAlpha = 1;
          ctx.drawImage(bmpA, 0, 0, w, h);
        } else if (!bmpA && bmpB) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#08a443';
          ctx.fillRect(0, 0, Math.ceil(11 * s), h);
          ctx.drawImage(bmpB, 9 * s, -3 * s, 1099 * s, 1954 * s);
        } else if (bmpA && bmpB) {
          ctx.globalAlpha = 1;
          ctx.drawImage(bmpA, 0, 0, w, h);
          ctx.globalAlpha = alphaB;
          ctx.fillStyle = '#08a443';
          ctx.fillRect(0, 0, Math.ceil(11 * s), h);
          ctx.drawImage(bmpB, 9 * s, -3 * s, 1099 * s, 1954 * s);
          ctx.globalAlpha = 1;
        }
        const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
        if (bmpA) bmpA.close();
        if (bmpB) bmpB.close();
        self.postMessage({ i: id, blob });
      } catch (err) {
        if (bmpA) try { bmpA.close(); } catch (_) {}
        if (bmpB) try { bmpB.close(); } catch (_) {}
        self.postMessage({ i: id, error: String(err) });
      }
    };
  `;

  return `
    importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');

    const ENCODER_CODE = ${JSON.stringify(encoderCode)};
    const encoderBlob = new Blob([ENCODER_CODE], { type: 'application/javascript' });
    const encoderUrl = URL.createObjectURL(encoderBlob);

    async function demuxMp4(url) {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) throw new Error('Fetch failed: ' + res.status);
      const buf = await res.arrayBuffer();
      return new Promise((resolve, reject) => {
        const mp4 = MP4Box.createFile();
        let track = null;
        let samples = [];
        let description = null;
        mp4.onError = (e) => reject(new Error(String(e)));
        mp4.onReady = (info) => {
          track = info.videoTracks[0];
          if (!track) return reject(new Error('No video track'));
          try {
            const trak = mp4.getTrackById(track.id);
            const entries = trak && trak.mdia && trak.mdia.minf && trak.mdia.minf.stbl && trak.mdia.minf.stbl.stsd && trak.mdia.minf.stbl.stsd.entries;
            const entry = entries && entries[0];
            const box = entry && (entry.avcC || entry.hvcC || entry.vpcC || entry.av1C);
            if (box) {
              const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
              box.write(stream);
              description = new Uint8Array(stream.buffer, 8);
            }
          } catch (err) {}
          mp4.setExtractionOptions(track.id, null, { nbSamples: 10000 });
          mp4.start();
        };
        mp4.onSamples = (_id, _user, list) => {
          for (let i = 0; i < list.length; i++) samples.push(list[i]);
        };
        buf.fileStart = 0;
        mp4.appendBuffer(buf);
        mp4.flush();
        if (!track) {
          reject(new Error('Demux did not find video track'));
        } else {
          resolve({
            codec: track.codec,
            codedWidth: track.video.width,
            codedHeight: track.video.height,
            timescale: track.timescale,
            description,
            samples,
          });
        }
      });
    }

    self.onmessage = async (ev) => {
      const { clipA, clipB, cw, ch } = ev.data;
      const encoders = [];
      let inFlight = 0;
      let doneCount = 0;
      let nextEnc = 0;
      const TOTAL = 355;

      const waitResolvers = [];
      function wakeWaiters() {
        while (waitResolvers.length) {
          const r = waitResolvers.shift();
          r();
        }
      }

      function waitIfBusy(decA, decB) {
        if (inFlight <= 16 && (!decA || decA.decodeQueueSize <= 6) && (!decB || decB.decodeQueueSize <= 6)) {
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          waitResolvers.push(resolve);
          setTimeout(resolve, 25);
        });
      }

      try {
        self.postMessage({ total: TOTAL });

        for (let k = 0; k < 4; k++) {
          const w = new Worker(encoderUrl);
          w.onmessage = (m) => {
            inFlight--;
            doneCount++;
            if (m.data.blob) {
              self.postMessage({ i: m.data.i, blob: m.data.blob });
            }
            wakeWaiters();
            if (doneCount >= TOTAL) {
              encoders.forEach((enc) => enc.terminate());
              self.postMessage({ done: true });
            }
          };
          encoders.push(w);
        }

        function sendEncode(id, bmpA, bmpB, alphaB) {
          inFlight++;
          const enc = encoders[nextEnc % encoders.length];
          nextEnc++;
          const transfers = [];
          if (bmpA) transfers.push(bmpA);
          if (bmpB) transfers.push(bmpB);
          enc.postMessage({ id, w: cw, h: ch, bmpA, bmpB, alphaB }, transfers);
        }

        // Hold blend pairs for frames 124, 125, 126
        const blendA = new Map();
        const blendB = new Map();

        function tryBlend(idx) {
          const a = blendA.get(idx);
          const b = blendB.get(idx);
          if (a && b) {
            blendA.delete(idx);
            blendB.delete(idx);
            const alphaB = (idx - 123) / 4; // 1/4, 2/4, 3/4
            sendEncode(idx, a, b, alphaB);
          }
        }

        const [metaA, metaB] = await Promise.all([demuxMp4(clipA), demuxMp4(clipB)]);

        let idxA = 0;
        let idxB = 0;

        const decA = new VideoDecoder({
          output: (frame) => {
            const fIdx = idxA++;
            if (fIdx <= 123) {
              createImageBitmap(frame).then((bmp) => {
                frame.close();
                sendEncode(fIdx, bmp, null, 0);
              }).catch(() => frame.close());
            } else if (fIdx >= 124 && fIdx <= 126) {
              createImageBitmap(frame).then((bmp) => {
                frame.close();
                blendA.set(fIdx, bmp);
                tryBlend(fIdx);
              }).catch(() => frame.close());
            } else if (fIdx >= 227 && fIdx <= 360) {
              const outIdx = fIdx - 6; // 227 -> 221 ... 360 -> 354
              createImageBitmap(frame).then((bmp) => {
                frame.close();
                sendEncode(outIdx, bmp, null, 0);
              }).catch(() => frame.close());
            } else {
              frame.close();
            }
          },
          error: (e) => self.postMessage({ error: 'DecoderA: ' + e.message }),
        });

        const decB = new VideoDecoder({
          output: (frame) => {
            const fIdx = idxB++;
            if (fIdx <= 2) {
              const outIdx = 124 + fIdx; // 0->124, 1->125, 2->126
              createImageBitmap(frame).then((bmp) => {
                frame.close();
                blendB.set(outIdx, bmp);
                tryBlend(outIdx);
              }).catch(() => frame.close());
            } else if (fIdx >= 3 && fIdx <= 96) {
              const outIdx = 124 + fIdx; // 3->127 ... 96->220
              createImageBitmap(frame).then((bmp) => {
                frame.close();
                sendEncode(outIdx, null, bmp, 1);
              }).catch(() => frame.close());
            } else {
              frame.close();
            }
          },
          error: (e) => self.postMessage({ error: 'DecoderB: ' + e.message }),
        });

        const cfgA = { codec: metaA.codec, codedWidth: metaA.codedWidth, codedHeight: metaA.codedHeight };
        if (metaA.description) cfgA.description = metaA.description;
        decA.configure(cfgA);

        const cfgB = { codec: metaB.codec, codedWidth: metaB.codedWidth, codedHeight: metaB.codedHeight };
        if (metaB.description) cfgB.description = metaB.description;
        decB.configure(cfgB);

        const feedClip = async (dec, meta) => {
          const list = meta.samples;
          const ts = meta.timescale || 24000;
          for (let i = 0; i < list.length; i++) {
            await waitIfBusy(decA, decB);
            const s = list[i];
            const chunk = new EncodedVideoChunk({
              type: s.is_sync ? 'key' : 'delta',
              timestamp: Math.round((s.cts * 1e6) / ts),
              duration: Math.round((s.duration * 1e6) / ts),
              data: s.data,
            });
            dec.decode(chunk);
          }
          await dec.flush();
          dec.close();
        };

        await Promise.all([feedClip(decA, metaA), feedClip(decB, metaB)]);
      } catch (err) {
        encoders.forEach((enc) => { try { enc.terminate(); } catch (_) {} });
        self.postMessage({ error: String(err && err.message ? err.message : err) });
      }
    };
  `;
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[4](
  vec2(0.0, 0.0),
  vec2(1.0, 0.0),
  vec2(0.0, 1.0),
  vec2(1.0, 1.0)
);
uniform float uCanvasW;
uniform float uCanvasH;
uniform float uFxRight;
uniform float uWf;
uniform float uHf;
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  float xScreen = p.x * uCanvasW;
  float yScreen = p.y * uCanvasH;
  // Horizontal mirror for RTL Arabic layout so the sieve handle extends seamlessly to the left viewport edge
  vUv = vec2((uFxRight - xScreen) / uWf, yScreen / uHf);
  vec2 ndc = vec2(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec2 uTexelA;
uniform vec2 uTexelB;
uniform float uMix;
uniform float uFadeStart;
uniform float uFadeEnd;
uniform float uFadeTop;
in vec2 vUv;
out vec4 fragColor;

const vec3 K = vec3(0.024, 0.635, 0.259);

float matteAt(sampler2D tex, vec2 uv) {
  vec3 c = texture(tex, uv).rgb;
  float d = c.g - max(c.r, c.b);
  return 1.0 - smoothstep(0.07, 0.24, d);
}

vec4 keySample(sampler2D tex, vec2 texel, vec2 uv) {
  vec3 c = texture(tex, uv).rgb;
  float d = c.g - max(c.r, c.b);
  float a = 1.0 - smoothstep(0.07, 0.24, d);
  float e = min(
    min(matteAt(tex, uv + vec2(texel.x, 0.0)), matteAt(tex, uv - vec2(texel.x, 0.0))),
    min(matteAt(tex, uv + vec2(0.0, texel.y)), matteAt(tex, uv - vec2(0.0, texel.y)))
  );
  a = min(a, mix(a, e, 0.85));
  if (a > 0.02 && a < 0.98) {
    c = clamp((c - (1.0 - a) * K) / a, 0.0, 1.0);
  }
  c.g = min(c.g, max(c.r, c.b) * 0.96);
  return vec4(c, a);
}

void main() {
  vec2 uv = vUv;
  vec4 A = keySample(uTexA, uTexelA, uv);
  vec4 B = keySample(uTexB, uTexelB, uv);
  vec4 k = mix(vec4(A.rgb * A.a, A.a), vec4(B.rgb * B.a, B.a), uMix);
  float edge =
    smoothstep(0.0, uFadeStart, uv.x) *
    (uFadeEnd > 0.0 ? smoothstep(1.0, 1.0 - uFadeEnd, uv.x) : 1.0) *
    smoothstep(0.0, uFadeTop, uv.y) *
    smoothstep(1.0, 0.99, uv.y);
  fragColor = k * edge;
}
`;

export interface SodaStageController {
  scrollToTarget: (target: string | HTMLElement | number, duration?: number) => void;
  pauseScroll: () => void;
  resumeScroll: () => void;
  destroy: () => void;
}

interface StageElements {
  stageEl: HTMLElement;
  shadowEl: HTMLElement;
  canvasEl: HTMLCanvasElement;
  noteEl: HTMLElement;
  noteTextEl: HTMLElement;
  storyWrapperEl: HTMLElement;
  storyCardEl: HTMLElement;
  pinEls: HTMLElement[];
  headEls: HTMLElement[];
}

export function initSodaStage(els: StageElements): SodaStageController {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let destroyed = false;

  // --- Lenis smooth scroll ---
  let lenis: InstanceType<NonNullable<Window['Lenis']>> | null = null;
  let lenisWaitTimer: number | null = null;

  const setupLenis = () => {
    if (destroyed || reducedMotion || lenis) return;
    if (window.Lenis) {
      lenis = new window.Lenis({
        duration: 1.4,
        wheelMultiplier: 0.9,
        smoothWheel: true,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    } else {
      lenisWaitTimer = window.setTimeout(setupLenis, 120);
    }
  };
  setupLenis();

  // --- WebGL2 setup ---
  const gl = els.canvasEl.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });

  let prog: WebGLProgram | null = null;
  let texA: WebGLTexture | null = null;
  let texB: WebGLTexture | null = null;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};

  if (gl) {
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const makeTex = () => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    };
    texA = makeTex();
    texB = makeTex();

    for (const name of [
      'uTexA',
      'uTexB',
      'uTexelA',
      'uTexelB',
      'uMix',
      'uCanvasW',
      'uCanvasH',
      'uFxRight',
      'uWf',
      'uHf',
      'uFadeStart',
      'uFadeEnd',
      'uFadeTop',
    ]) {
      uniforms[name] = gl.getUniformLocation(prog, name);
    }
    gl.uniform1i(uniforms.uTexA, 0);
    gl.uniform1i(uniforms.uTexB, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  // --- Geometry / placement state ---
  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let isSmall = W <= 820 || H >= W;
  let Hf = H;
  let Wf = (Hf * 9) / 16;
  let fxRight = Wf;
  let canvasW = W;
  let canvasH = H;
  let gx = Wf / 2;
  let gy = 0.892 * Hf;
  let gw = 0.456 * Wf;
  let gh = (0.892 - 0.547) * Hf;
  let ext = 1;
  let noteWidth = 180;

  function fitHeadlines() {
    if (isSmall) {
      els.headEls.forEach((h) => {
        h.style.fontSize = '';
      });
      return;
    }
    // Room on the right of the glass in RTL
    const glassRightEdge = gx + 0.5 * gw;
    const room = Math.max(240, W - glassRightEdge - 72);
    els.headEls.forEach((h) => {
      h.style.fontSize = '';
      const rect = h.getBoundingClientRect();
      if (rect.width > room && rect.width > 0) {
        const currentPx = parseFloat(getComputedStyle(h).fontSize);
        const scaled = Math.max(36, currentPx * (room / rect.width));
        h.style.fontSize = `${scaled}px`;
      }
    });
  }

  function layoutStage() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    isSmall = W <= 820 || H >= W;

    if (!isSmall) {
      Hf = H;
      Wf = (Hf * 9) / 16;
      // Place glass around 38% from left in RTL so Arabic headlines & card sit cleanly on the right
      fxRight = Math.min(W, Math.max(Wf, 0.38 * W + Wf / 2));
      ext = fxRight / Wf;
      canvasW = Math.min(W, Math.ceil(fxRight));
      canvasH = Math.min(H, Math.ceil(Hf));
    } else {
      Hf = Math.min((W * 16) / 9, 0.84 * H);
      Wf = (Hf * 9) / 16;
      if (Wf >= W) {
        fxRight = (W + Wf) / 2;
        ext = 1;
        canvasW = W;
      } else {
        fxRight = (W + Wf) / 2;
        ext = fxRight / Wf;
        canvasW = Math.min(W, Math.ceil(fxRight));
      }
      canvasH = Math.min(H, Math.ceil(Hf));
    }

    gx = fxRight - Wf / 2;
    gy = 0.892 * Hf;
    gw = 0.456 * Wf;
    gh = (0.892 - 0.547) * Hf;

    els.canvasEl.style.left = '0px';
    els.canvasEl.style.top = '0px';
    els.canvasEl.style.width = `${canvasW}px`;
    els.canvasEl.style.height = `${canvasH}px`;

    const pw = Math.max(1, Math.round(canvasW * DPR));
    const ph = Math.max(1, Math.round(canvasH * DPR));
    if (els.canvasEl.width !== pw || els.canvasEl.height !== ph) {
      els.canvasEl.width = pw;
      els.canvasEl.height = ph;
    }

    // Shadow ellipse under glass base
    const shadowW = 1.35 * gw;
    const shadowH = 0.16 * gw;
    els.shadowEl.style.left = `${gx - 0.68 * gw}px`;
    els.shadowEl.style.top = `${gy - 0.07 * gw}px`;
    els.shadowEl.style.width = `${shadowW}px`;
    els.shadowEl.style.height = `${shadowH}px`;

    fitHeadlines();
    positionNote();
    forceRedraw = true;
  }

  function positionNote() {
    if (!isSmall) {
      // To the right of the glass in RTL, arrow pointing down-left to glass
      const left = Math.min(W - noteWidth - 28, gx + 0.62 * gw);
      const top = Math.max(118, gy - 1.24 * gh);
      els.noteEl.style.left = `${left}px`;
      els.noteEl.style.top = `${top}px`;
    } else {
      const rawLeft = gx + 0.12 * gw;
      const left = Math.max(16, Math.min(W - noteWidth - 16, rawLeft));
      const top = Math.max(92, gy - 1.42 * gh);
      els.noteEl.style.left = `${left}px`;
      els.noteEl.style.top = `${top}px`;
    }
  }

  // --- Still image loader ---
  let stillEmpty: ImageBitmap | null = null;
  let stillDone: ImageBitmap | null = null;

  function loadStill(rawUrl: string, onLoad: (bmp: ImageBitmap) => void) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      createImageBitmap(img)
        .then((bmp) => {
          if (destroyed) {
            bmp.close();
            return;
          }
          onLoad(bmp);
          forceRedraw = true;
        })
        .catch(() => {});
    };
    img.src = proxyStill(rawUrl);
  }

  loadStill(STILL_EMPTY_RAW, (b) => {
    stillEmpty = b;
  });
  loadStill(STILL_DONE_RAW, (b) => {
    stillDone = b;
  });

  // --- Frame cache & LRU ImageBitmap decoder ---
  const slots: (Blob | null)[] = new Array(TOTAL_FRAMES).fill(null);
  let avail = 0;
  let worker: Worker | null = null;
  let workerBlobUrl: string | null = null;
  let retryAttempt = 0;
  let retryTimer: number | null = null;
  let anyFrameArrived = false;

  const MAX_LRU = 72;
  const MAX_DECODE_INFLIGHT = 8;
  const bmpCache = new Map<number, ImageBitmap>();
  const decodingSet = new Set<number>();
  let currentOnScreenA = -1;
  let currentOnScreenB = -1;

  function touchCache(idx: number): ImageBitmap | undefined {
    const bmp = bmpCache.get(idx);
    if (bmp) {
      bmpCache.delete(idx);
      bmpCache.set(idx, bmp);
    }
    return bmp;
  }

  function evictIfNeeded() {
    while (bmpCache.size > MAX_LRU) {
      let evicted = false;
      for (const [k, v] of bmpCache) {
        if (k !== currentOnScreenA && k !== currentOnScreenB) {
          bmpCache.delete(k);
          try {
            v.close();
          } catch {}
          evicted = true;
          break;
        }
      }
      if (!evicted) break;
    }
  }

  function requestDecode(idx: number) {
    if (idx < 0 || idx >= TOTAL_FRAMES) return;
    if (bmpCache.has(idx) || decodingSet.has(idx)) return;
    const blob = slots[idx];
    if (!blob) return;
    if (decodingSet.size >= MAX_DECODE_INFLIGHT) return;

    decodingSet.add(idx);
    createImageBitmap(blob)
      .then((bmp) => {
        decodingSet.delete(idx);
        if (destroyed) {
          bmp.close();
          return;
        }
        bmpCache.set(idx, bmp);
        evictIfNeeded();
        forceRedraw = true;
      })
      .catch(() => {
        decodingSet.delete(idx);
      });
  }

  function pumpDecodes(centerFrame: number, direction: number) {
    if (avail <= 2) return;
    const dir = direction >= 0 ? 1 : -1;
    const candidates: number[] = [centerFrame, centerFrame + 1];
    for (let step = 1; step <= 24; step++) {
      candidates.push(centerFrame + dir * step);
    }
    for (let back = 1; back <= 3; back++) {
      candidates.push(centerFrame - dir * back);
    }
    for (const c of candidates) {
      if (decodingSet.size >= MAX_DECODE_INFLIGHT) break;
      if (c >= 0 && c < avail) requestDecode(c);
    }
  }

  function startFrameWorker() {
    if (destroyed || reducedMotion) return;
    if (typeof VideoDecoder === 'undefined' || typeof OffscreenCanvas === 'undefined') return;

    const ch = Math.max(640, Math.min(1920, Math.ceil((Hf * DPR) / 64) * 64));
    const cw = Math.round(((ch * 9) / 16) / 2) * 2;

    if (!workerBlobUrl) {
      workerBlobUrl = URL.createObjectURL(
        new Blob([buildWorkerSource()], { type: 'application/javascript' })
      );
    }

    worker = new Worker(workerBlobUrl);
    worker.onmessage = (ev) => {
      if (destroyed) return;
      const d = ev.data;
      if (d.blob && typeof d.i === 'number') {
        anyFrameArrived = true;
        slots[d.i] = d.blob;
        while (avail < TOTAL_FRAMES && slots[avail] !== null) {
          avail++;
        }
        if (d.i < 6) requestDecode(d.i);
      } else if (d.error) {
        handleWorkerError();
      }
    };
    worker.onerror = () => handleWorkerError();
    worker.postMessage({ clipA: CLIP_A_URL, clipB: CLIP_B_URL, cw, ch });
  }

  function handleWorkerError() {
    if (worker) {
      try {
        worker.terminate();
      } catch {}
      worker = null;
    }
    if (!anyFrameArrived && retryAttempt < 3 && !destroyed) {
      retryAttempt++;
      const delay = retryAttempt * 1500;
      retryTimer = window.setTimeout(startFrameWorker, delay);
    }
  }

  // --- WebGL Draw State (skip unchanged draws & unchanged texture uploads) ---
  let uploadedBmpA: ImageBitmap | null = null;
  let uploadedBmpB: ImageBitmap | null = null;
  let lastDrawA: ImageBitmap | null = null;
  let lastDrawB: ImageBitmap | null = null;
  let lastDrawMixQ = -1;
  let forceRedraw = true;

  function drawBitmaps(bmpA: ImageBitmap | null, bmpB: ImageBitmap | null, mix: number) {
    if (!gl || !prog || !bmpA) return;
    const b = bmpB || bmpA;
    const mixQ = Math.round(mix * 16);
    if (!forceRedraw && bmpA === lastDrawA && b === lastDrawB && mixQ === lastDrawMixQ) {
      return;
    }

    gl.viewport(0, 0, els.canvasEl.width, els.canvasEl.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);

    if (bmpA !== uploadedBmpA) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texA);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmpA);
      uploadedBmpA = bmpA;
    }

    if (b !== uploadedBmpB) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texB);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      uploadedBmpB = b;
    }

    gl.uniform2f(uniforms.uTexelA, 1 / bmpA.width, 1 / bmpA.height);
    gl.uniform2f(uniforms.uTexelB, 1 / b.width, 1 / b.height);
    gl.uniform1f(uniforms.uMix, mixQ / 16);
    gl.uniform1f(uniforms.uCanvasW, canvasW);
    gl.uniform1f(uniforms.uCanvasH, canvasH);
    gl.uniform1f(uniforms.uFxRight, fxRight);
    gl.uniform1f(uniforms.uWf, Wf);
    gl.uniform1f(uniforms.uHf, Hf);
    // u = 0 is at fxRight (right edge of frame on screen)
    const fadeStart = fxRight < W - 1 ? 0.01 : 0.002;
    // u = 1 is extended off the left screen edge when ext > 1.001
    const fadeEnd = ext > 1.001 ? 0.0 : 0.002;
    gl.uniform1f(uniforms.uFadeStart, fadeStart);
    gl.uniform1f(uniforms.uFadeEnd, fadeEnd);
    gl.uniform1f(uniforms.uFadeTop, 0.002);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    lastDrawA = bmpA;
    lastDrawB = b;
    lastDrawMixQ = mixQ;
    forceRedraw = false;
  }

  // --- IntersectionObserver for .story-pin reveals ---
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.35 }
  );

  els.pinEls.forEach((p) => {
    if (reducedMotion) {
      p.classList.add('in');
    } else {
      observer.observe(p);
    }
  });

  // --- Animation Loop ---
  let currentT = 0;
  let lastNow = performance.now();
  let lastNoteText = '';
  let lastDirection = 1;
  let rafId = 0;

  layoutStage();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!destroyed) fitHeadlines();
    });
  }
  startFrameWorker();

  const onResize = () => layoutStage();
  window.addEventListener('resize', onResize, { passive: true });

  function tick(now: number) {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);

    if (lenis) lenis.raf(now);

    const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const vh = Math.max(1, window.innerHeight);
    const v = scrollY / vh;

    // Smooth exit of fixed glass stage once user scrolls past the 4-section story into the shop
    const storyRectBottom = els.storyWrapperEl.offsetTop + els.storyWrapperEl.offsetHeight;
    const storyEndScroll = Math.max(0, storyRectBottom - vh);
    const exitPx = Math.max(0, scrollY - storyEndScroll);

    if (exitPx > vh + 80) {
      if (els.stageEl.style.visibility !== 'hidden') {
        els.stageEl.style.visibility = 'hidden';
      }
      if (els.noteEl.style.opacity !== '0') {
        els.noteEl.style.opacity = '0';
      }
      return;
    } else if (els.stageEl.style.visibility === 'hidden') {
      els.stageEl.style.visibility = 'visible';
    }

    els.stageEl.style.transform = exitPx > 0 ? `translate3d(0, ${-exitPx}px, 0)` : 'none';

    // Product card visibility inside #s4 (v >= 3.15)
    if (v >= 3.15) {
      els.storyCardEl.classList.add('show');
    } else {
      els.storyCardEl.classList.remove('show');
    }

    // Target clip time
    const target = mapScrollToTime(v);
    if (reducedMotion) {
      currentT = target;
    } else {
      const maxAvailTime = avail > 2 ? (avail - 2) / FPS : 0;
      const goal = avail > 2 ? Math.min(target, maxAvailTime) : 0;
      const diff = goal - currentT;
      if (Math.abs(diff) > 0.001) {
        lastDirection = diff >= 0 ? 1 : -1;
      }

      if (Math.abs(diff) < 0.01) {
        const snapT = Math.round(goal * FPS) / FPS;
        currentT += (snapT - currentT) * Math.min(1, 12 * dt);
      } else {
        let step = diff * (1 - Math.exp(-9 * dt));
        const maxStep = 4 * dt;
        if (step > maxStep) step = maxStep;
        else if (step < -maxStep) step = -maxStep;
        currentT += step;
      }
      currentT = Math.max(0, Math.min(CLIP_END_TIME, currentT));
    }

    // Update Arabic Ruqaa handwritten step note
    const noteTime = reducedMotion ? target : currentT;
    let activeCue: NoteCue | null = null;
    for (let i = 0; i < ARABIC_NOTES.length; i++) {
      const c = ARABIC_NOTES[i];
      if (noteTime >= c.from - 0.05 && noteTime <= c.to) {
        activeCue = c;
        break;
      }
    }

    const exitNoteFade = exitPx > 0 ? Math.max(0, 1 - exitPx / 150) : 1;

    if (activeCue && exitNoteFade > 0.01) {
      if (activeCue.text !== lastNoteText) {
        lastNoteText = activeCue.text;
        els.noteTextEl.textContent = activeCue.text;
        noteWidth = els.noteEl.getBoundingClientRect().width || 180;
        positionNote();
      }
      const fadeIn = (noteTime - activeCue.from + 0.05) / 0.35;
      const fadeOut = (activeCue.to - noteTime) / 0.3;
      const op = Math.max(0, Math.min(1, fadeIn, fadeOut)) * exitNoteFade;
      els.noteEl.style.opacity = op.toFixed(3);
    } else if (els.noteEl.style.opacity !== '0') {
      els.noteEl.style.opacity = '0';
    }

    // Render frame to WebGL2 canvas
    if (reducedMotion || avail <= 2) {
      const useDone = target >= CLIP_NOMINAL_END - 0.3;
      const bmp = useDone ? stillDone || stillEmpty : stillEmpty;
      drawBitmaps(bmp, bmp, 0);
    } else {
      const exactF = Math.max(0, Math.min(TOTAL_FRAMES - 1, currentT * FPS));
      const i0 = Math.floor(exactF);
      const i1 = Math.min(TOTAL_FRAMES - 1, i0 + 1);
      const frac = exactF - i0;

      pumpDecodes(i0, lastDirection);

      const bmp0 = touchCache(i0);
      const bmp1 = touchCache(i1);
      if (bmp0 && bmp1) {
        currentOnScreenA = i0;
        currentOnScreenB = i1;
        drawBitmaps(bmp0, bmp1, frac);
      } else if (bmp0) {
        currentOnScreenA = i0;
        currentOnScreenB = i0;
        drawBitmaps(bmp0, bmp0, 0);
      } else if (!lastDrawA) {
        const useDone = target >= CLIP_NOMINAL_END - 0.3;
        const fallbackBmp = useDone ? stillDone || stillEmpty : stillEmpty;
        drawBitmaps(fallbackBmp, fallbackBmp, 0);
      }
    }
  }

  rafId = requestAnimationFrame(tick);

  return {
    scrollToTarget(target, duration = 2) {
      if (lenis && !reducedMotion) {
        lenis.scrollTo(target, { duration });
      } else if (typeof target === 'string') {
        const node = document.querySelector(target);
        node?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      } else if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    pauseScroll() {
      lenis?.stop();
    },
    resumeScroll() {
      lenis?.start();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (lenisWaitTimer) clearTimeout(lenisWaitTimer);
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener('resize', onResize);
      observer.disconnect();
      lenis?.destroy();
      if (worker) {
        try {
          worker.terminate();
        } catch {}
      }
      if (workerBlobUrl) URL.revokeObjectURL(workerBlobUrl);
      for (const bmp of bmpCache.values()) {
        try {
          bmp.close();
        } catch {}
      }
      bmpCache.clear();
      try {
        stillEmpty?.close();
      } catch {}
      try {
        stillDone?.close();
      } catch {}
    },
  };
}
