import { ConfigParameters, FontType, QualityPreset, ImageFormatType } from '../types/interfaces';

export const default_parameters: ConfigParameters = {
  target_width: 512,
  target_height: 512,
  no_resize: false,
  auto_width: true,
  auto_height: true,
  focal_x: 0.5,
  focal_y: 0.5,
  auto_focal: true,
  image_format: "preserve",
  quality_jpeg: 92,
  quality_webp: 50,
  rename: "",
  rename_start: 0,
  border_width: 0,
  border_color: "#000",
  wm_text: "",
  wm_font: "sans-serif",
  wm_size: 18,
  wm_position: "bottom-right",
  wm_margin: 20,
  quality_preset: "high"
};

declare global {
  var birme: any; // Use any to avoid circular dependency
}

export class BConfig implements ConfigParameters {
  target_width: number = default_parameters.target_width;
  target_height: number = default_parameters.target_height;
  no_resize: boolean = default_parameters.no_resize;
  auto_width: boolean = default_parameters.auto_width;
  auto_height: boolean = default_parameters.auto_height;
  focal_x: number = default_parameters.focal_x;
  focal_y: number = default_parameters.focal_y;
  auto_focal: boolean = default_parameters.auto_focal;
  image_format: ImageFormatType = default_parameters.image_format;
  quality_jpeg: number = default_parameters.quality_jpeg;
  quality_webp: number = default_parameters.quality_webp;
  rename: string = default_parameters.rename;
  rename_start: number = default_parameters.rename_start;
  border_width: number = default_parameters.border_width;
  border_color: string = default_parameters.border_color;
  wm_text: string = default_parameters.wm_text;
  wm_font: FontType = default_parameters.wm_font;
  wm_size: number = default_parameters.wm_size;
  wm_position: "bottom-right" = default_parameters.wm_position;
  wm_margin: number = default_parameters.wm_margin;
  quality_preset: QualityPreset = default_parameters.quality_preset;
  
  // @ts-ignore: Used for tracking which dimension was last edited
  private last_edit?: "width" | "height";

  constructor() {
    this.load();
  }

