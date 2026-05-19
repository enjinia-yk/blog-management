import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ブログ管理ダッシュボード",
  description: "アクセス解析・内部リンク可視化",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-gray-50 dark:bg-gray-950 min-h-screen">
        <div className="flex min-h-screen">
          {/* サイドバー */}
          <aside className="w-56 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col py-6 px-4 fixed h-full">
            <div className="mb-8">
              <h1 className="text-base font-bold text-gray-900 dark:text-white leading-tight">
                ブログ管理
                <span className="block text-xs font-normal text-gray-400 mt-0.5">Dashboard</span>
              </h1>
            </div>
            <nav className="flex flex-col gap-1">
              <NavLink href="/" icon="📊" label="アクセス解析" />
              <NavLink href="/links" icon="🔗" label="内部リンク" />
            </nav>
          </aside>

          {/* メインコンテンツ */}
          <main className="flex-1 ml-56 p-8 min-h-screen">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

function NavLink({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
    >
      <span className="text-base">{icon}</span>
      {label}
    </Link>
  );
}
