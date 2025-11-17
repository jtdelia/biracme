// External library type definitions for BIRME

declare global {
  // jQuery
  const $: JQueryStatic;
  
  // loadImage library
  interface LoadImage {
    (src: string | File | Blob, callback?: (img: HTMLImageElement | HTMLCanvasElement) => void, options?: any): HTMLImageElement;
    parseMetaData(file: File | Blob, callback: (data: any) => void): void;
  }
  const loadImage: LoadImage;
  
  // SmartCrop library
  const smartcrop: {
    crop(image: HTMLImageElement, options: {
      width?: number;
      height?: number;
      minScale?: number;
    }): Promise<{
      topCrop: {
        x: number;
        y: number;
        width: number;
        height: number;
      };
    }>;
  };
  
  // Masonry library
  class Masonry {
    constructor(selector: string, options?: any);
    appended(element: Element): void;
    remove(element: Element): void;
    layout(): void;
  }
  
  // JSZip library
  class JSZip {
    constructor();
    file(name: string, data: Blob | string, options?: any): void;
    folder(name: string): JSZip | null;
    generateAsync(options?: { type: string }): Promise<Blob>;
  }
  
  // FileSaver library
  function saveAs(data: Blob, filename: string): void;
  
  // Hermite library
  class Hermite_class {
    resample_single(canvas: HTMLCanvasElement, width: number, height: number, resizeCanvas?: boolean): void;
    getCores(): number;
  }
  
  // Theme toggle function
  function toggleTheme(): void;
}

// Canvas 2D context extensions
interface CanvasRenderingContext2D {
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: 'low' | 'medium' | 'high';
}

export {};