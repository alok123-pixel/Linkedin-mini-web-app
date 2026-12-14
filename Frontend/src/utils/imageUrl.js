export function optimizeImageUrl(url, { width, height, crop } = {}) {
  if (!url || typeof url !== "string") return url;

  if (!url.includes("ik.imagekit.io")) {
    return url;
  }

  try {
    const parsed = new URL(url);
    if (parsed.searchParams.has("tr")) {
      return url;
    }

    const transforms = ["f-auto", "q-80"];
    if (width) transforms.push(`w-${width}`);
    if (height) transforms.push(`h-${height}`);
    if (crop) transforms.push(`c-${crop}`);

    parsed.searchParams.set("tr", transforms.join(","));
    return parsed.toString();
  } catch {
    return url;
  }
}
