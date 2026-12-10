import { brandingLogoMedia_typeValues } from "@cellscribe/contracts";

export const LOGO_ACCEPT = [...brandingLogoMedia_typeValues].join(",");
export const LOGO_MAX_BYTES = 2097152;
export const LOGO_MAX_SIDE = 2000;
export const LOGO_MIN_HEIGHT = 80;

const BYTES_IN_MB = 1024 * 1024;

export type LogoProblem =
  "wrongType" | "tooLarge" | "tooManyPixels" | "tooShort";

export type LogoPill = "wrongType" | "tooLarge" | "tooSmall";

export type ImageSize = { width: number; height: number };

const TYPES: readonly string[] = brandingLogoMedia_typeValues;

export function checkLogoFile(
  file: Pick<File, "type" | "size">,
): LogoProblem | null {
  if (!TYPES.includes(file.type) || file.size < 1) return "wrongType";
  return file.size > LOGO_MAX_BYTES ? "tooLarge" : null;
}

export function checkLogoSize(size: ImageSize | null): LogoProblem | null {
  if (!size) return "wrongType";
  if (size.width > LOGO_MAX_SIDE || size.height > LOGO_MAX_SIDE) {
    return "tooManyPixels";
  }
  return size.height < LOGO_MIN_HEIGHT ? "tooShort" : null;
}

export function pillOf(problem: LogoProblem): LogoPill {
  if (problem === "tooShort") return "tooSmall";
  return problem === "wrongType" ? "wrongType" : "tooLarge";
}

export function megabytes(bytes: number): string {
  const size = (bytes / BYTES_IN_MB).toFixed(1);
  return size === "0.0" && bytes > 0 ? "< 0.1" : size;
}

export function readImageSize(url: string): Promise<ImageSize | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve(null);
    image.src = url;
  });
}
// J20's checks in the browser before a logo is sent (J20 §6, P84): PNG or JPEG, 2 MB, 2,000 × 2,000 pixels, 80 high; the API checks again.
