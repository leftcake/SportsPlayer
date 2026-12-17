"use client";
import { useEffect } from "react";
export default function LegacyTableTennisRedirect() {
  useEffect(() => {
    location.replace("/sports/table-tennis" + location.search + location.hash);
  }, []);
  return (
    <main>
      <p>正在打开乒乓球配置器…</p>
      <a href="/sports/table-tennis#builder">进入配置器</a>
    </main>
  );
}
