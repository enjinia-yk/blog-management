import LinkGraph from "@/components/LinkGraph";

export default function LinksPage() {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">内部リンク可視化</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          記事間の内部リンク構造をグラフで表示します。ノードのサイズは被リンク数を示します。
        </p>
      </div>
      <LinkGraph />
    </div>
  );
}
