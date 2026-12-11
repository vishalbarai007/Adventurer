import React, { useState, useEffect } from "react";

interface CachedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallbackSrc?: string;
}

const CachedImage: React.FC<CachedImageProps> = ({
  src,
  fallbackSrc = "/placeholder.svg",
  className,
  alt,
  onError,
  ...props
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasErrored, setHasErrored] = useState<boolean>(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let isMounted = true;

    setIsLoading(true);
    setHasErrored(false);

    const fetchImage = async () => {
      if (!src) {
        setImageSrc(fallbackSrc);
        setIsLoading(false);
        return;
      }

      if (typeof caches === "undefined") {
        setImageSrc(src);
        setIsLoading(false);
        return;
      }

      try {
        const cacheName = "adventurer-image-cache-v1";
        const cache = await caches.open(cacheName);
        const cachedResponse = await cache.match(src);

        if (cachedResponse) {
          const blob = await cachedResponse.blob();
          objectUrl = URL.createObjectURL(blob);
          if (isMounted) {
            setImageSrc(objectUrl);
            setIsLoading(false);
          }
        } else {
          const response = await fetch(src);
          if (response.ok) {
            await cache.put(src, response.clone());
            const blob = await response.blob();
            objectUrl = URL.createObjectURL(blob);
            if (isMounted) {
              setImageSrc(objectUrl);
              setIsLoading(false);
            }
          } else {
            throw new Error("Network response was not ok.");
          }
        }
      } catch {
        if (isMounted) {
          setImageSrc(src);
          setIsLoading(false);
        }
      }
    };

    fetchImage();

    return () => {
      isMounted = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, fallbackSrc]);

  if (isLoading) {
    return (
      <div
        className={`animate-pulse bg-gray-200 rounded ${className || ""}`}
        style={{ width: props.width || "100%", height: props.height || "100%", minHeight: "100px" }}
      />
    );
  }

  return (
    <img
      {...props}
      src={hasErrored ? fallbackSrc : imageSrc || fallbackSrc || src}
      alt={alt || ""}
      className={className}
      loading={props.loading || "lazy"}
      onError={(e) => {
        if (!hasErrored) {
          setHasErrored(true);
        }
        onError?.(e);
      }}
    />
  );
};

export default CachedImage;
