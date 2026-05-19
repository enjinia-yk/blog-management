"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full text-gray-400 animate-pulse">
      グラフを読み込み中...
    </div>
  ),
});

interface Node {
  id: number;
  title: string;
  slug: string;
  link: string;
}

interface Edge {
  source: number;
  target: number;
}

interface GraphData {
  nodes: Node[];
  edges: Edge[];
}

interface NodeStats {
  inbound: number;
  outbound: number;
}

function resolveId(val: unknown): number {
  if (typeof val === "object" && val !== null && "id" in val) {
    return (val as { id: number }).id;
  }
  return val as number;
}

export default function LinkGraph() {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [highlightedNodeId, setHighlightedNodeId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const graphRef = useRef<any>(null);

  useEffect(() => {
    fetch("/api/links")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  const statsMap = useMemo<Map<number, NodeStats>>(() => {
    const map = new Map<number, NodeStats>();
    if (!data) return map;
    for (const n of data.nodes) map.set(n.id, { inbound: 0, outbound: 0 });
    for (const e of data.edges) {
      const src = resolveId(e.source);
      const tgt = resolveId(e.target);
      const s = map.get(src);
      const t = map.get(tgt);
      if (s) s.outbound++;
      if (t) t.inbound++;
    }
    return map;
  }, [data]);

  const nodeMap = useMemo<Map<number, Node>>(() => {
    const m = new Map<number, Node>();
    data?.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [data]);

  const sortedByInbound = useMemo(() => {
    if (!data) return [];
    return [...data.nodes].sort((a, b) => {
      const ia = statsMap.get(a.id)?.inbound ?? 0;
      const ib = statsMap.get(b.id)?.inbound ?? 0;
      return ia - ib;
    });
  }, [data, statsMap]);

  const graphData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    const filteredNodes = search
      ? data.nodes.filter(
          (n) =>
            n.title.toLowerCase().includes(search.toLowerCase()) ||
            n.slug.includes(search.toLowerCase())
        )
      : data.nodes;
    const filteredIds = new Set(filteredNodes.map((n) => n.id));
    return {
      nodes: filteredNodes,
      links: data.edges
        .filter((e) => filteredIds.has(resolveId(e.source)) && filteredIds.has(resolveId(e.target)))
        .map((e) => ({ source: e.source, target: e.target })),
    };
  }, [data, search]);

  // ノードクリック（グラフ上）
  const handleNodeClick = useCallback((node: object) => {
    const n = node as Node;
    setSelectedNode(n);
    setHighlightedNodeId(n.id);
  }, []);

  // リスト項目クリック → ノードをハイライト＆グラフ中央に移動
  const handleListItemClick = useCallback((node: Node) => {
    setSelectedNode(node);
    setHighlightedNodeId(node.id);

    // graphData.nodes はシミュレーション後に x, y が付与されている
    const positioned = (graphData.nodes as Array<Node & { x?: number; y?: number }>)
      .find((n) => n.id === node.id);

    if (positioned?.x !== undefined && positioned?.y !== undefined && graphRef.current) {
      graphRef.current.centerAt(positioned.x, positioned.y, 800);
      graphRef.current.zoom(4, 800);
    }
  }, [graphData.nodes]);

  const nodeColor = useCallback((node: object) => {
    const n = node as Node;
    const count = statsMap.get(n.id)?.inbound ?? 0;
    if (count === 0) return "#ef4444";
    if (count <= 2) return "#f97316";
    return "#22c55e";
  }, [statsMap]);

  const nodeVal = useCallback((node: object) => {
    const n = node as Node;
    const count = statsMap.get(n.id)?.inbound ?? 0;
    return Math.max(2, count * 2 + 4);
  }, [statsMap]);

  const nodeLabel = useCallback((node: object) => {
    const n = node as Node;
    const s = statsMap.get(n.id);
    return `${n.title}\n着リンク: ${s?.inbound ?? 0} / 発リンク: ${s?.outbound ?? 0}`;
  }, [statsMap]);

  const selectedLinks = useMemo(() => {
    if (!selectedNode || !data) return { outbound: [] as Node[], inbound: [] as Node[] };
    const outbound: Node[] = [];
    const inbound: Node[] = [];
    for (const e of data.edges) {
      const src = resolveId(e.source);
      const tgt = resolveId(e.target);
      if (src === selectedNode.id) {
        const t = nodeMap.get(tgt);
        if (t) outbound.push(t);
      }
      if (tgt === selectedNode.id) {
        const s = nodeMap.get(src);
        if (s) inbound.push(s);
      }
    }
    return { outbound, inbound };
  }, [selectedNode, data, nodeMap]);

  const inboundColor = (count: number) => {
    if (count === 0) return "text-red-500 font-bold";
    if (count <= 2) return "text-orange-500 font-bold";
    return "text-green-600";
  };

  return (
    <div className="flex gap-4 h-full" style={{ minHeight: 600 }}>
      {/* グラフエリア */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
          <span className="font-medium">着リンク数:</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" />0件（孤立）</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />1〜2件</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" />3件以上</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full border-2 border-yellow-400 inline-block" />選択中</span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="記事タイトルまたはスラグで検索..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-sm px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          {data && (
            <span className="text-xs text-gray-400 whitespace-nowrap">
              {data.nodes.length}記事 / {data.edges.length}リンク
            </span>
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center h-64 text-gray-400 animate-pulse">
            データを取得中...
          </div>
        )}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-xl p-4 text-red-600 text-sm">
            <strong>エラー:</strong> {error}
          </div>
        )}

        <div
          ref={containerRef}
          className="flex-1 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          {data && !loading && (
            <ForceGraph2D
              ref={graphRef}
              width={dimensions.width}
              height={dimensions.height}
              graphData={graphData}
              nodeColor={nodeColor}
              nodeVal={nodeVal}
              nodeLabel={nodeLabel}
              linkColor={() => "#9ca3af"}
              linkWidth={1}
              linkDirectionalArrowLength={5}
              linkDirectionalArrowRelPos={1}
              linkDirectionalParticles={1}
              linkDirectionalParticleWidth={2}
              onNodeClick={handleNodeClick}
              nodeCanvasObjectMode={() => "after"}
              nodeCanvasObject={(node, ctx, globalScale) => {
                const n = node as Node & { x?: number; y?: number };
                if (!n.x || !n.y) return;

                // ハイライトリング
                if (n.id === highlightedNodeId) {
                  const r = Math.sqrt(Math.max(2, (statsMap.get(n.id)?.inbound ?? 0) * 2 + 4)) * 4 + 5;
                  ctx.beginPath();
                  ctx.arc(n.x, n.y, r, 0, 2 * Math.PI);
                  ctx.strokeStyle = "#fbbf24";
                  ctx.lineWidth = 2.5 / globalScale;
                  ctx.stroke();
                }

                if (globalScale < 2) return;
                const label = n.title.length > 18 ? n.title.slice(0, 18) + "…" : n.title;
                ctx.font = `${11 / globalScale}px sans-serif`;
                ctx.fillStyle = "#374151";
                ctx.textAlign = "center";
                ctx.fillText(label, n.x, n.y + 9 / globalScale);
              }}
            />
          )}
        </div>
      </div>

      {/* サイドパネル */}
      <div className="w-80 flex-shrink-0 flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: "100%" }}>
        {selectedNode ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-800 dark:text-white leading-snug">
                {selectedNode.title}
              </h3>
              <button
                onClick={() => { setSelectedNode(null); setHighlightedNodeId(null); }}
                className="text-gray-400 hover:text-gray-600 text-lg leading-none flex-shrink-0"
              >×</button>
            </div>

            <div className="flex gap-3 text-sm">
              <span className={inboundColor(statsMap.get(selectedNode.id)?.inbound ?? 0)}>
                着リンク {statsMap.get(selectedNode.id)?.inbound ?? 0}件
              </span>
              <span className="text-gray-500">
                発リンク {statsMap.get(selectedNode.id)?.outbound ?? 0}件
              </span>
            </div>

            <a
              href={selectedNode.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-center"
            >
              記事を開く ↗
            </a>

            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">
                着リンク元（{selectedLinks.inbound.length}件）
              </p>
              {selectedLinks.inbound.length === 0 ? (
                <p className="text-xs text-red-400">どの記事からもリンクされていません</p>
              ) : (
                <ul className="space-y-1">
                  {selectedLinks.inbound.map((n) => (
                    <li key={n.id} className="flex items-center gap-1">
                      <button
                        onClick={() => handleListItemClick(n)}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex-1 text-left truncate"
                        title={n.title}
                      >
                        {n.title}
                      </button>
                      <a href={n.link} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-indigo-500 flex-shrink-0 text-xs">↗</a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">
                発リンク先（{selectedLinks.outbound.length}件）
              </p>
              {selectedLinks.outbound.length === 0 ? (
                <p className="text-xs text-gray-400">他の記事へのリンクがありません</p>
              ) : (
                <ul className="space-y-1">
                  {selectedLinks.outbound.map((n) => (
                    <li key={n.id} className="flex items-center gap-1">
                      <button
                        onClick={() => handleListItemClick(n)}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex-1 text-left truncate"
                        title={n.title}
                      >
                        {n.title}
                      </button>
                      <a href={n.link} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-indigo-500 flex-shrink-0 text-xs">↗</a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex flex-col gap-2">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white">
              着リンクが少ない記事
            </h3>
            <p className="text-xs text-gray-400">タイトルをクリックするとグラフ上の位置を確認できます。↗ で記事を開きます。</p>
            {loading && <p className="text-xs text-gray-400 animate-pulse">読み込み中...</p>}
            <ul className="space-y-0.5 mt-1">
              {sortedByInbound.map((n) => {
                const s = statsMap.get(n.id);
                const isHighlighted = n.id === highlightedNodeId;
                return (
                  <li
                    key={n.id}
                    className={`flex items-center gap-2 py-1.5 px-2 rounded-lg border-b border-gray-100 dark:border-gray-700 last:border-0 transition-colors ${isHighlighted ? "bg-yellow-50 dark:bg-yellow-900/20" : "hover:bg-gray-50 dark:hover:bg-gray-700/50"}`}
                  >
                    <button
                      onClick={() => handleListItemClick(n)}
                      className="text-xs text-gray-700 dark:text-gray-300 hover:text-indigo-600 flex-1 min-w-0 truncate text-left"
                      title={`${n.title}（クリックでグラフ上の位置を確認）`}
                    >
                      {n.title}
                    </button>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className={`text-xs ${inboundColor(s?.inbound ?? 0)}`} title="着リンク数">
                        ↓{s?.inbound ?? 0}
                      </span>
                      <span className="text-xs text-gray-400" title="発リンク数">
                        ↑{s?.outbound ?? 0}
                      </span>
                      <a
                        href={n.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-400 hover:text-indigo-500 text-xs"
                        title="記事を開く"
                        onClick={(e) => e.stopPropagation()}
                      >
                        ↗
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
