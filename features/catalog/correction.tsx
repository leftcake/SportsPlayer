"use client";
import { useState } from "react";
export default function CorrectionForm({ id }: { id: string }) {
  const [message, M] = useState(""), [status, S] = useState("");
  return <article><h2>提交资料纠错</h2><form onSubmit={async e => {
    e.preventDefault();
    try {
      const res = await fetch("/api/corrections", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ equipmentId: id, message }) });
      if (!res.ok) throw Error();
      M(""); S("已提交，等待审核。");
    } catch { S("提交失败，请检查数据库服务。"); }
  }}>
    <textarea required minLength={5} maxLength={2000} value={message} onChange={e => M(e.target.value)} placeholder="描述问题并附上来源" />
    <button type="submit">提交纠错</button><p role="status">{status}</p>
  </form></article>;
}
