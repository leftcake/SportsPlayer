import { Build, estimate, performance } from "./engine";
export async function exportCard(b: Build) {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 920;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.fillStyle = "#f4f2ed";
  c.fillRect(0, 0, 800, 920);
  c.fillStyle = "#ae352f";
  c.font = "bold 30px sans-serif";
  c.fillText("PaddleLab / 球拍实验室", 42, 64);
  c.fillStyle = "#272923";
  c.font = "bold 40px sans-serif";
  c.fillText(b.name, 42, 133, 716);
  const svg = document.querySelector("#preview svg")?.cloneNode(true) as
    SVGElement | undefined;
  if (svg) {
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", "520");
    svg.setAttribute("height", "370");
    const img = new Image();
    img.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await img.decode();
    c.drawImage(img, 110, 145, 540, 380);
  }
  const e = estimate(b);
  c.font = "24px sans-serif";
  [
    b.style,
    ...e.parts.map(
      (p, i) => ["底板", "正手", "反手"][i] + "　" + (p?.model || "未安装"),
    ),
    (e.priceComplete?"¥"+e.price:"暂无完整报价") + "　" + e.range,
    "官网规格 · 系统估算",
  ].forEach((s, i) => c.fillText(s, 42, 555 + i * 50));
  const data = performance(b);
  c.beginPath();
  data.forEach((p, i) => {
    const a = (i * Math.PI * 2) / 7 - Math.PI / 2,
      x = 580 + Math.cos(a) * p.value * 10,
      y = 690 + Math.sin(a) * p.value * 10;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
    c.font = "16px sans-serif";
    c.fillText(p.name, 558 + Math.cos(a) * 117, 692 + Math.sin(a) * 117);
  });
  c.closePath();
  c.fillStyle = "#be473e66";
  c.fill();
  c.stroke();
  const a = document.createElement("a");
  a.download = "PaddleLab.png";
  a.href = canvas.toDataURL();
  a.click();
}
