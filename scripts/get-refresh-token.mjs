/**
 * 一度だけ実行してGA4のリフレッシュトークンを取得するスクリプト
 * 使い方: node scripts/get-refresh-token.mjs
 */

import { OAuth2Client } from "google-auth-library";
import http from "http";
import { readFileSync } from "fs";

// .env.local から CLIENT_ID と CLIENT_SECRET を読み込む
function loadEnv() {
  try {
    const content = readFileSync(".env.local", "utf-8");
    const env = {};
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      env[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
    }
    return env;
  } catch {
    return {};
  }
}

const env = loadEnv();
const CLIENT_ID = env.GA4_CLIENT_ID;
const CLIENT_SECRET = env.GA4_CLIENT_SECRET;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("エラー: .env.local に GA4_CLIENT_ID と GA4_CLIENT_SECRET を先に設定してください");
  process.exit(1);
}

const REDIRECT_URI = "http://localhost:3001/callback";
const oauth2Client = new OAuth2Client(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  scope: ["https://www.googleapis.com/auth/analytics.readonly"],
  prompt: "consent",
});

console.log("\n========================================");
console.log("  GA4 リフレッシュトークン取得ツール");
console.log("========================================\n");
console.log("以下のURLをブラウザで開いてGoogleアカウントにログインしてください:\n");
console.log(authUrl);
console.log("\n認証が完了すると自動的にトークンが表示されます...\n");

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:3001");
  const code = url.searchParams.get("code");

  if (!code) {
    res.writeHead(400);
    res.end("エラー: 認証コードが見つかりません");
    return;
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`
      <html><body style="font-family:sans-serif;padding:40px">
        <h2>✅ 認証成功！</h2>
        <p>このタブを閉じて、ターミナルに戻ってください。</p>
      </body></html>
    `);

    console.log("✅ リフレッシュトークンが取得できました！\n");
    console.log(".env.local に以下の行を追加してください:\n");
    console.log(`GA4_REFRESH_TOKEN=${tokens.refresh_token}\n`);

    server.close();
  } catch (e) {
    res.writeHead(500);
    res.end("エラー: " + e.message);
    console.error("エラー:", e.message);
    server.close();
  }
});

server.listen(3001, () => {
  console.log("ブラウザで認証が完了するのを待っています...");
});
