// Публичные настройки кабинета (ТЕСТОВЫЙ проект Supabase olgalight-test).
// Publishable-ключ публичный по замыслу: доступ к данным ограничен правилами RLS.
// Секретные ключи (service_role, Stripe, Tribute, Resend, токен бота) сюда НЕ кладём.
export const CONFIG = {
  supabaseUrl: "https://moshfhiejeumagycaqut.supabase.co",
  supabaseAnonKey: "sb_publishable_gy-hOT1QblQ76s32XBoiPQ_GN5OwJRv",
  telegramBot: "OlgaLightEvents_bot",
  telegramEnabled: false, // включить после /setdomain olgalightclub.com у бота и TELEGRAM_BOT_TOKEN в Supabase
  storeUrl: "/account/meditations/", // витрина: фрагменты, описания, покупка (скрытая тестовая)
  contactEmail: "ol@olgalightclub.com",
};
