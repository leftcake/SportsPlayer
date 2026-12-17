"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h2>工作区加载失败</h2>
      <button onClick={reset}>重新加载</button>
    </main>
  );
}
