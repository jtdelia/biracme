import { BFile } from './BFile';
import { DropEvent } from '../types/interfaces';

declare global {
  var birme: any;
  var config: any;
}

export class Birme {
  files: BFile[] = [];
  files_to_add: BFile[] = [];
  output_zip: boolean = false;
  zip: JSZip;
  file_counter: number = 0;
  selected_holder: JQuery<HTMLElement> | null = null;
  mask_pattern: HTMLImageElement;
  masonry: Masonry;

  constructor() {
    this.zip = new JSZip();
    this.mask_pattern = new Image();
    this.mask_pattern.src = "static/images/stripes-light.png";
    this.masonry = new Masonry(".tiles-holder", {
      transitionDuration: 0,
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    let drop_area = document.querySelector("body")!;
    drop_area.addEventListener("drop", (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      this.add_all(e as unknown as DropEvent);
    });
    drop_area.addEventListener("dragover", (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
    });
    drop_area.addEventListener("dragenter", (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
    });
    
    document.querySelector(".tiles-holder")?.addEventListener("scroll", () => this.preview_visible(false));
    window.addEventListener("resize", () => this.preview_visible(true));
    window.addEventListener("mouseup", () => $(document).off("mousemove"));
  }

  add_all(e: DropEvent): void {
    this.files_to_add = [];
    let _files = e["dataTransfer"] ? e.dataTransfer!.files : e.target!.files;
    
    for (let i = 0; i < _files.length; i++) {
      let f = new BFile(_files[i], this.files.length);
      if (f.is_supported) {
        this.files.push(f);
        this.files_to_add.push(f);
      }
    }
    
    config.toggle_convert_to_jpeg();
    $("body").addClass("not-empty");
    this.add_one();
  }

  add_one(): void {
    let f = this.files_to_add.shift();
    if (!f) {
      setTimeout(() => {
        this.preview_visible(false);
      }, 500);
      return;
    }
    
    let ele = `
    <div class="tile">
        <div class="image-holder">
              <div class="btn-delete">x</div>
              <canvas class="image-mask"></canvas>
          </div>
          <p>${f.truncated_filename}</p>
           <textarea class="caption-input form-control form-control-sm" placeholder="Caption" rows="3"></textarea>
      </div>`;
    
    $(".tiles-holder").append(ele);
    let dom_ele = document.querySelector(".tile:last-child")!;
    this.masonry.appended(dom_ele);
    let holder = $(dom_ele.querySelector(".image-holder")!);
    // Caption input binding
    const captionInput = dom_ele.querySelector('.caption-input') as HTMLTextAreaElement;
    if (captionInput) {
      captionInput.addEventListener('input', () => {
        f.caption = captionInput.value;
      });
    }
    
    f.read((img: HTMLImageElement) => {
      holder.append(img);
      this.add_one();
    });
    
    holder.data("file", f);
    holder.on("mousedown", this._image_mousedown);
    holder.children(".btn-delete").on("click", this.remove_one);
    this.masonry.layout();
  }

  remove_one(event: Event): void {
    let holder = $(event.target as HTMLElement).closest(".image-holder");
    for (let i = 0; i < birme.files.length; i++) {
      if (birme.files[i] === holder.data("file")) {
        birme.files.splice(i, 1);
        break;
      }
    }
    birme.masonry.remove(holder.parent().get(0)!);
    holder.parent().detach();
    if (birme.files.length === 0) {
      $("body").removeClass("not-empty");
    } else {
      birme.masonry.layout();
    }
  }

  preview_visible(force_update: boolean = false): void {
    this.masonry.layout();
    let tiles = document.querySelectorAll(".tile");
    let holder = document.querySelector(".tiles-holder")!;
    
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i] as HTMLElement;
      if (tile.offsetTop + (tile as HTMLElement).offsetHeight - holder.scrollTop > 0 && 
          tile.offsetTop - holder.scrollTop < (holder as HTMLElement).offsetHeight) {
        this.preview_one(tile, this.files[i], force_update);
      }
    }
  }

