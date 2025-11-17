// Combined TypeScript entry point - single file approach
// This file includes all classes in one file to avoid module resolution issues

// Extend Window interface for global variables
interface Window {
  BFile: any;
  BConfig: any;
  Birme: any;
  Hermite_class: any;
  birme: any;
  config: any;
  toggleTheme: () => void;
}

// Core interfaces and types
interface ImageFormat {
  ext: string;
  format: string;
}

type QualityPreset = 'low' | 'medium' | 'high' | 'hermite' | 'disabled';
type ImageFormatType = 'preserve' | 'jpeg' | 'webp';
type FontType = 'sans-serif' | 'serif' | 'cursive';
type WatermarkPosition = 'bottom-right';

interface ConfigParameters {
  target_width: number;
  target_height: number;
  no_resize: boolean;
  auto_width: boolean;
  auto_height: boolean;
  focal_x: number;
  focal_y: number;
  auto_focal: boolean;
  image_format: ImageFormatType;
  quality_jpeg: number;
  quality_webp: number;
  rename: string;
  rename_start: number;
  border_width: number;
  border_color: string;
  wm_text: string;
  wm_font: FontType;
  wm_size: number;
  wm_position: WatermarkPosition;
  wm_margin: number;
  quality_preset: QualityPreset;
}

interface BFileData {
  file: File;
  n: number;
  size: number;
  base_name: string;
  extension: string;
  fx: number;
  fy: number;
  is_custom_focal: boolean;
  caption?: string;
  url?: string;
  image?: HTMLImageElement;
  width?: number;
  height?: number;
}

// Watermark settings interface (currently unused but kept for future use)
// interface WatermarkSettings {
//   text: string;
//   font: FontType;
//   size: number;
//   position: WatermarkPosition;
//   margin: number;
//   image?: HTMLImageElement;
//   image_width?: number;
//   image_height?: number;
// }

interface DropEvent {
  dataTransfer?: DataTransfer;
  target?: { files: FileList };
}

interface SmartCropResult {
  topCrop: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}



// Default parameters (same as original)
const default_parameters: ConfigParameters = {
  target_width: 512,
  target_height: 512,
  no_resize: false,
  auto_width: true,
  auto_height: true,
  focal_x: 50,
  focal_y: 50,
  auto_focal: true,
  image_format: "preserve",
  quality_jpeg: 92,
  quality_webp: 50,
  rename: "",
  rename_start: 0,
  border_width: 0,
  border_color: "#000000",
  wm_text: "",
  wm_font: "sans-serif",
  wm_size: 18,
  wm_position: "bottom-right",
  wm_margin: 20,
  quality_preset: "high"
};

// BFile class
class BFile implements BFileData {
  file: File;
  n: number;
  size: number;
  base_name: string;
  extension: string;
  fx: number;
  fy: number;
  is_custom_focal: boolean;
  caption?: string;
  url?: string;
  image?: HTMLImageElement;
  width?: number;
  height?: number;

  constructor(file: File, n: number, url?: string) {
    const dot_index = file.name.lastIndexOf(".");
    this.file = file;
    this.n = n;
    this.size = file.size;
    this.base_name = file.name.substr(0, dot_index);
    this.extension = file.name.substr(dot_index + 1);
    this.fx = this.fy = 0.5;
    this.is_custom_focal = false;
    if (url) this.url = url;
  }

  get output_format(): ImageFormat {
    if ((window as any).config.image_format === "jpeg") {
      return { ext: "jpg", format: "image/jpeg" };
    }
    if ((window as any).config.image_format === "webp") {
      return { ext: "webp", format: "image/webp" };
    }
    // Preserve format
    switch (this.extension.toLowerCase()) {
      case "png":
        return { ext: "png", format: "image/png" };
      case "jpg":
      case "jpeg":
        return { ext: this.extension as string, format: "image/jpeg" };
      case "webp":
        return { ext: "webp", format: "image/webp" };
      default:
        throw new Error(`Unsupported image format: ${this.extension}`);
    }
  }

  auto_focal(callback: (image: HTMLImageElement) => void): void {
    if (!this.image) {
      console.error("Cannot auto_focal: image not loaded");
      callback(new Image());
      return;
    }
    
    (window as any).smartcrop.crop(this.image, { 
      width: Math.min(this.width || 0, this.height || 0),
      height: Math.min(this.width || 0, this.height || 0)
    }).then((result: SmartCropResult) => {
      this.fx = result.topCrop.x / (this.width || 1);
      this.fy = result.topCrop.y / (this.height || 1);
      callback(this.image!);
    });
  }

