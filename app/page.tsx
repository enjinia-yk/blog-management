import AnalyticsDashboard from "@/components/AnalyticsDashboard";

export default function Home() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">アクセス解析</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Google Analytics 4 のデータをわかりやすく表示します
        </p>
      </div>
      <AnalyticsDashboard />
    </div>
  );
}