  private preview_one(holder: HTMLElement, file: BFile, force_update: boolean): void {
    const mask = holder.querySelector(".image-mask") as HTMLCanvasElement;
    if (!force_update && mask.getAttribute("width") !== null) {
      return;
    }
    
    var img = holder.querySelector("img") as HTMLImageElement;
    const tw = config.target_width;
    const th = config.target_height;
    const fx = file.focal_x;
    const fy = file.focal_y;
    const w = img.offsetWidth;
    const h = img.offsetHeight;
    let nw = w;
    let nh = h;
    
    if (!(config.auto_width || config.auto_height || config.no_resize)) {
      nw = tw * Math.min(w / tw, h / th);
      nh = th * Math.min(w / tw, h / th);
    }

    mask.width = w;
    mask.height = h;

    const ctx = mask.getContext("2d")!;
    ctx.fillStyle = ctx.createPattern(this.mask_pattern, "repeat")!;
    ctx.fillRect(0, 0, w, h);
    ctx.clearRect((w - nw) * fx, (h - nh) * fy, nw, nh);
    
    if (config.border_width > 0) {
      let border_width = Math.max(2, Math.round((config.border_width * w) / tw));
      ctx.strokeStyle = config.border_color;
      ctx.lineWidth = border_width;
      ctx.strokeRect((w - nw) * fx + border_width / 2, (h - nh) * fy + border_width / 2, nw - border_width, nh - border_width);
    }
  }

  save_all(output_zip: boolean): void {
    this.show_modal("loading");
    this.output_zip = output_zip;
    this.zip = new JSZip();
    this.files_to_save = this.files.slice(0);
    this.save_one();
  }

  private files_to_save: BFile[] = [];

  private save_zip(b: Blob, filename: string, caption?: string): void {
    // Add image file
    this.zip.file(filename, b, { base64: true });
    // Add caption file only if caption has content
    if (caption && caption.trim().length > 0) {
      this.zip.file(filename.replace(/\.[^.]+$/, '.txt'), caption);
    }
    // Finalize or continue
    if (this.files_to_save.length === 0) {
      let w = config.auto_width ? "auto" : config.target_width.toString();
      let h = config.auto_height ? "auto" : config.target_height.toString();
      this.zip.generateAsync({ type: "blob" }).then((content: Blob) => {
        saveAs(content, `birme-${w}x${h}.zip`);
        this.hide_modal();
      });
    } else {
      this.save_one();
    }
  }

  private save_one(): void {
    if (this.files_to_save.length === 0) {
      this.hide_modal();
      return;
    }
    let f = this.files_to_save.shift()!;
    loadImage(f.path as any, (img: HTMLImageElement | HTMLCanvasElement) => {
      if (img instanceof HTMLImageElement) {
        this.process_image(img, f);
      }
    }, { orientation: 1 });
  }

  private process_image(img: HTMLImageElement, file: BFile): void {
    let tw = config.target_width;
    let th = config.target_height;

    const fx = file.focal_x;
    const fy = file.focal_y;

    const iw = img.width;
    const ih = img.height;

    if (config.no_resize) {
      tw = file.width!;
      th = file.height!;
    } else if (config.auto_width) {
      tw = (img.width * th) / ih;
    } else if (config.auto_height) {
      th = (img.height * tw) / iw;
    }

    let scale = Math.min(iw / tw, ih / th);
    let srcw = tw * scale;
    let srch = th * scale;

    let smoothingEnabled = true;
    let smoothingQuality: "low" | "medium" | "high" = "high";

    switch (config.quality_preset) {
      case "low":
      case "medium":
      case "high":
        smoothingEnabled = true;
        smoothingQuality = config.quality_preset;
        break;
      case "disabled":
        smoothingEnabled = false;
        break;
      case "hermite":
        smoothingEnabled = false;
        break;
      default:
        console.error(`FATAL ERROR: Unexpected quality_preset=${config.quality_preset}, try re-selecting your chosen downscale quality preset in settings!`);
        throw new Error(`FATAL ERROR: Unexpected quality_preset=${config.quality_preset} :(`);
    }

    // Handle Hermite processing
    if (config.quality_preset === "hermite") {
      this.process_with_hermite(img, file, tw, th, srcw, srch, fx, fy, iw, ih);
      return;
    }

    // Standard canvas processing
    this.process_with_canvas(img, file, tw, th, srcw, srch, fx, fy, iw, ih, smoothingEnabled, smoothingQuality);
  }

