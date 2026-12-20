"use client";
import { useState } from "react";

export default function CatalogImport({ token, onSaved }: { token: string; onSaved: () => Promise<void> }) {
  const [mode, M] = useState<"entries"|"offers">("entries");
  const [file, F] = useState<File | null>(null), [updates, U] = useState(false);
  const [preview, P] = useState<{ errors: { row: number; message: string }[]; changes: string[]; count: number } | null>(null);
  const [message, N] = useState(""), [busy, B] = useState(false);
  async function template() {
    B(true); N("");
    try {
      const res = await fetch("/api/admin/import?mode=" + mode, { headers: { Authorization: "Bearer " + token } });
      if (!res.ok) throw Error("模板下载失败，请检查数据库连接");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a"); a.href = url; a.download = "paddlelab-" + mode + ".xlsx"; a.click(); URL.revokeObjectURL(url);
    } catch (e) { N((e as Error).message); } finally { B(false); }
  }
  async function submit(commit: boolean) {
    if (!file) return;
    B(true); N("");
    try {
      const form = new FormData();
      form.set("file", file); form.set("mode", mode); form.set("updates", String(updates)); form.set("commit", String(commit));
      const res = await fetch("/api/admin/import", { method: "POST", headers: { Authorization: "Bearer " + token }, body: form });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || "导入失败");
      if (data.ok) { P(null); F(null); N("成功导入 " + data.count + " 条记录"); await onSaved(); }
      else { P(data); if (data.errors.length) N("发现错误，整批未写入。请修正后重新上传。"); }
    } catch (e) { N((e as Error).message); P(null); } finally { B(false); }
  }
  return <article><h2>Excel / CSV 批量导入</h2>
    <p>① 选择数据类型并下载 Excel 模板。② 阅读「填写说明」和「填写示例」，只编辑「导入数据」。③ 上传预览，检查通过后确认写入。</p>
    <label>数据类型 <select value={mode} onChange={e => { M(e.target.value as typeof mode); F(null); P(null); N(""); }}>
      <option value="entries">器材资料</option><option value="offers">商家报价</option>
    </select></label>
    <button disabled={busy} onClick={template}>下载 Excel 模板</button>
    <p>支持 .xlsx 和 .csv，单批最多 1000 行。示例表和参考表不会导入。</p>
    <input key={mode} type="file" accept=".xlsx,.csv" onChange={e => { F(e.target.files?.[0] || null); P(null); N(""); }} />
    <label><input type="checkbox" checked={updates} onChange={e => { U(e.target.checked); P(null); }} /> 允许更新已有记录</label>
    <button disabled={!file || busy} onClick={() => submit(false)}>预览并校验</button>
    {message && <p role="status">{message}</p>}
    {preview && <section><h3>导入预览</h3>
      {preview.errors.map((e,i) => <p key={i} role="alert">第 {e.row} 行 · {e.message}</p>)}
      {preview.changes.map((c,i) => <p key={i}>{c}</p>)}
      {!preview.errors.length && <button disabled={busy} onClick={() => submit(true)}>确认导入 {preview.count} 条</button>}
    </section>}
  </article>;
}

