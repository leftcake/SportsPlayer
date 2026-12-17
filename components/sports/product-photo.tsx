"use client";
import { useState } from "react";
export default function ProductPhoto({
  src,
  name,
}: {
  src: string;
  name: string;
}) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <p>图片暂时无法加载，请查看制造商来源。</p>
  ) : (
    <img
      className="product-photo"
      src={src}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
