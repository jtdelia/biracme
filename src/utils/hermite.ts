// Hermite resize - fast image resize/resample using Hermite filter.
// TypeScript version of the original Hermite library

export class Hermite_class {
  private cores: number;
  // private workers_archive: Worker[] = [];
  // private workerBlobURL?: string;

  constructor() {
    this.cores = navigator.hardwareConcurrency || 4;
  }

  /**
   * Returns CPU cores count
   */
  getCores(): number {
    return this.cores;
  }

  /**
   * Hermite resize. Detect cpu count and use best option for user.
   */
  resample_auto(
    canvas: HTMLCanvasElement, 
    width: number, 
    height: number, 
    resize_canvas?: boolean, 
    on_finish?: () => void
  ): void {
    const cores = this.getCores();

    if (!!window.Worker && cores > 1) {
      //workers supported and we have at least 2 cpu cores - using multithreading
      this.resample(canvas, width, height, resize_canvas, on_finish);
    } else {
      //1 cpu version
      this.resample_single(canvas, width, height, true);
      if (on_finish !== undefined) {
        on_finish();
      }
    }
  }

  /**
   * Single threaded Hermite resize
   */
  resample_single(canvas: HTMLCanvasElement, width: number, height: number, resize_canvas?: boolean): void {
    const source = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
    if (!source) return;

    const dest = canvas.getContext('2d')?.createImageData(width, height);
    if (!dest) return;

    this.resizeCanvas(source.data, canvas.width, canvas.height, dest.data, width, height);

    if (resize_canvas !== false) {
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')?.putImageData(dest, 0, 0);
    }
  }

  private resizeCanvas(
    src: Uint8ClampedArray, 
    srcW: number, 
    srcH: number, 
    dest: Uint8ClampedArray, 
    dstW: number, 
    dstH: number
  ): void {
    let ratio_w = srcW / dstW;
    let ratio_h = srcH / dstH;
    let ratio_w_half = Math.ceil(ratio_w / 2);
    let ratio_h_half = Math.ceil(ratio_h / 2);

    for (let j = 0; j < dstH; j++) {
      for (let i = 0; i < dstW; i++) {
        const x2 = (i + j * dstW) * 4;
        let weight = 0;
        let weights = 0;
        let weights_alpha = 0;
        let gx_r = 0;
        let gx_g = 0;
        let gx_b = 0;
        let gx_a = 0;
        let center_y = j * ratio_h;

        let xx_start = Math.floor(i * ratio_w);
        let xx_stop = Math.min(Math.ceil((i + 1) * ratio_w), srcW);
        let yy_start = Math.floor(j * ratio_h);
        let yy_stop = Math.min(Math.ceil((j + 1) * ratio_h), srcH);

        for (let yy = yy_start; yy < yy_stop; yy++) {
          let dy = Math.abs(center_y - yy) / ratio_h_half;
          let center_x = i * ratio_w;
          let w0 = dy * dy; //pre-calc part of w

          for (let xx = xx_start; xx < xx_stop; xx++) {
            let dx = Math.abs(center_x - xx) / ratio_w_half;
            let w = Math.sqrt(w0 + dx * dx);

            if (w >= 1) {
              //pixel too far
              continue;
            }

            //hermite filter
            weight = 2 * w * w * w - 3 * w * w + 1;
            let pos_x = 4 * (xx + yy * srcW);
            //alpha
            gx_a += weight * src[pos_x + 3];
            weights_alpha += weight;
            //colors
            if (src[pos_x + 3] !== 0) {
              weight = weight * src[pos_x + 3];
              gx_r += weight * src[pos_x];
              gx_g += weight * src[pos_x + 1];
              gx_b += weight * src[pos_x + 2];
              weights += weight;
            }
          }
        }

        dest[x2] = gx_r / weights;
        dest[x2 + 1] = gx_g / weights;
        dest[x2 + 2] = gx_b / weights;
        dest[x2 + 3] = gx_a / weights_alpha;
      }
    }
  }

  private resample(
    canvas: HTMLCanvasElement, 
    width: number, 
    height: number, 
    resize_canvas?: boolean, 
    on_finish?: () => void
  ): void {
    // For simplicity, falling back to single-threaded version
    // Multi-threaded version would require more complex setup with Web Workers
    this.resample_single(canvas, width, height, resize_canvas);
    if (on_finish) {
      on_finish();
    }
  }
}