  get focal_x(): number {
    if (this.is_custom_focal || (window as any).config.auto_focal) {
      return this.fx;
    } else {
      return parseFloat((window as any).config.focal_x) / 100;
    }
  }

  get focal_y(): number {
    if (this.is_custom_focal || (window as any).config.auto_focal) {
      return this.fy;
    } else {
      return parseFloat((window as any).config.focal_y) / 100;
    }
  }
}

// BConfig class
class BConfig {
  parameters: ConfigParameters;

  constructor() {
    this.parameters = { ...default_parameters };
    this.load();
    this.init_events();
  }

  get target_width(): number { return this.parameters.target_width; }
  set target_width(value: number) { this.parameters.target_width = value; }

  get target_height(): number { return this.parameters.target_height; }
  set target_height(value: number) { this.parameters.target_height = value; }

  get no_resize(): boolean { return this.parameters.no_resize; }
  set no_resize(value: boolean) { this.parameters.no_resize = value; }

  get auto_width(): boolean { return this.parameters.auto_width; }
  set auto_width(value: boolean) { this.parameters.auto_width = value; }

  get auto_height(): boolean { return this.parameters.auto_height; }
  set auto_height(value: boolean) { this.parameters.auto_height = value; }

  get focal_x(): number { return this.parameters.focal_x; }
  set focal_x(value: number) { this.parameters.focal_x = value; }

  get focal_y(): number { return this.parameters.focal_y; }
  set focal_y(value: number) { this.parameters.focal_y = value; }

  get auto_focal(): boolean { return this.parameters.auto_focal; }
  set auto_focal(value: boolean) { this.parameters.auto_focal = value; }

  get image_format(): ImageFormatType { return this.parameters.image_format; }
  set image_format(value: ImageFormatType) { this.parameters.image_format = value; }

  get quality_jpeg(): number { return this.parameters.quality_jpeg; }
  set quality_jpeg(value: number) { this.parameters.quality_jpeg = value; }

  get quality_webp(): number { return this.parameters.quality_webp; }
  set quality_webp(value: number) { this.parameters.quality_webp = value; }

  get rename(): string { return this.parameters.rename; }
  set rename(value: string) { this.parameters.rename = value; }

  get rename_start(): number { return this.parameters.rename_start; }
  set rename_start(value: number) { this.parameters.rename_start = value; }

  get border_width(): number { return this.parameters.border_width; }
  set border_width(value: number) { this.parameters.border_width = value; }

  get border_color(): string { return this.parameters.border_color; }
  set border_color(value: string) { this.parameters.border_color = value; }

  get wm_text(): string { return this.parameters.wm_text; }
  set wm_text(value: string) { this.parameters.wm_text = value; }

  get wm_font(): FontType { return this.parameters.wm_font; }
  set wm_font(value: FontType) { this.parameters.wm_font = value; }

  get wm_size(): number { return this.parameters.wm_size; }
  set wm_size(value: number) { this.parameters.wm_size = value; }

  get wm_position(): WatermarkPosition { return this.parameters.wm_position; }
  set wm_position(value: WatermarkPosition) { this.parameters.wm_position = value; }

  get wm_margin(): number { return this.parameters.wm_margin; }
  set wm_margin(value: number) { this.parameters.wm_margin = value; }

  get quality_preset(): QualityPreset { return this.parameters.quality_preset; }
  set quality_preset(value: QualityPreset) { this.parameters.quality_preset = value; }

  // Method to handle inline event handlers from HTML
  update(element: HTMLElement): void {
    const ele = $(element);
    const k = ele.attr("id")!;
    let v: any = ele.val();

    switch (ele.attr("type")) {
      case "number":
        v = parseInt(v as string);
        break;
      case "checkbox":
        v = ele.prop("checked");
        break;
      case "radio":
        v = ele.prop("checked") ? ele.val() : (this as any)[k];
        // For radio buttons, use the name attribute as the key
        const radioName = ele.attr("name")!;
        if (ele.prop("checked")) {
          (this as any)[radioName] = v;
        }
        break;
    }

    // Only set the property directly for non-radio inputs
    if (ele.attr("type") !== "radio") {
      (this as any)[k] = v;
    }

    if (k.startsWith("image_format")) {
      console.log('Image format changed to:', v);
      this.toggle_format();
    }

    if (k === "quality_preset") {
      this.update_quality();
    }

    this.update_focal();
    this.toggle_auto_wh("auto_width", "auto_height");
    this.toggle_auto_wh("auto_height", "auto_width");
    this.calculate_ratio();
    this.toggle_no_resize();
    this.toggle_auto_focal();
    this.update_watermark_preview();

    // Note: preview_visible is called by scroll/resize events
    this.update_url();
  }

