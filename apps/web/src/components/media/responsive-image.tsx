import Image, { type ImageProps } from "next/image";

type ResponsiveImageProps = Omit<
  ImageProps,
  "placeholder" | "unoptimized" | "loader" | "alt"
> & { alt: string };

export function ResponsiveImage({
  src,
  alt,
  sizes = "100vw",
  blurDataURL,
  ...rest
}: ResponsiveImageProps) {
  const blur = typeof src !== "string" || Boolean(blurDataURL);
  return (
    <Image
      src={src}
      alt={alt}
      sizes={sizes}
      placeholder={blur ? "blur" : "empty"}
      blurDataURL={blurDataURL}
      {...rest}
    />
  );
}
// The ResponsiveImage (05 §12): next/image in AVIF and WebP at the configured widths, with a blur placeholder; never the ground.
