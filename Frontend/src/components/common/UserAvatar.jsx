import { useState } from "react";
import { Building2, UserRound } from "lucide-react";

function UserAvatar({
  src,
  name,
  role,
  fallbackIconSize = 18,
  alt,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src && failedSrc !== src);

  if (showImage) {
    return (
      <img
        src={src}
        alt={alt || name || "Profile"}
        onError={() => setFailedSrc(src)}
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
