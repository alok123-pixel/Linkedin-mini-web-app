import { useState } from "react";
import { Building2, UserRound } from "lucide-react";
import { optimizeImageUrl } from "../../utils/imageUrl";

function UserAvatar({
  src,
  name,
  role,
  fallbackIconSize = 18,
  alt,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const optimizedSrc = optimizeImageUrl(src, {
    width: 160,
    height: 160,
    crop: "at_max",
  });
  const showImage = Boolean(optimizedSrc && failedSrc !== optimizedSrc);

  if (showImage) {
    return (
      <img
        src={optimizedSrc}
        alt={alt || name || "Profile"}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(optimizedSrc)}
        className="h-full w-full object-cover"
      />
    );
  }

  const initial = name?.trim()?.charAt(0)?.toUpperCase();
  if (initial) {
    return initial;
  }

  return role === "company" ? (
    <Building2 size={fallbackIconSize} />
  ) : (
    <UserRound size={fallbackIconSize} />
  );
}

export default UserAvatar;
