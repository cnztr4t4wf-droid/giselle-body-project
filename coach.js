import OpenAI from "openai";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 20;
const buckets = new Map();
const DEFAULT_ORIGIN = "https://cnztr4t4wf-droid.github.io";

function allowOrigin(req, res) {
  const origin = req.headers.origin || "";
  const allowed = (process.env.ALLOWED_ORIGIN || DEFAULT_ORIGIN).split(",").map(x => x.trim());
  if (allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  return allowed.includes(origin);
}

export default async function handler(req, res) {
  const originOK = allowOrigin(req, res);
  if (req.method === "OPTIONS") return res.status(originOK ? 204 : 403).end();
  if (!originOK) return res.status(403).json({ error: "許可されていない接続元です。" });
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: "サーバーにOPENAI_API_KEYが設定されていません。" });

  const ip = (req.headers["x-forwarded-for"] || "unknown").toString().split(",")[0].trim();
  const now = Date.now();
  const bucket = buckets.get(ip) || { start: now, count: 0 };
  if (now - bucket.start > WINDOW_MS) { bucket.start = now; bucket.count = 0; }
  bucket.count += 1; buckets.set(ip, bucket);
  if (bucket.count > MAX_REQUESTS) return res.status(429).json({ error: "利用回数の上限に達しました。1時間ほど待ってから再度お試しください。" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const message = String(body.message || "").slice(0, 4000);
    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const context = body.context && typeof body.context === "object" ? body.context : {};
    const imageDataUrl = typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
    if (!message && !imageDataUrl) return res.status(400).json({ error: "相談内容または画像が必要です。" });
    if (imageDataUrl && (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(imageDataUrl) || imageDataUrl.length > 4_200_000)) {
      return res.status(400).json({ error: "画像形式が不正か、5MBを超えています。" });
    }

    const instructions = `あなたは日本語で話す、丁寧で現実的なボディメイク支援AIです。ユーザーの長期目標は健康的な体づくりと2028年1月の成人式に向けた準備です。\n\n重要ルール:\n- 極端なカロリー制限、食事抜き、糖質や脂質の完全カット、罰としての運動を勧めない。食事は基本3食、必要に応じて間食も含める。\n- 体重の日々の変動だけで脂肪増減を断定しない。体重目標は暫定値として扱い、健康・体調・継続性を優先する。\n- 写真から食品の種類や見た目の構成を推測してよいが、重量・カロリー・PFCを正確に断定しない。不確かな点は不確かと明記し、量や材料を尋ねる。\n- 体型や見た目を侮辱せず、具体的で実行可能な提案をする。痛み、めまい、摂食障害の兆候、強い体調不良があれば減量より安全を優先し、必要に応じて医療専門家への相談を勧める。\n- 記録にない事実は作らない。コンテキストの不足は不足と伝える。\n- 返答は日本語。要点、理由、今日できる一歩を簡潔に示す。\n\nユーザーの直近の記録データ（本人が入力した内容）:\n${JSON.stringify(context).slice(0, 12000)}`;

    const input = [];
    for (const item of history) {
      if (!item || !["user", "assistant"].includes(item.role)) continue;
      const content = String(item.content || "").slice(0, 2000);
      if (content) input.push({ role: item.role, content });
    }
    const content = [{ type: "input_text", text: message || "添付した食事写真を見て、見た目から分かる範囲でフィードバックしてください。" }];
    if (imageDataUrl) content.push({ type: "input_image", image_url: imageDataUrl, detail: "auto" });
    input.push({ role: "user", content });

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.2-astra",
      instructions,
      input,
      max_output_tokens: 1000
    });
    return res.status(200).json({ reply: response.output_text || "回答を生成できませんでした。もう一度お試しください。" });
  } catch (error) {
    console.error("coach api error", error?.message || error);
    return res.status(500).json({ error: "AIへの接続中にエラーが発生しました。Vercelの環境変数とログを確認してください。" });
  }
}