  private init_events(): void {
    // Only set up drag/drop and other programmatic events
    // Form events are handled by inline handlers in HTML calling config.update(this)
    
    $(".ratio").on("input", () => {
      this.calculate_ratio();
      this.update_url();
    });



    $("#reset").on("click", () => {
      this.load(true);
    });
  }

  private load(reset = false): void {
    const query_params: { [key: string]: string } = {};
    const query = document.location.search.substring(1);
    const vars = query.split("&");

    for (let i = 0; i < vars.length; i++) {
      const p = vars[i];
      if (p.indexOf("=") === -1) {
        continue;
      }
      const _tempt = p.split("=");
      query_params[_tempt[0]] = this.clean_value(_tempt[1]) as string;
    }

    if (!reset) {
      const old_url = localStorage.getItem("url");

      if ($.isEmptyObject(query_params) && old_url) {
        history.replaceState(null, '', old_url || '');
        this.load(reset);
        return;
      }
    }

    for (const k in default_parameters) {
      const v = default_parameters[k as keyof ConfigParameters];
      if (query_params.hasOwnProperty(k) && !reset) {
        (this as any)[k] = this.parse_value(query_params[k], v);
      } else {
        (this as any)[k] = v;
      }

      if (k === "image_format") {
        this.toggle_format();
      }

      const ele = $("#" + k);
      if (ele.length) {
        switch (ele.attr("type")) {
          case "number":
            ele.val(parseInt(v.toString()));
            break;
          case "checkbox":
            ele.prop("checked", v);
            break;
          default:
            ele.val(v as string | number);
        }
      }
    }

    this.update_focal();
    this.toggle_auto_wh("auto_width", "auto_height");
    this.toggle_auto_wh("auto_height", "auto_width");
    this.calculate_ratio();
    this.toggle_no_resize();
    this.toggle_auto_focal();
    this.update_watermark_preview();

    if (reset) {
      (window as any).birme.preview_visible(true);
      this.update_url();
    }
  }

  private clean_value(v: string): string | boolean | number {
    if (v === "true") return true;
    if (v === "false") return false;
    if (/^\d+$/.test(v)) return parseInt(v);
    return v;
  }

  private parse_value(v: string, original: any): any {
    if (typeof original === "boolean") return v === "true";
    if (typeof original === "number") return parseInt(v);
    return v;
  }

  private toggle_format(): void {
    console.log('toggle_format called, image_format:', this.image_format);
    if (this.image_format === "jpeg") {
      $(".format-jpeg").removeClass("d-none");
      $(".format-webp").addClass("d-none");
    } else if (this.image_format === "webp") {
      $(".format-jpeg").addClass("d-none");
      $(".format-webp").removeClass("d-none");
    } else {
      $(".format-jpeg").addClass("d-none");
      $(".format-webp").addClass("d-none");
    }
  }

  private update_quality(): void {
    switch (this.quality_preset) {
      case "low":
        this.quality_jpeg = 65;
        this.quality_webp = 65;
        break;
      case "medium":
        this.quality_jpeg = 75;
        this.quality_webp = 75;
        break;
      case "high":
        this.quality_jpeg = 85;
        this.quality_webp = 85;
        break;
      case "hermite":
        this.quality_jpeg = 90;
        this.quality_webp = 90;
        break;
      case "disabled":
        this.quality_jpeg = 100;
        this.quality_webp = 100;
        break;
    }
    $("#quality_jpeg").val(this.quality_jpeg);
    $("#quality_webp").val(this.quality_webp);
  }

  private update_focal(): void {
    let n = this.focal_x / 50 + (this.focal_y / 50) * 3 + 1;
    const indicator = $(".anchor-points div:last-child");
    const anchor = $(`.anchor-points div:nth-child(${n})`);
    indicator.css({
      top: anchor.css("top"),
      left: anchor.css("left"),
    });
  }

  private toggle_auto_wh(auto: string, manual: string): void {
    if ((this as any)[auto]) {
      $(`.${auto}`).addClass("d-none");
      $(`.${manual}`).removeClass("d-none");
    } else {
      $(`.${auto}`).removeClass("d-none");
      $(`.${manual}`).addClass("d-none");
    }
  }

