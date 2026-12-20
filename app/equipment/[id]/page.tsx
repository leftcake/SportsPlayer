import { notFound } from "next/navigation";
import { db } from "../../../lib/catalog/db";
import { equipmentById } from "../../../lib/equipment/repository";
import type { EquipmentProduct } from "../../../lib/sports/domain";
import CorrectionForm from "../../../features/catalog/correction";
export const dynamic = "force-dynamic";
async function lookup(id: string) {
  let product = equipmentById(id);
  let offers: Awaited<ReturnType<typeof db.merchantOffer.findMany>> = [];
  if (process.env.DATABASE_URL) {
    const entry = await db.catalogEntry.findUnique({ where: { id } });
    if (entry) product = entry.active ? entry.payload as unknown as EquipmentProduct : undefined;
    offers = await db.merchantOffer.findMany({ where: { equipmentId: id, active: true }, orderBy: { checkedAt: "desc" } });
  }
  return { product, offers };
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { product } = await lookup(id);
  return { title: product ? product.brand + " " + product.model + " | PaddleLab" : "器材未找到",
    description: product ? product.brand + " " + product.model + " 器材规格与商家报价" : undefined };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { product: p, offers } = await lookup(id);
  if (!p) notFound();
  return <main className="multi catalog-admin">
    <a href="/#library">← 器材数据库</a>
    <article><small>{p.categoryId} · {p.verificationStatus}</small>
      <h1>{p.brand} {p.model}</h1>
      <p>资料来源 · {p.dataSource} · 更新 {p.lastUpdated || "待验证"}</p>
      {p.sourceUrl && <a href={p.sourceUrl} target="_blank" rel="noreferrer">查看资料来源 ↗</a>}
      <h2>器材规格</h2>
      <dl>{Object.entries(p.specifications).map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v ?? "暂无数据"}</dd></div>)}</dl>
      {p.variants?.map(v => <p key={v.id}>规格 · {Object.entries(v.specifications).map(([k,x]) => k + " " + (x ?? "暂无数据")).join(" · ")}</p>)}
      <p>重量 · {p.weight == null ? "暂无数据" : p.weight + " g"}</p>
    </article>
    <article><h2>商家报价</h2><p>价格可能变化，请在购买平台确认最终价格和运费。</p>
      {!offers.length && <p>暂无报价</p>}
      {offers.map(o => <p key={o.id}>{o.platform} · {o.merchantName} · {o.price == null ? "暂无价格" : "¥" + o.price} · {o.priceType}
        <br />检查日期 {o.checkedAt.toISOString().slice(0,10)} · 运费 {o.shippingIncluded} · {o.verificationStatus}
        <br /><a href={o.productUrl} target="_blank" rel="noreferrer">前往商家查看 ↗</a></p>)}
    </article>
    <CorrectionForm id={id} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "Product", name: p.brand + " " + p.model,
      brand: { "@type": "Brand", name: p.brand }, model: p.model
    }).replace(/</g, "\\u003c") }} />
  </main>;
}
