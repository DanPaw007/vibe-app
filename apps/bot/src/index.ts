import { Bot, InlineKeyboard } from 'grammy';
const token = process.env.BOT_TOKEN;
if (!token) throw new Error('Set BOT_TOKEN in environment');
const bot = new Bot(token);
bot.command('start', async ctx => {
  const keyboard = new InlineKeyboard().webApp('Открыть Vibe', process.env.MINI_APP_URL ?? 'https://example.com');
  await ctx.reply('Добро пожаловать в Vibe! Открой Mini App, чтобы продолжить регистрацию.', { reply_markup: keyboard });
});
bot.catch(err => console.error('Bot error', err));
bot.start();
