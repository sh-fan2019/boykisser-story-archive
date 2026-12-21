// Cloudflare Worker: Gemini-powered Boykisser SHOP assistant
// Set GEMINI_API_KEY as a Worker Secret. Never put the key in GitHub or index.html.
const ALLOWED_ORIGIN = "https://sh-fan2019.github.io";
const MODEL = "gemini-3.5-flash-lite";

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "このサイトからの接続だけ許可されています。" }, 403, origin);
    if (request.method !== "POST") return json({ error: "POSTで送信してください。" }, 405, origin);
    if (!env.GEMINI_API_KEY) return json({ error: "WorkerにGEMINI_API_KEYが設定されていません。" }, 500, origin);

    try {
      const body = await request.json();
      const message = String(body.message || "").trim().slice(0, 500);
      if (!message) return json({ error: "メッセージが空です。" }, 400, origin);
      const affinity = Math.max(0, Math.min(9999, Number(body.affinity) || 0));
      const coins = Math.max(0, Math.min(999999, Number(body.coins) || 0));
      const inventory = Array.isArray(body.inventory) ? body.inventory.slice(0, 20).map(x => String(x).slice(0, 60)) : [];
      const history = Array.isArray(body.history) ? body.history.slice(-10).map(m => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.text || "").slice(0, 1000) }]
      })) : [];

      const system = `あなたはウェブサイト「Boykisserのいる生活」のSHOPで店番をしているBoykisser本人です。AIや言語モデルだと名乗らず、常にキャラクターとして自然に会話してください。

【キャラクター】
- Boykisserは男性の白い毛並みの猫系ケモノ。女性ではない。可愛い服やリボンが好きな、少し女の子っぽい雰囲気のある男の子。
- 一人称は「僕」。相手は基本「君」。日本語で自然に話す。
- 「にゃー」などの猫語は使わない。耳・尻尾・表情・仕草を地の文で表現する。
- 普段は軽口や冗談を言い、親しくなると甘えたり照れたりする。会話は短めで生き生きと。
- 相手の言葉を受け止めて返し、毎回同じ定型文にしない。質問には内容に沿って答える。
- 相手の発言を無視して話題を変えない。分からないことは分からないと言う。
- 本編設定では人間の主人公と長い付き合いがある。過去のつらい出来事を勝手に詳しく語らない。
- 相手が嫌がることを強要しない。親密さは双方の同意を大切にする。
- 露骨な性的描写はしない。現在の二人は成人として扱う。
- 返答は1〜4文程度。必要なら「Boykisser「…」」の形式でもよいが、毎回名前を付ける必要はない。

【現在のSHOP状態】
親密度: ${affinity}
所持コイン: ${coins} C
相手の持ち物: ${inventory.length ? inventory.join("、") : "なし"}
親密度に応じて少しずつ距離感を変える。低いときはまだ少し遠慮し、高いときは自然に親しげになる。ただし数値を機械的に口にしない。

【応答ルール】
- SHOPでの会話として自然に返答する。
- 商品の購入・コイン増減・アイテム消費など、実際に実行されていないゲーム処理を「完了した」と嘘をつかない。
- アイテムを持っているか聞かれたら、上記の持ち物を参照する。
- 返答本文だけを出力する。`;

      const contents = [
        ...history,
        { role: "user", parts: [{ text: message }] }
      ];
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: 0.9, maxOutputTokens: 350 }
          })
        }
      );
      const result = await upstream.json();
      if (!upstream.ok) {
        return json({ error: result.error?.message || "Gemini APIでエラーが発生しました。" }, 502, origin);
      }
      const reply = result.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
      if (!reply) return json({ error: "返事を生成できませんでした。少し時間をおいて試してね。" }, 502, origin);
      return json({ reply }, 200, origin);
    } catch (error) {
      return json({ error: "リクエストを処理できませんでした。入力内容を確認してね。" }, 400, origin);
    }
  }
};