  private toggle_no_resize(): void {
    $(".no-resize")
      .siblings()
      .each((_index, s) => {
        if (this.no_resize) {
          s.classList.add("d-none");
        } else {
          s.classList.remove("d-none");
        }
      });
  }

  private toggle_auto_focal(): void {
    if (this.auto_width || this.auto_height || this.no_resize) {
      $(".crop-auto, .crop-align").addClass("d-none");
    } else {
      $(".crop-auto").removeClass("d-none");
      if (this.auto_focal) {
        $(".crop-align").addClass("d-none");
      } else {
        $(".crop-align").removeClass("d-none");
      }
    }
  }

  private calculate_ratio(): void {
    if (this.auto_width || this.auto_height) {
      $(".ratio").addClass("d-none");
      return;
    } else {
      $(".ratio").removeClass("d-none");
    }
    const w = this.target_width;
    const h = this.target_height;
    let gcd = w;
    let b = h;
    while (b !== 0) {
      const t = b;
      b = gcd % b;
      gcd = t;
    }
    const ratio_w = w / gcd;
    const ratio_h = h / gcd;
    $("#ratio_w").val(ratio_w);
    $("#ratio_h").val(ratio_h);
  }

  private update_watermark_preview(): void {
    const wm_text = this.wm_text;
    if (wm_text) {
      $(".watermark-preview").removeClass("d-none");
      $(".watermark-preview span").text(wm_text);
      $(".watermark-preview span").css("font-family", this.map_font(this.wm_font));
      $(".watermark-preview span").css("font-size", this.wm_size + "vw");
      $(".watermark-preview").css("padding", this.wm_margin + "vw");
    } else {
      $(".watermark-preview").addClass("d-none");
    }
  }

  private map_font(f: FontType): string {
    return { 
      cursive: "Meddon", 
      serif: "Times New Roman", 
      "sans-serif": "sans-serif" 
    }[f];
  }

  private update_url(): void {
    const params: string[] = [];
    for (const k in this.parameters) {
      const v = (this.parameters as any)[k];
      if (v !== default_parameters[k as keyof ConfigParameters]) {
        params.push(k + "=" + encodeURIComponent(v.toString()));
      }
    }
    history.replaceState(null, '', "?" + params.join("&"));
    localStorage.setItem("url", document.location.search);
  }

  toggle_convert_to_jpeg(): void {
    // This method exists in original but seems to be empty/placeholder
  }

  set_focal(element: HTMLElement): void {
    const ele = $(element);
    const n = parseInt(ele.attr("data-n")!);
    if (n === 9) {
      return;
    }
    this.focal_x = (n % 3) * 50;
    this.focal_y = Math.floor(n / 3) * 50;
    const indicator = $(".anchor-points div:last-child");
    indicator.css({ top: ele.css("top"), left: ele.css("left") });
    (window as any).birme.preview_visible(true);
    this.update_url();
  }

  toggle_panel(element: HTMLElement): void {
    $(".panel.show .options-holder").slideUp(300);
    $(".panel.show").removeClass("show");

    $(element).parent().addClass("show");
    $(element).next().slideDown(300);
  }

  update_ratio(): void {
    const ratio_w = parseFloat($("#ratio_w").val() as string);
    const ratio_h = parseFloat($("#ratio_h").val() as string);
    
    if (isNaN(ratio_w) || isNaN(ratio_h) || ratio_h === 0) {
      console.warn('Invalid ratio values:', ratio_w, ratio_h);
      return;
    }
    
    const r = ratio_w / ratio_h;
    
    if ((this as any).last_edit === "height") {
      this.target_width = Math.floor(this.target_height * r);
      $("#target_width").val(this.target_width);
    } else {
      this.target_height = Math.floor(this.target_width / r);
      $("#target_height").val(this.target_height);
    }
    this.toggle_auto_focal();
    (window as any).birme.preview_visible(true);
    this.update_url();
  }
}

// Birme class
class Birme {
  files: BFile[] = [];
  files_to_add: BFile[] = [];
  selected_holder?: JQuery<HTMLElement>;
  masonry?: any;
  mask_pattern: HTMLImageElement;

  constructor() {
    // Initialize mask pattern
    this.mask_pattern = new Image();
    this.mask_pattern.src = "static/images/stripes-light.png";
    
    // Initialize masonry
    this.masonry = new (window as any).Masonry(".tiles-holder", {
      transitionDuration: 0,
    });
    
    this.init_events();
  }

