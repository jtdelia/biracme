import { ImageFormat, BFileData, SmartCropResult } from '../types/interfaces';

declare global {
  var config: any; // Use any to avoid circular dependency
}

export class BFile implements BFileData {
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
    if (config.image_format === "jpeg") {
      return { ext: "jpg", format: "image/jpeg" };
    }
    if (config.image_format === "webp") {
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
    if (!this.image || !this.width || !this.height) {
      throw new Error("Image must be loaded before auto_focal");
    }

    smartcrop
      .crop(this.image, {
        width: Math.min(this.width, this.height),
        height: Math.min(this.width, this.height),
      })
      .then((result: SmartCropResult) => {
        this.fx = result.topCrop.x / this.width!;
        this.fy = result.topCrop.y / this.height!;
        callback(this.image!);
      });
  }

  read(callback: (image: HTMLImageElement) => void): void {
    loadImage(this.path, (image: HTMLImageElement | HTMLCanvasElement) => {
      if (image instanceof HTMLImageElement) {
        this.image = image;
        this.width = image.width;
        this.height = image.height;
        this.auto_focal(callback);
      }
    });
  }

  get path(): string | File {
    return this.url ? this.url : this.file;
  }

  get is_jpeg(): boolean {
    return ["jpg", "jpeg"].includes(this.extension.toLowerCase());
  }

  get truncated_filename(): string {
    let filename = this.base_name;
    if (this.base_name.length > 20) {
      filename = this.base_name.substr(0, 15) + ".." + this.base_name.substr(this.base_name.length - 5);
    }
    return filename + "." + this.extension;
  }

  get is_supported(): boolean {
    return ["jpg", "jpeg", "png", "webp"].indexOf(this.extension.toLowerCase()) > -1;
  }

  get focal_x(): number {
    if (this.is_custom_focal || config.auto_focal) {
      return this.fx;
    } else {
      return parseFloat(config.focal_x.toString());
    }
  }

  get focal_y(): number {
    if (this.is_custom_focal || config.auto_focal) {
      return this.fy;
    } else {
      return parseFloat(config.focal_y.toString());
    }
  }
}