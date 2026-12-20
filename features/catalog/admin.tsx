"use client";
import CatalogAudit from "./quality";
import { useState } from "react";
import type { CatalogSnapshot } from "../../lib/catalog/contracts";
import CatalogImport from "./import";
import type { EquipmentProduct } from "../../lib/sports/domain";
import { equipment } from "../../lib/equipment/repository";

const example = { id: "blade-example", sportId: "tt", categoryId: "底板", brand: "", model: "",
  nameCN: "", nameEN: null, description: null, referencePrice: null, weight: null,
  specifications: {}, variants: [], compatibilityTags: [], suitableLevels: [], suitableStyles: [],
  imageUrl: null, sourceUrl: null, dataSource: "Manual", verificationStatus: "Unverified", lastUpdated: null };
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
export default function CatalogAdmin() {
  const [token, T] = useState(""), [snapshot, S] = useState<CatalogSnapshot | null>(null);
  const [message, N] = useState("");
  const [editor, E] = useState(JSON.stringify(example, null, 2));
  async function request(action?: string, data?: object) {
    const res = await fetch("/api/admin/catalog", { method: action ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      ...(action ? { body: JSON.stringify({ action, ...data }) } : {}) });
    const result = await res.json();
    if (!res.ok) throw Error(result.error || "操作失败");
    return result;
  }
  async function run(fn: () => Promise<void>) {
    try { await fn(); } catch (e) { N((e as Error).message); }
  }
  async function reload() { S(await request()); N("已读取数据库"); }
  async function save(action: string, data: object) {
    await request(action, data); await reload(); N("操作已保存");
  }
  return <main className="multi catalog-admin">
    <a href="/#library">← 返回器材数据库</a><h1>器材数据管理</h1>
    <article><label>管理员令牌 <input type="password" value={token} onChange={e => T(e.target.value)} /></label>
      <button onClick={() => run(reload)}>连接数据库</button><p>令牌仅保留在当前页面内存中。</p></article>
    {message && <p role="status">{message}</p>}
    {snapshot && <>
      <CatalogImport token={token} onSaved={reload} />
      <CatalogAudit snapshot={snapshot} />
      <article><h2>器材编辑</h2>
        <select onChange={e => { const entry = snapshot.entries.find(x => x.id === e.target.value); E(JSON.stringify(entry?.payload || equipment.find(x => x.id === e.target.value) || example, null, 2)); }}>
          <option value="">新增器材</option>
          {[...new Set([...equipment.map(x => x.id), ...snapshot.entries.map(x => x.id)])].map(id => <option key={id} value={id}>{id}</option>)}
        </select>
        <textarea rows={16} value={editor} onChange={e => E(e.target.value)} />
        <button onClick={() => run(() => save("entries", { items: [JSON.parse(editor) as EquipmentProduct] }))}>保存</button>
        <button onClick={() => run(() => save("entries", { items: [{ ...JSON.parse(editor), active: false }] }))}>停用</button>
      </article>
      <article><h2>报价管理</h2>
        {snapshot.offers.map(o => <p key={o.id}>{o.merchantName} · {o.equipmentId} · {o.price ?? "暂无价格"} · {o.checkedAt}
          <button onClick={() => run(() => save("offers", { items: [{ ...o, active: false }] }))}>停用</button></p>)}
        <p>使用报价 CSV 更新商家链接与价格。</p></article>
      <article><h2>用户纠错</h2>{snapshot.corrections.map((c: any) => <p key={c.id}>
        {c.equipmentId} · {c.message} · {c.status}
        {["Accepted","Rejected"].map(status => <button key={status} onClick={() => run(() => save("review", { id: c.id, status }))}>{status}</button>)}
      </p>)}</article>
      <article><h2>备份与修改历史</h2>
        <button onClick={() => download("catalog-backup.json", JSON.stringify(snapshot, null, 2), "application/json")}>导出备份</button>
        <label>恢复备份 <input type="file" accept=".json" onChange={e => { const f = e.target.files?.[0]; if (f) run(async () => {
          const data = JSON.parse(await f.text());
          if (window.prompt("恢复会替换数据库中的管理记录。输入 RESTORE 确认。") === "RESTORE")
            await save("restore", { confirm: "RESTORE", snapshot: data });
        }); }} /></label>
        {snapshot.audits.map((a: any) => <p key={a.id}>{a.createdAt} · {a.action} · {a.targetId}</p>)}
      </article>
    </>}
  </main>;
}