  private init_events(): void {
    const drop_area = document.querySelector("body")!;
    drop_area.addEventListener("drop", (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      this.add_all(e);
    });
    drop_area.addEventListener("dragover", (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
    });

    // File input is handled by inline onchange="birme.add_all(event)" in HTML

    $("#clear-all").on("click", () => {
      this.clear_all();
    });

    // Add scroll-based preview like original
    document.querySelector(".tiles-holder")?.addEventListener("scroll", () => this.preview_visible(false));
    window.addEventListener("resize", () => this.preview_visible(true));
    window.addEventListener("mouseup", () => $(document).off("mousemove"));
  }

  add_all(e: any): void {
    console.log('=== add_all called ===');
    console.log('Event type:', e?.type);
    console.log('Event object:', e);
    
    // Handle both drag-drop events and file input change events
    const files = e.dataTransfer ? e.dataTransfer.files : e.target?.files;
    console.log('Files extracted:', files);
    console.log('Number of files:', files?.length);
    
    if (!files) {
      console.warn('No files found in event');
      return;
    }

    this.files_to_add = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      console.log(`File ${i}:`, file.name, file.type, file.size);
      
      if (!file.type.match(/image.*/)) {
        console.warn(`Skipping non-image file: ${file.name} (${file.type})`);
        continue;
      }

      const f = new BFile(file, this.files.length);
      console.log('Created BFile:', f.base_name, f.extension);
      this.files.push(f);
      this.files_to_add.push(f);
    }

    console.log('Files to add:', this.files_to_add.length);
    console.log('Total files in birme:', this.files.length);

