/**
 * A small neural network, written out by hand: (x, y) in, colour out.
 * Fourier features → 40 tanh → 40 tanh → 3 sigmoid, trained with Adam.
 * It never sees the picture whole, only random points of it.
 */
const FREQS = 22
const IN = 2 + FREQS * 2
const H = 40

class Layer {
  w: Float32Array; b: Float32Array; gw: Float32Array; gb: Float32Array
  private mw: Float32Array; private vw: Float32Array; private mb: Float32Array; private vb: Float32Array
  out: Float32Array; delta: Float32Array
  constructor(readonly n: number, readonly m: number) {
    this.w = Float32Array.from({ length: n * m }, () => (Math.random() * 2 - 1) * Math.sqrt(3 / n))
    this.b = new Float32Array(m); this.gw = new Float32Array(n * m); this.gb = new Float32Array(m)
    this.mw = new Float32Array(n * m); this.vw = new Float32Array(n * m)
    this.mb = new Float32Array(m); this.vb = new Float32Array(m)
    this.out = new Float32Array(m); this.delta = new Float32Array(m)
  }
  forward(x: Float32Array, last: boolean) {
    const { n, m, w, b, out } = this
    for (let j = 0; j < m; j++) {
      let s = b[j]
      for (let i = 0, k = j * n; i < n; i++, k++) s += w[k] * x[i]
      out[j] = last ? 1 / (1 + Math.exp(-s)) : Math.tanh(s)
    }
    return out
  }
  /** Adds this sample's gradient and, if asked, passes the error down to the layer below. */
  backward(x: Float32Array, below?: Layer) {
    const { n, m, w, delta, gw, gb } = this
    if (below) below.delta.fill(0)
    for (let j = 0; j < m; j++) {
      const d = delta[j]
      gb[j] += d
      for (let i = 0, k = j * n; i < n; i++, k++) {
        gw[k] += d * x[i]
        if (below) below.delta[i] += d * w[k]
      }
    }
    if (below) for (let i = 0; i < n; i++) below.delta[i] *= 1 - x[i] * x[i]
  }
  step(lr: number, t: number, batch: number) {
    const c1 = 1 - 0.9 ** t, c2 = 1 - 0.999 ** t
    const adam = (p: Float32Array, g: Float32Array, m: Float32Array, v: Float32Array) => {
      for (let i = 0; i < p.length; i++) {
        const gi = g[i] / batch
        m[i] = 0.9 * m[i] + 0.1 * gi
        v[i] = 0.999 * v[i] + 0.001 * gi * gi
        p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8)
        g[i] = 0
      }
    }
    adam(this.w, this.gw, this.mw, this.vw)
    adam(this.b, this.gb, this.mb, this.vb)
  }
}

export class Net {
  private f = Float32Array.from({ length: FREQS * 2 }, () => gauss() * 5)
  private x = new Float32Array(IN)
  private l1 = new Layer(IN, H)
  private l2 = new Layer(H, H)
  private l3 = new Layer(H, 3)
  steps = 0
  /** All 3,643 of them, layer by layer. */
  get weights() { return [this.l1, this.l2, this.l3].flatMap((l) => [l.w, l.b]) }

  /** x and y in 0..1. The returned array is reused by the next call. */
  see(px: number, py: number) {
    const { x, f } = this
    x[0] = px * 2 - 1; x[1] = py * 2 - 1
    for (let i = 0; i < FREQS; i++) {
      const a = f[i * 2] * px + f[i * 2 + 1] * py
      x[2 + i * 2] = Math.sin(a); x[3 + i * 2] = Math.cos(a)
    }
    return this.l3.forward(this.l2.forward(this.l1.forward(x, false), false), true)
  }

  /** One batch of random points from the picture. Returns the mean squared error. */
  study(img: ImageData, batch = 96) {
    let loss = 0
    for (let s = 0; s < batch; s++) {
      const ix = (Math.random() * img.width) | 0, iy = (Math.random() * img.height) | 0
      const o = this.see((ix + 0.5) / img.width, (iy + 0.5) / img.height)
      const k = (iy * img.width + ix) * 4
      for (let c = 0; c < 3; c++) {
        const e = o[c] - img.data[k + c] / 255
        loss += e * e
        this.l3.delta[c] = 2 * e * o[c] * (1 - o[c])
      }
      this.l3.backward(this.l2.out, this.l2)
      this.l2.backward(this.l1.out, this.l1)
      this.l1.backward(this.x)
    }
    this.steps++
    const lr = 0.008 / (1 + this.steps / 1500)
    for (const l of [this.l1, this.l2, this.l3]) l.step(lr, this.steps, batch)
    return loss / batch / 3
  }
}

function gauss() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
}
