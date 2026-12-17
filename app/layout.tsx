import "./globals.css";
export const metadata = {
  icons: { icon: "/brand.svg" },
  title: "PaddleLab 运动装备实验室",
  description: "从球拍到整车，为你的打法与身体定制装备。",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
