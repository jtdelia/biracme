// Core interfaces and types for BIRME

export interface ImageFormat {
  ext: string;
  format: string;
}

export type QualityPreset = 'low' | 'medium' | 'high' | 'hermite' | 'disabled';
export type ImageFormatType = 'preserve' | 'jpeg' | 'webp';
export type FontType = 'sans-serif' | 'serif' | 'cursive';
export type WatermarkPosition = 'bottom-right';

export interface ConfigParameters {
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

export interface BFileData {
  caption?: string;
  file: File;
  n: number;
  size: number;
  base_name: string;
  extension: string;
  fx: number;
  fy: number;
  is_custom_focal: boolean;
  url?: string;
  image?: HTMLImageElement;
  width?: number;
  height?: number;
}

export interface WatermarkSettings {
  text: string;
  font: FontType;
  size: number;
  position: WatermarkPosition;
  margin: number;
  image?: HTMLImageElement;
  image_width?: number;
  image_height?: number;
}





export interface DropEvent {
  dataTransfer?: DataTransfer;
  target?: { files: FileList };
}

export interface SmartCropResult {
  topCrop: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

// Global declarations for browser environment
declare global {
  interface Window {
    birme: any;
    config: any;
    BFile: any;
    BConfig: any;
    Birme: any;
    Hermite_class: any;
  }
}