  private process_with_hermite(
    img: HTMLImageElement, 
    file: BFile, 
    tw: number, 
    th: number, 
    srcw: number, 
    srch: number, 
    fx: number, 
    fy: number, 
    iw: number, 
    ih: number
  ): void {
    let canvasHermite = document.createElement("canvas");
    let ctxHermite = canvasHermite.getContext("2d")!;

    //prepare canvas
    canvasHermite.width = srcw;
    canvasHermite.height = srch;
    
    //crop image based on focal selection (at full resolution)
    ctxHermite.drawImage(img, (iw - srcw) * fx, (ih - srch) * fy, srcw, srch, 0, 0, srcw, srch);

    // Use Hermite library for image downscaling
    var HERMITE = new Hermite_class();
    HERMITE.resample_single(canvasHermite, tw, th, true);

    const new_filename = file.base_name + "." + file.output_format.ext;
    if (this.output_zip) {
     canvasHermite.toBlob(b => {
          this.save_zip(b!, new_filename, file.caption);
        }, file.output_format.format);
    } else {
       canvasHermite.toBlob(
         b => {
             saveAs(b!, new_filename);
             // Save caption file alongside image only if caption has content
             if (file.caption && file.caption.trim().length > 0) {
               const captionBlob = new Blob([file.caption], { type: 'text/plain' });
               saveAs(captionBlob, new_filename.replace(/\.[^.]+$/, '.txt'));
             }
             this.save_one();
         },
         file.output_format.format
       );
    }
  }

  private process_with_canvas(
    img: HTMLImageElement, 
    file: BFile, 
    tw: number, 
    th: number, 
    srcw: number, 
    srch: number, 
    fx: number, 
    fy: number, 
    iw: number, 
    ih: number,
    smoothingEnabled: boolean,
    smoothingQuality: "low" | "medium" | "high"
  ): void {
    let canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    let con = canvas.getContext("2d")!;

    // UTILIZE SEMI-SMART IMAGE DOWNSAMPLING
    con.imageSmoothingEnabled = smoothingEnabled;
    con.imageSmoothingQuality = smoothingQuality;

    let output = file.output_format;
    // Draw a white background for transparent images
    if (output.format === "image/jpeg" && !file.is_jpeg) {
      con.fillStyle = "white";
      con.fillRect(0, 0, tw, th);
    }
    
    /*******************************************
     * Border
     ******************************************/
    let hw = 0;
    if (config.border_width > 0) {
      con.lineWidth = config.border_width;
      con.strokeStyle = config.border_color;
      hw = config.border_width / 2;
      con.strokeRect(hw, hw, tw - hw * 2, th - hw * 2);
    }
    
    /*******************************************
     * Image after the border
     ******************************************/
    con.drawImage(img, (iw - srcw) * fx, (ih - srch) * fy, srcw, srch,
                       hw, hw, tw - hw * 2, th - hw * 2);
    
    // Watermarking
    this.apply_watermark(con, tw, th);
    
    let new_filename = this.generate_filename(file, output);
    let quality = this.calculate_quality(output);

    if (this.output_zip) {
       if (quality > 0) {
         canvas.toBlob(b => {
           this.save_zip(b!, new_filename, file.caption);
         }, output.format, quality);
       } else {
         canvas.toBlob(b => {
           this.save_zip(b!, new_filename, file.caption);
         }, output.format);
       }
    } else {
       if (quality > 0) {
         canvas.toBlob(
           b => {
             saveAs(b!, new_filename);
             // Save caption file alongside image only if caption has content
             if (file.caption && file.caption.trim().length > 0) {
               const captionBlob = new Blob([file.caption], { type: 'text/plain' });
               saveAs(captionBlob, new_filename.replace(/\.[^.]+$/, '.txt'));
             }
             this.save_one();
           },
           output.format,
           quality
         );
       } else {
         canvas.toBlob(
           b => {
             saveAs(b!, new_filename);
             // Save caption file alongside image only if caption has content
             if (file.caption && file.caption.trim().length > 0) {
               const captionBlob = new Blob([file.caption], { type: 'text/plain' });
               saveAs(captionBlob, new_filename.replace(/\.[^.]+$/, '.txt'));
             }
             this.save_one();
           },
           output.format
         );
       }
    }
  }

  private apply_watermark(con: CanvasRenderingContext2D, tw: number, th: number): void {
    if (config.wm_text) {  // ENGAGE WATERMARKING TEXT
      con.font = config.wm_size + "px " + config.map_font(config.wm_font);
      con.textBaseline = "top";
      con.textAlign = "right";
      con.fillStyle = "rgba(255,255,255,0.8)";
      con.shadowOffsetY = 2;
      con.shadowBlur = 5;
      con.shadowColor = "rgba(0,0,0,0.8)";
      con.fillText(config.wm_text, tw - 10, th - config.wm_size - 10);
    } else if (config.wm_image) {  // ENGAGE WATERMARKING IMAGE
      con.drawImage(config.wm_image, tw - (config.wm_image_width || 0) - 10, th - 10 - (config.wm_image_height || 0));
    }
  }

