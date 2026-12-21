# Boykisser SHOP AI（Gemini + Cloudflare Workers）

このフォルダの `worker.js` が、Gemini APIキーをブラウザに公開せずにAI会話を中継します。

## 初回設定

1. Google AI StudioでGemini APIキーを作成します： https://aistudio.google.com/app/apikey
2. Cloudflareにログインし、Workers & Pagesから新しいWorkerを作成します： https://dash.cloudflare.com/
3. Workerのコード編集画面を開き、最初から入っているコードをすべて消して、このリポジトリの `cloudflare-worker/worker.js` の内容を丸ごと貼り付けてDeployします。
4. 作成したWorkerの Settings → Variables and Secrets → Add を開きます。
5. Typeを **Secret** にし、Nameに `GEMINI_API_KEY`、Valueに手順1で作ったキーを貼り付けて保存・Deployします。APIキーをチャットやGitHubに貼らないでください。
6. Workerの Overviewに表示される `https://....workers.dev` のURLをコピーします。
7. BoykisserのSHOPを開き、「会話する」→「AI接続設定」にWorker URLを貼り、「接続先を保存」を押します。
8. 入力欄からBoykisserに話しかけます。

## 補足

- Workerは `https://sh-fan2019.github.io` からのアクセスだけを許可します。
- Gemini APIの利用にはGoogle側の利用制限・料金条件が適用される場合があります。AI Studioで利用状況を確認してください。
- 会話履歴は利用者のブラウザ内に保存されます。Worker側では会話を保存しません。
- APIキーは必ずCloudflareのSecretとして登録し、公開コードには書かないでください。

公式ドキュメント：
- Cloudflare WorkerをDashboardから作成：https://developers.cloudflare.com/workers/get-started/dashboard/
- Worker Secretの設定：https://developers.cloudflare.com/workers/configuration/secrets/
- Gemini API：https://ai.google.dev/gemini-api/docs