  load(reset: boolean = false): void {
    let query_params: { [key: string]: string } = {};
    let url = document.location.href;
    let parts = url.substr(url.lastIndexOf("?") + 1).split("&");

    for (let p of parts) {
      if (p.indexOf("=") === -1) {
        continue;
      }
      let _tempt = p.split("=");
      query_params[_tempt[0]] = this.clean_value(_tempt[1]) as string;
    }
    
    if (!reset) {
      let old_url = localStorage.getItem("url");

      if ($.isEmptyObject(query_params) && old_url) {
        history.replaceState(null, '', old_url || '');
        this.load(reset);
        return;
      }
    }

    for (let k in default_parameters) {
      let v = default_parameters[k as keyof ConfigParameters];
      if (query_params.hasOwnProperty(k) && !reset) {
        v = this.parse_value(query_params[k], v);
      }
      (this as any)[k] = v;

      if (k === "image_format") {
        k = "image_format_" + v;
      }

      let ele = $("#" + k);
      if (!ele.length) {
        continue;
      }
      
      const eleType = ele.attr("type")?.toLowerCase();
      switch (eleType) {
        case "checkbox":
        case "radio":
          ele.prop("checked", v);
          break;
        case "number":
          ele.val(parseInt(v.toString()));
          break;
        default:
          ele.val(v as string | number);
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
      birme.preview_visible(true);
      this.update_url();
    }
  }

  private parse_value(value: string, defaultValue: any): any {
    if (typeof defaultValue === 'boolean') {
      return value === 'true';
    }
    if (typeof defaultValue === 'number') {
      return parseFloat(value);
    }
    return value;
  }

  update(ele: HTMLElement): void {
    let name = ele.getAttribute("type") === "radio" ? ele.getAttribute("name")! : ele.id;
    let value: any;
    
    if (ele.getAttribute("type") === "checkbox") {
      value = $(ele).prop("checked");
    } else {
      value = (ele as HTMLInputElement).value;
    }

    if (name === "quality_preset_select") {
      const select = ele as HTMLSelectElement;
      value = select.options[select.selectedIndex].value;
    }

    (this as any)[name] = value;
    
    if (name === "auto_width") {
      this.toggle_auto_wh("auto_width", "auto_height");
    } else if (name === "auto_height") {
      this.toggle_auto_wh("auto_height", "auto_width");
    } else if (name === "no_resize") {
      this.toggle_no_resize();
    }

    if (["target_width", "target_height", "auto_width", "auto_height"].includes(name)) {
      if (name === "target_width") {
        this.last_edit = "width";
      } else if (name === "target_height") {
        this.last_edit = "height";
      }
      this.calculate_ratio();
    }

    if (name && name.indexOf("wm_") === 0) {
      this.update_watermark_preview();
    }

    this.toggle_auto_focal();
    birme.preview_visible(true);
    this.update_url();
  }

  private toggle_auto_wh(key: "auto_width" | "auto_height", other_key: "auto_width" | "auto_height"): void {
    let input = $("#target" + key.substr(4));

    if ((this as any)[key]) {
      input.attr("disabled", "disabled");
    } else {
      input.removeAttr("disabled");
    }
    
    if ((this as any)[key] && (this as any)[other_key]) {
      $("#" + other_key).trigger("click");
    }

    if (this.auto_width || this.auto_height) {
      $("body").addClass("auto-size");
    } else {
      $("body").removeClass("auto-size");
    }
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

  private update_focal(): void {
    let n = this.focal_x / 0.5 + (this.focal_y / 0.5) * 3 + 1;
    const indicator = $(".anchor-points div:last-child");
    const anchor = $(`.anchor-points div:nth-child(${n})`);
    indicator.css({
      top: anchor.css("top"),
      left: anchor.css("left"),
    });
  }

  set_focal(ele: HTMLElement): void {
    const $ele = $(ele);
    const n = parseInt($ele.attr("data-n") || "0");
    if (n === 9) {
      return;
    }
    this.focal_x = (n % 3) * 0.5;
    this.focal_y = Math.floor(n / 3) * 0.5;
    const indicator = $(".anchor-points div:last-child");
    indicator.css({ top: $ele.css("top"), left: $ele.css("left") });
    birme.preview_visible(true);
    this.update_url();
  }

  toggle_panel(ele: HTMLElement): void {
    $(".panel.show .options-holder").slideUp(300);
    $(".panel.show").removeClass("show");

    $(ele).parent().addClass("show");
    $(ele).next().slideDown(300);
  }

  private clean_value(v: string): string | boolean {
    v = decodeURIComponent(v);
    if (v.toLowerCase() === "true" || v.toLowerCase() === "false") {
      return v === "true";
    } else {
      return v;
    }
  }

  private update_url(): void {
    let params: string[] = [];
    for (let k in default_parameters) {
      let v = (this as any)[k];
      if (v !== default_parameters[k as keyof ConfigParameters]) {
        params.push(k + "=" + encodeURIComponent(v.toString()));
      }
    }
    history.replaceState(null, '', "?" + params.join("&"));
    localStorage.setItem("url", document.location.search);
  }



  private calculate_ratio(): void {
    if (this.auto_width || this.auto_height) {
      $(".ratio").addClass("d-none");
      return;
    } else {
      $(".ratio").removeClass("d-none");
    }
    
    let w = this.target_width;
    let h = this.target_height;

    for (let i = 2; i <= Math.min(w, h); i++) {
      if (w % i === 0 && h % i === 0) {
        w /= i;
        h /= i;
        i = 1;
      }
    }
    $("#ratio_w").val(w);
    $("#ratio_h").val(h);
  }

  private map_font(f: FontType): string {
    return { 
      cursive: "Meddon", 
      serif: "Times New Roman", 
      "sans-serif": "Helvetica, Arial" 
    }[f];
  }

  private update_watermark_preview(): void {
    const textPreview = document.querySelector(".wm-preview .text") as HTMLElement;
    const imagePreview = document.querySelector(".wm-preview .image") as HTMLElement;
    
    if (textPreview) {
      textPreview.style.fontFamily = this.map_font(this.wm_font);
      textPreview.style.fontSize = this.wm_size + "px";
    }
    
    if (this.wm_text) {
      localStorage.removeItem("wm_image");
      if (textPreview) {
        textPreview.innerHTML = this.wm_text ? this.wm_text : "&copy;2022 All Rights Reserved";
      }
      if (imagePreview) {
        imagePreview.innerHTML = "";
      }
    } else {
      if (textPreview) {
        textPreview.innerHTML = "";
      }
      let image = localStorage.getItem("wm_image");
      if (image && imagePreview) {
        imagePreview.innerHTML = `<img src="${image}">`;
        setTimeout(() => {
          // Update watermark image dimensions
        }, 100);
      }
    }
  }

  upload_wm(e: Event): void {
    let _files = (e as any)["dataTransfer"] ? (e as any).dataTransfer.files : (e.target as HTMLInputElement).files;
    loadImage(_files[0], (image: HTMLImageElement | HTMLCanvasElement) => {
      let canv = document.createElement("canvas");
      let con = canv.getContext("2d")!;
      
      if (image instanceof HTMLImageElement) {
        canv.width = image.width;
        canv.height = image.height;
        con.drawImage(image, 0, 0);
      } else {
        canv.width = image.width;
        canv.height = image.height;
        con.drawImage(image, 0, 0);
      }
      
      localStorage.setItem("wm_image", canv.toDataURL());
      this.wm_text = "";
      (document.querySelector("#wm_text") as HTMLInputElement).value = "";
      this.update_watermark_preview();
    });
    (e.currentTarget as HTMLInputElement).value = "";
  }
}