  private generate_filename(file: BFile, output: { ext: string }): string {
    let new_filename: string;
    
    if (config.rename) {
      if (config.rename.indexOf('ORIGINAL-NAME') > -1) {
        new_filename = config.rename.replace('ORIGINAL-NAME', file.base_name);
        if (new_filename.toLowerCase().indexOf('.' + output.ext) === -1) {
          new_filename += '.' + output.ext;
        }
      } else {
        let filename = config.rename.toLowerCase();
        var pattern = new RegExp("x{2,}");
        var result = pattern.exec(filename);
        if (!result) {
          pattern = new RegExp("x+");
          result = pattern.exec(filename);
        }
        if (!result) {
          alert('Sorry the filename pattern cannot be recognized.\nPlease try something like "image-xxx".');
          return '';
        }
        let front = filename.substr(0, result.index);
        let end = filename.substr(result.index + result[0].length);
        let index = config.rename_start + "";
        config.rename_start++;
        new_filename = front + index.padStart(result[0].length, "0") + end;
        new_filename = new_filename.replace(/(\.jpe?g)|(\.png)/i, "");
        new_filename += "." + output.ext;
        config.update_url();
        $("#rename_start").val(config.rename_start);
      }
    } else {
      new_filename = file.base_name + "." + output.ext;
    }
    
    return new_filename;
  }

  private calculate_quality(output: { format: string }): number {
    let quality = 92;
    if (output.format === "image/jpeg") {
      quality = config.quality_jpeg / 100;
    } else if (output.format === "image/webp") {
      quality = config.quality_webp / 100;
    } else if (output.format === "image/png") {
      quality = -1;
    }
    return quality;
  }

  show_section(section: string, jump: boolean = false): void {
    let ty = $(".section-" + section).offset()!.top - $("nav").height()! - 13;
    if (jump) {
      $("html,body").scrollTop(ty);
    } else {
      $("html,body").animate({
        scrollTop: ty,
      });
    }
  }

  show_modal(name: string): void {
    $(".modal").addClass("show-" + name);
  }

  hide_modal(): void {
    $(".modal").removeClass("show-loading");
    $(".modal").removeClass("show-wm");
  }

  private _image_mousedown(event: JQuery.Event): void {
    if (config.auto_width || config.auto_height) return;
    let holder = $((event as any).originalEvent?.target as HTMLElement);
    if (!holder.hasClass("image-holder")) {
      holder = holder.closest(".image-holder");
    }
    let file = holder.data("file") as BFile;
    holder.data("x", event.clientX as number);
    holder.data("y", event.clientY as number);

    holder.data("fx", (file.fx || 0.5).toString());
    holder.data("fy", (file.fy || 0.5).toString());
    birme.selected_holder = holder;
    $(document).off("mousemove");
    $(document).on("mousemove", birme._image_mousemove);
  }

  // @ts-ignore: Event handler for focal point adjustment
  private _image_mousemove(event: JQuery.Event): void {
    let holder = birme.selected_holder!;
    let file = holder.data("file") as BFile;

    let x = event.clientX || 0;
    let y = event.clientY || 0;
    let ox = parseFloat(holder.data("x") as string) || 0;
    let oy = parseFloat(holder.data("y") as string) || 0;

    let fx = parseFloat(holder.data("fx") as string) || 0;
    let fy = parseFloat(holder.data("fy") as string) || 0;

    let new_fx = fx + ((x - ox) / holder.width()!) * 2;
    let new_fy = fy + ((y - oy) / holder.height()!) * 2;

    new_fx = Math.max(0, Math.min(1, new_fx));
    new_fy = Math.max(0, Math.min(1, new_fy));

    file.fx = new_fx;
    file.fy = new_fy;
    file.is_custom_focal = true;

    if (new_fx !== fx || new_fy !== fy) {
      birme.preview_one(holder.get(0)!, file, true);
    }
  }

  // @ts-ignore: Utility method for finding holder index
  private _get_holder_index(holder: HTMLElement): number {
    let holders = $(".image-holder");
    for (let i = 0; i < holders.length; i++) {
      if (holders[i] === holder) {
        return i;
      }
    }
    return -1;
  }

  // @ts-ignore: Test image addition utility
  private _add_test_image(n: number, ext: string): void {
    var f = new BFile(
      new File([""], `test-image-${n}.${ext}`), 
      this.files.length, 
      `http://${document.location.host}/static/images/test/${n}.${ext}`
    );
    this.files.push(f);
    this.files_to_add.push(f);
    this.add_one();
  }
}