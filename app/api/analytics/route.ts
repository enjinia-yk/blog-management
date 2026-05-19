import { NextRequest, NextResponse } from "next/server";
import { getGA4Client, getPropertyId } from "@/lib/ga4";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = Number(searchParams.get("days") ?? 30);

    const client = getGA4Client();
    const property = getPropertyId();

    const [overviewRes, pagesRes, channelsRes, dailyRes] = await Promise.all([
      client.runReport({
        property,
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
        metrics: [
          { name: "screenPageViews" },
          { name: "sessions" },
          { name: "activeUsers" },
          { name: "averageSessionDuration" },
          { name: "bounceRate" },
        ],
      }),
      client.runReport({
        property,
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
        dimensions: [{ name: "pagePath" }, { name: "pageTitle" }],
        metrics: [{ name: "screenPageViews" }],
        orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
        limit: 10,
      }),
      client.runReport({
        property,
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
        dimensions: [{ name: "sessionDefaultChannelGroup" }],
        metrics: [{ name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      }),
      client.runReport({
        property,
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
        dimensions: [{ name: "date" }],
        metrics: [{ name: "screenPageViews" }, { name: "sessions" }],
        orderBys: [{ dimension: { dimensionName: "date" } }],
      }),
    ]);

    const overview = overviewRes[0]?.rows?.[0]?.metricValues ?? [];
    const stats = {
      pageViews: Number(overview[0]?.value ?? 0),
      sessions: Number(overview[1]?.value ?? 0),
      activeUsers: Number(overview[2]?.value ?? 0),
      avgSessionDuration: Number(overview[3]?.value ?? 0),
      bounceRate: Number(overview[4]?.value ?? 0),
    };

    const topPages = (pagesRes[0]?.rows ?? []).map((row) => ({
      path: row.dimensionValues?.[0]?.value ?? "",
      title: row.dimensionValues?.[1]?.value ?? "",
      pageViews: Number(row.metricValues?.[0]?.value ?? 0),
    }));

    const channels = (channelsRes[0]?.rows ?? []).map((row) => ({
      channel: row.dimensionValues?.[0]?.value ?? "不明",
      sessions: Number(row.metricValues?.[0]?.value ?? 0),
    }));

    const daily = (dailyRes[0]?.rows ?? []).map((row) => {
      const d = row.dimensionValues?.[0]?.value ?? "";
      return {
        date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
        pageViews: Number(row.metricValues?.[0]?.value ?? 0),
        sessions: Number(row.metricValues?.[1]?.value ?? 0),
      };
    });

    return NextResponse.json({ stats, topPages, channels, daily });
  } catch (err) {
    const message = err instanceof Error ? err.message : "不明なエラー";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
