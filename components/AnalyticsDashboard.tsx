"use client";

import { useEffect, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import StatCard from "./StatCard";

interface AnalyticsData {
  stats: {
    pageViews: number;
    sessions: number;
    activeUsers: number;
    avgSessionDuration: number;
    bounceRate: number;
  };
  topPages: { path: string; title: string; pageViews: number }[];
  channels: { channel: string; sessions: number }[];
  daily: { date: string; pageViews: number; sessions: number }[];
}

const CHANNEL_COLORS = [
  "#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#14b8a6", "#ec4899", "#8b5cf6",
];

const CHANNEL_LABELS: Record<string, string> = {
  "Organic Search": "自然検索",
  "Direct": "直接",
  "Referral": "参照元",
  "Organic Social": "SNS",
  "Email": "メール",
  "Paid Search": "有料検索",
  "(Other)": "その他",
};

function fmtDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}分${s}秒`;
}

function fmtDate(d: string): string {
  return `${d.slice(5, 7)}/${d.slice(8, 10)}`;
}

export default function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/analytics?days=${days}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [days]);

  return (
    <div className="space-y-6">
      {/* 期間セレクター */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600 dark:text-gray-400">期間:</span>
        {[7, 14, 30, 90].map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              days === d
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
          >
            {d}日間
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center h-40 text-gray-400">
          <span className="animate-pulse">データを読み込み中...</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4 text-red-600 dark:text-red-400 text-sm">
          <strong>エラー:</strong> {error}
        </div>
      )}

      {data && !loading && (
        <>
          {/* サマリーカード */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="ページビュー"
              value={data.stats.pageViews.toLocaleString()}
              icon="👁"
              color="bg-indigo-500"
            />
            <StatCard
              label="セッション"
              value={data.stats.sessions.toLocaleString()}
              icon="🔗"
              color="bg-green-500"
            />
            <StatCard
              label="アクティブユーザー"
              value={data.stats.activeUsers.toLocaleString()}
              icon="👤"
              color="bg-amber-500"
            />
            <StatCard
              label="平均滞在時間"
              value={fmtDuration(data.stats.avgSessionDuration)}
              sub={`直帰率 ${(data.stats.bounceRate * 100).toFixed(1)}%`}
              icon="⏱"
              color="bg-rose-500"
            />
          </div>

          {/* 日別推移グラフ */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              日別ページビュー推移
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tickFormatter={fmtDate}
                  tick={{ fontSize: 11 }}
                  interval={Math.max(0, Math.floor(data.daily.length / 8) - 1)}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  labelFormatter={(l) => l}
                  formatter={(v, n) => [
                    Number(v).toLocaleString(),
                    n === "pageViews" ? "PV" : "セッション",
                  ]}
                />
                <Legend formatter={(v) => (v === "pageViews" ? "ページビュー" : "セッション")} />
                <Line type="monotone" dataKey="pageViews" stroke="#6366f1" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="sessions" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 上位ページ */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
              <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                上位ページ (PV数)
              </h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.topPages} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="path"
                    width={120}
                    tick={{ fontSize: 10 }}
                    tickFormatter={(v: string) =>
                      v.length > 18 ? v.slice(0, 18) + "…" : v
                    }
                  />
                  <Tooltip
                    formatter={(v) => [Number(v).toLocaleString(), "ページビュー"]}
                  />
                  <Bar dataKey="pageViews" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* 流入元 */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
              <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                流入元の割合
              </h2>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.channels}
                    dataKey="sessions"
                    nameKey="channel"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, percent }) =>
                      `${CHANNEL_LABELS[String(name)] ?? name} ${((percent ?? 0) * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {data.channels.map((_, i) => (
                      <Cell key={i} fill={CHANNEL_COLORS[i % CHANNEL_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v, n) => [
                      Number(v).toLocaleString(),
                      CHANNEL_LABELS[String(n)] ?? n,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
