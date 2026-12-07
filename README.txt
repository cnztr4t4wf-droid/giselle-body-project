GISELLE BODY PROJECT v3.0 — iPhone PWA + AI coach

この版はv2.0の画面・記録機能を引き継ぎ、AIチャットと画像入力のフロントエンド、Vercel用APIを追加しています。既存データを残すため localStorage key `gbp_v1` は変更していません。

重要：ZIPをアップロードしただけではAIはまだ接続されません。GitHub Pagesは静的サイトなので、AI APIはVercel等のサーバーに別途デプロイし、OpenAI APIキーをサーバー環境変数に設定する必要があります。ChatGPT Plus/Freeの契約とOpenAI API利用料は別です。API利用は従量課金です。

構成
- index.html / manifest.webmanifest / sw.js : PWA
- api/coach.js : Vercel serverless API（OpenAI Responses API、サーバー側キー）
- package.json / vercel.json : Vercel設定

セットアップ概要
1) GitHubリポジトリのmainブランチに、このフォルダ内のファイルをアップロードして既存ファイルを置き換える。apiフォルダも作成する。ZIPそのものをGitHubのファイル一覧に置くだけでは動きません。
2) Vercelにログインし、GitHubから同じリポジトリをImportする。Root Directoryはリポジトリのルートのままにする。
3) Vercel Project Settings > Environment Variables に次を追加する。
   OPENAI_API_KEY = OpenAI Platformで発行したAPI key（秘密。GitHubやindex.htmlには絶対に書かない）
   OPENAI_MODEL = gpt-6.2-astra（利用可能なモデルに応じて変更可）
   ALLOWED_ORIGIN = https://cnztr4t4wf-droid.github.io
4) Deployする。公開後、Vercelのドメインを確認する。
5) iPhoneでGISELLE BODY PROJECTを開き、「設定」>「AIコーチ接続設定」に `https://あなたのVercelドメイン/api/coach` を入力して保存。
6) 「コーチ」画面でテキストまたは写真を送って接続テストする。

データ・セキュリティ
- OpenAI APIキーはVercel環境変数だけに置きます。アプリ画面・GitHubに貼らないでください。
- GitHub Pages上の個人用アプリからVercel APIへ接続する設計です。CORSは既定でこのGitHub Pagesのoriginだけ許可します。GitHub PagesのURLが変わったらVercelのALLOWED_ORIGINも変更してください。
- APIは簡易的にIPごとの1時間20リクエスト制限を実装しています。ただしサーバーレス環境のメモリ内制限なので強固な認証・課金防止策ではありません。URLを公開・共有しないでください。利用状況と支出上限をOpenAI Platform側でも設定してください。
- 食事記録・測定・体調メモ・会話文脈の一部はAI回答のためOpenAI APIに送信されます。写真は選択して送信したときだけ送られ、ブラウザ内で縮小してから送信します。機微な情報や顔・個人情報が写った写真は送らないでください。
- 写真から食品の種類は推測できますが、量・カロリー・PFCを正確に判定できるものではありません。必要に応じて量や材料を入力してください。
- 既存の食事・体重・運動等の記録は同じブラウザのlocalStorageに残ります。念のため更新前にアプリの「レポート」からJSONバックアップを取ってください。

更新後にホーム画面アプリが古い画面を表示する場合
- Safariでサイトを再読み込みする。反映に時間がかかる場合は少し待つ。
- PWAのキャッシュはgbp-shell-v3へ更新するよう設定済みです。

健康上の注意
このアプリは医療・栄養指導の代替ではありません。体調不良や痛みがある日は休息を優先し、極端な食事制限や急激な減量をしないでください。