    if (this.files_to_add.length > 0) {
      console.log('Starting add_one() process');
      $("body").addClass("not-empty");  // Show tiles-holder via CSS
      this.add_one();
    } else {
      console.warn('No valid image files to add');
    }
  }

  private add_one(): void {
    console.log('=== add_one called ===');
    console.log('Files remaining to add:', this.files_to_add.length);
    
    const f = this.files_to_add.shift();
    if (!f) {
      console.log('No more files to add, calling preview_visible');
      setTimeout(() => {
        this.preview_visible(true);  // force_update = true to render all tiles
      }, 500);
      return;
    }

    console.log('Processing file:', f.base_name, f.extension);

    const tile = $(`
      <div class="tile">
        <div class="image-holder">
          <div class="btn-delete">x</div>
          <canvas class="image-mask"/>
        </div>
        <p>${f.base_name}.${f.extension}</p>
        <textarea class="caption-input form-control form-control-sm" placeholder="Caption" rows="3"></textarea>
      </div>
    `);

    console.log('Created tile element');
    $(".tiles-holder").append(tile);
    console.log('Appended tile to .tiles-holder');
    
    // Notify masonry about the new element
    const domTile = document.querySelector(".tile:last-child");
    if (this.masonry && domTile) {
      console.log('Calling masonry.appended for new tile');
      this.masonry.appended(domTile);
    }
    
    const holder = tile.find(".image-holder");
    console.log('Found image holder:', holder.length);
    
    // Load the image
    console.log('Calling loadImage for:', f.file.name);
    (window as any).loadImage(f.file, (img: any) => {
      console.log('loadImage callback received');
      console.log('Image result:', img);
      console.log('Image type:', img?.type);
      
      if (img.type === "error") {
        console.error("Error loading image:", f.file.name);
        this.add_one();
        return;
      }
      
      f.image = img;
      f.width = img.width;
      f.height = img.height;
      console.log('Image loaded:', f.width, 'x', f.height);
      
      // CRITICAL: Append the img element to the holder (like original JS)
      console.log('Appending img to holder');
      holder.append(img);
      
      // Auto-detect focal point if enabled
      const autoFocalEnabled = (window as any).config.auto_focal;
      console.log('Auto focal enabled:', autoFocalEnabled);
      
      if (autoFocalEnabled) {
        console.log('Calling auto_focal');
        f.auto_focal(() => {
          console.log('auto_focal callback completed');
          this.add_one();
        });
      } else {
        console.log('Skipping auto_focal, moving to next file');
        this.add_one();
      }
    });

    holder.data("file", f);
    console.log('Set file data on holder');
    
    holder.find(".btn-delete").on("click", () => {
      this.remove_one(holder);
    });

    const captionInput = tile.find('.caption-input');
    captionInput.on('input', () => {
      f.caption = (captionInput.val() as string) || '';
    });

    holder.on("mousedown", (e: any) => {
      this._image_mousedown(e);
    });

    console.log('Calling update_masonry');
    this.update_masonry();
  }

  private remove_one(holder: JQuery<HTMLElement>): void {
    const file = holder.data("file") as BFile;
    const index = this.files.indexOf(file);
    if (index > -1) {
      this.files.splice(index, 1);
    }
    holder.closest(".tile").remove();
    this.preview_visible(false);
    this.update_masonry();
  }

  private clear_all(): void {
    this.files = [];
    $(".tiles-holder").empty();
    $("body").removeClass("not-empty");  // Hide tiles-holder via CSS
    this.preview_visible(false);
  }

  private _image_mousedown(event: any): void {
    if ((window as any).config.auto_width || (window as any).config.auto_height) return;
    let holder = $(event.originalEvent.target);
    if (!holder.hasClass("image-holder")) {
      holder = holder.closest(".image-holder");
    }
    const file = holder.data("file") as BFile;
    holder.data("x", event.clientX);
    holder.data("y", event.clientY);

    holder.data("fx", file.fx);
    holder.data("fy", file.fy);
    this.selected_holder = holder;
    $(document).off("mousemove");
    $(document).on("mousemove", (e: any) => this._image_mousemove(e));
  }

  private _image_mousemove(event: any): void {
    const holder = this.selected_holder!;
    const file = holder.data("file") as BFile;

    const x = event.clientX || 0;
    const y = event.clientY || 0;
    const ox = parseFloat(holder.data("x") as string) || 0;
    const oy = parseFloat(holder.data("y") as string) || 0;

    const fx = parseFloat(holder.data("fx") as string) || 0;
    const fy = parseFloat(holder.data("fy") as string) || 0;

    const holderWidth = holder.width() || 1;
    const holderHeight = holder.height() || 1;
    const new_fx = fx + ((x - ox) / holderWidth) * 2;
    const new_fy = fy + ((y - oy) / holderHeight) * 2;

    file.fx = Math.max(0, Math.min(1, new_fx));
    file.fy = Math.max(0, Math.min(1, new_fy));
    file.is_custom_focal = true;

    this.preview_one(holder.closest(".tile")[0]!, file, true);
  }

  // Enable focal point selection via click (currently unused but available for future use)
  // private enable_focal_selection(holder: JQuery<HTMLElement>): void {
  //   const file = holder.data("file") as BFile;
  //   holder.addClass("focal-selection");
  //   holder.find(".image-mask").css("cursor", "crosshair");

  //   holder.on("click", (event: JQuery.Event) => {
  //     const rect = holder.find(".image-mask")[0].getBoundingClientRect();
  //     const x = ((event.clientX! - rect.left) / rect.width);
  //     const y = ((event.clientY! - rect.top) / rect.height);
  //     
  //     file.fx = Math.max(0, Math.min(1, x));
  //     file.fy = Math.max(0, Math.min(1, y));
  //     file.is_custom_focal = true;

  //     this.disable_focal_selection(holder);
  //     this.preview_one(holder[0], file, true);
  //   });
  // }

  // private disable_focal_selection(holder: JQuery<HTMLElement>): void {
  //   holder.removeClass("focal-selection");
  //   holder.find(".image-mask").css("cursor", "default");
  //   holder.off("click");
  // }

  preview_visible(force_update: boolean = false): void {
    console.log('=== preview_visible called ===');
    console.log('force_update:', force_update);
    console.log('Number of files:', this.files.length);
    
    // Show/hide welcome vs tiles
    const tilesHolder = $(".tiles-holder");
    const welcome = $(".welcome");
    
    if (this.files.length > 0) {
      console.log('Hiding welcome, showing tiles');
      welcome.addClass("d-none");
      tilesHolder.removeClass("d-none");
    } else {
      console.log('Showing welcome, hiding tiles');
      welcome.removeClass("d-none");
      tilesHolder.addClass("d-none");
      return;
    }
    
    // Update masonry layout
    if (this.masonry) {
      console.log('Calling masonry.layout()');
      this.masonry.layout();
    }
    
    // Render visible tiles
    const tiles = document.querySelectorAll(".tile");
    const holder = document.querySelector(".tiles-holder") as HTMLElement;
    console.log('Total tiles:', tiles.length);
    console.log('Tiles holder dimensions:', holder?.offsetHeight, 'x', holder?.offsetWidth);
    console.log('Tiles holder scroll:', holder?.scrollTop);
    
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i] as HTMLElement;
      console.log(`Tile ${i} dimensions:`, {
        offsetTop: tile.offsetTop,
        offsetHeight: tile.offsetHeight,
        offsetWidth: tile.offsetWidth
      });
      
      const isVisible = tile.offsetTop + tile.offsetHeight - holder.scrollTop > 0 
                     && tile.offsetTop - holder.scrollTop < holder.offsetHeight;
      
      console.log(`Tile ${i} isVisible:`, isVisible, 'force_update:', force_update);
      
      if (isVisible || force_update) {
        console.log(`Rendering tile ${i}:`, this.files[i]?.base_name);
        this.preview_one(tile, this.files[i], force_update);
      }
    }
  }

  private preview_one(tile: HTMLElement, file: BFile, force_update: boolean): void {
    const holder = tile.querySelector(".image-holder") as HTMLElement;
    const mask = holder.querySelector(".image-mask") as HTMLCanvasElement;
    if (!force_update && mask.getAttribute("width") !== null && parseInt(mask.getAttribute("width")!) > 0) {
      return;
    }

    const img = holder.querySelector("img") as HTMLImageElement;
    if (!img) return;

    const tw = (window as any).config.target_width;
    const th = (window as any).config.target_height;
    const fx = file.focal_x;
    const fy = file.focal_y;
    const w = img.offsetWidth;
    const h = img.offsetHeight;
    let nw = w;
    let nh = h;
    
    if (!((window as any).config.auto_width || (window as any).config.auto_height || (window as any).config.no_resize)) {
      nw = tw * Math.min(w / tw, h / th);
      nh = th * Math.min(w / tw, h / th);
    }

    mask.width = w;
    mask.height = h;

    const ctx = mask.getContext("2d")!;
    ctx.fillStyle = ctx.createPattern(this.mask_pattern, "repeat") as CanvasPattern;
    ctx.fillRect(0, 0, w, h);
    ctx.clearRect((w - nw) * fx, (h - nh) * fy, nw, nh);
    
    if ((window as any).config.border_width > 0) {
      const border_width = Math.max(2, Math.round(((window as any).config.border_width * w) / tw));
      ctx.strokeStyle = (window as any).config.border_color;
      ctx.lineWidth = border_width;
      ctx.strokeRect((w - nw) * fx + border_width / 2, (h - nh) * fy + border_width / 2, nw - border_width, nh - border_width);
    }
  }

  private update_masonry(): void {
    if (this.masonry) {
      this.masonry.layout();
    }
  }

  downloadZip(): void {
    if (this.files.length === 0) return;
    const zip = new JSZip();
    const folder = zip.folder("birme-images");
    const process_next = (index: number = 0) => {
      if (index >= this.files.length) {
        zip.generateAsync({ type: "blob" }).then((content) => {
          saveAs(content, "birme-images.zip");
        });
        return;
      }
      const file = this.files[index];
      this.process_image(file, (canvas) => {
        const format = file.output_format;
        console.log('Processing file:', file.base_name, 'Extension:', file.extension, 'Config format:', (window as any).config.image_format);
        console.log('Output format:', format);
        let quality: number;
        if (format.format === "image/jpeg") {
          quality = (window as any).config.quality_jpeg / 100;
        } else if (format.format === "image/webp") {
          quality = (window as any).config.quality_webp / 100;
        } else {
          quality = -1; // PNG
        }
        console.log('Quality:', quality, 'Format:', format.format);
        canvas.toBlob((blob) => {
          if (blob) {
            console.log('Blob created:', blob.type, blob.size);
            const filename = this.generate_filename(file);
            console.log('Generated filename:', filename);
            folder!.file(filename, blob);
            const captionText = (file.caption && file.caption.trim().length) ? file.caption : '';
            folder!.file(filename.replace(/\.[^.]+$/, '.txt'), captionText);
          }
          process_next(index + 1);
        }, format.format, quality);
      });
    };
    process_next();
  }

  downloadFilesIndividually(): void {
    if (this.files.length === 0) return;
    const process_next = (index: number = 0) => {
      if (index >= this.files.length) {
        return;
      }
      const file = this.files[index];
      this.process_image(file, (canvas) => {
        const format = file.output_format;
        console.log('Processing file:', file.base_name, 'Extension:', file.extension, 'Config format:', (window as any).config.image_format);
        console.log('Output format:', format);
        let quality: number;
        if (format.format === "image/jpeg") {
          quality = (window as any).config.quality_jpeg / 100;
        } else if (format.format === "image/webp") {
          quality = (window as any).config.quality_webp / 100;
        } else {
          quality = -1; // PNG
        }
        console.log('Quality:', quality, 'Format:', format.format);
        canvas.toBlob((blob) => {
          if (blob) {
            console.log('Blob created:', blob.type, blob.size);
            const filename = this.generate_filename(file);
            console.log('Generated filename:', filename);
            saveAs(blob, filename);
            const captionText = (file.caption && file.caption.trim().length) ? file.caption : '';
            const captionBlob = new Blob([captionText], { type: 'text/plain' });
            saveAs(captionBlob, filename.replace(/\.[^.]+$/, '.txt'));
          }
          process_next(index + 1);
        }, format.format, quality);
      });
    };
    process_next();
  }

  private process_image(file: BFile, callback: (canvas: HTMLCanvasElement) => void): void {
    if (!file.image) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;

    canvas.width = (window as any).config.target_width;
    canvas.height = (window as any).config.target_height;

    // Calculate crop dimensions
    const target_ratio = canvas.width / canvas.height;
    const source_ratio = file.width! / file.height!;

    let source_width: number, source_height: number, source_x: number, source_y: number;

    if (source_ratio > target_ratio) {
      source_height = file.height!;
      source_width = source_height * target_ratio;
      source_x = (file.width! - source_width) * file.fx;
      source_y = 0;
    } else {
      source_width = file.width!;
      source_height = source_width / target_ratio;
      source_x = 0;
      source_y = (file.height! - source_height) * file.fy;
    }

    // Draw cropped and resized image
    ctx.drawImage(
      file.image,
      source_x, source_y, source_width, source_height,
      0, 0, canvas.width, canvas.height
    );

    // Add border if specified
    if ((window as any).config.border_width > 0) {
      ctx.strokeStyle = (window as any).config.border_color;
      ctx.lineWidth = (window as any).config.border_width;
      ctx.strokeRect(0, 0, canvas.width, canvas.height);
    }

    // Add watermark if specified
    if ((window as any).config.wm_text) {
      this.add_watermark(ctx, canvas);
    }

    callback(canvas);
  }

  private add_watermark(ctx: any, canvas: HTMLCanvasElement): void {
    const config = (window as any).config;
    const text = config.wm_text;
    const font = config.map_font(config.wm_font);
    const size = Math.floor(canvas.width * (config.wm_size / 100));
    const margin = Math.floor(canvas.width * (config.wm_margin / 100));

    ctx.font = `${size}px ${font}`;
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";

    const x = canvas.width - margin;
    const y = canvas.height - margin;

    ctx.fillText(text, x, y);
  }

  private generate_filename(file: BFile): string {
    const config = (window as any).config;
    let filename = "";

    if (config.rename) {
      filename = config.rename.replace("{n}", (file.n + config.rename_start).toString());
    } else {
      filename = file.base_name;
    }

    return `${filename}.${file.output_format.ext}`;
  }

  show_section(section: string, jump: boolean = false): void {
    const ty = $(`.section-${section}`).offset()!.top - $("nav").height()! - 13;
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

  save_all(output_zip: boolean): void {
    if (output_zip) {
      this.downloadZip();
    } else {
      this.downloadFilesIndividually();
    }
  }
}

