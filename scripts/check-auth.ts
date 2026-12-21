import { createHmac, createHash } from "node:crypto";

process.env.TELEGRAM_BOT_TOKEN = "123456:ABC-DEF";

async function main() {
  const { validateLoginWidget, validateWebAppInitData } = await import(
    "../apps/web/src/lib/telegram-auth.ts"
  );

  function widgetHash(data: Record<string, string | number>) {
    const checkString = Object.keys(data)
      .sort()
      .map((k) => `${k}=${data[k]}`)
      .join("\n");
    const secretKey = createHash("sha256")
      .update(process.env.TELEGRAM_BOT_TOKEN!)
      .digest();
    return createHmac("sha256", secretKey).update(checkString).digest("hex");
  }

  const widget = {
    id: 1,
    first_name: "Test",
    auth_date: Math.floor(Date.now() / 1000),
    hash: "",
  };
  widget.hash = widgetHash({
    id: widget.id,
    first_name: widget.first_name,
    auth_date: widget.auth_date,
  });

  validateLoginWidget(widget);
  console.log("widget ok");

  const botToken = process.env.TELEGRAM_BOT_TOKEN!;
  const user = JSON.stringify({ id: 1, first_name: "Test" });
  const auth_date = String(Math.floor(Date.now() / 1000));
  const pairs = [`auth_date=${auth_date}`, `user=${user}`].sort();
  const dataCheckString = pairs.join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");
  const initData = `${pairs.join("&")}&hash=${hash}`;
  validateWebAppInitData(initData);
  console.log("webapp ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
