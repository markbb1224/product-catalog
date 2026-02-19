export const metadata = {
  title: '商品圖庫系統',
  description: 'Product Catalog',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-TW">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