// Note: Hermite_class is declared in external.d.ts and loaded from js/hermite.js
// We don't need to redefine it here since the HTML loads the external library

// Make classes available globally immediately (so inline event handlers work)
window.BFile = BFile;
window.BConfig = BConfig;
window.Birme = Birme;
// Hermite_class is already loaded from external js/hermite.js library

// Theme toggle functionality
function toggleTheme(): void {
  const html = document.documentElement;
  const isDarkMode = html.classList.contains('dark-mode');
  
  if (isDarkMode) {
    html.classList.remove('dark-mode');
    localStorage.setItem('theme', 'light');
  } else {
    html.classList.add('dark-mode');
    localStorage.setItem('theme', 'dark');
  }
}

// Initialize theme on page load
function initTheme(): void {
  const savedTheme = localStorage.getItem('theme');
  const html = document.documentElement;
  
  // Default to dark mode if no saved preference
  if (savedTheme === 'light') {
    html.classList.remove('dark-mode');
  } else {
    html.classList.add('dark-mode');
  }
}

// Make toggleTheme available globally for HTML onclick handler
window.toggleTheme = toggleTheme;

// Initialize theme when DOM is ready
document.addEventListener('DOMContentLoaded', initTheme);

// Initialize global instances immediately (matching original behavior)
// This must happen outside document.ready so inline onclick handlers can access them
window.birme = new Birme();
window.config = new BConfig();

console.log("BIRME TypeScript version initialized");