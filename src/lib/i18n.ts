import { useEffect, useState } from "react";

export const ZUKA_LANGS = [
  { code: "en", flag: "🇬🇧", label: "English" },
  { code: "sw", flag: "🇹🇿", label: "Kiswahili" },
  { code: "fr", flag: "🇫🇷", label: "Français" },
  { code: "ar", flag: "🇸🇦", label: "العربية" },
  { code: "es", flag: "🇪🇸", label: "Español" },
  { code: "pt", flag: "🇧🇷", label: "Português" },
  { code: "zh", flag: "🇨🇳", label: "中文" },
] as const;

export type ZukaLangCode = (typeof ZUKA_LANGS)[number]["code"];

const DICT: Record<ZukaLangCode, Record<string, string>> = {
  en: {
    login: "Log In", signup: "Create New Account", email: "Email address", password: "Password",
    fullName: "Full name", username: "Username", forgot: "Forgotten password?",
    feed: "Feed", reels: "Reels", friends: "Friends", messages: "Messages",
    marketplace: "Marketplace", wallet: "Wallet", safePay: "Safe-Pay",
    createPost: "What's on your mind?", search: "Search ZUKA", logout: "Log Out",
    language: "Language", newContract: "+ Contract", lockContract: "Lock Contract", photo: "Photo", video: "Video", music: "Music", createStory: "Create story", yourStory: "Your story", feeds: "Feeds", saved: "Saved", groups: "Groups", pages: "Pages", foundations: "Foundations", events: "Events", helpSupport: "Help & support", settingsPrivacy: "Settings & privacy",
  },
  sw: {
    login: "Ingia", signup: "Fungua Akaunti Mpya", email: "Barua pepe (Email)", password: "Nenosiri (Password)",
    fullName: "Jina kamili", username: "Jina la mtumiaji (Username)", forgot: "Umesahau nenosiri?",
    feed: "Nyumbani", reels: "Reels", friends: "Marafiki", messages: "Ujumbe",
    marketplace: "Soko", wallet: "Pochi (Wallet)", safePay: "Safe-Pay",
    createPost: "Unafikiria nini leo?", search: "Tafuta ZUKA", logout: "Toka",
    language: "Lugha", newContract: "+ Mkataba", lockContract: "Funga Mkataba", photo: "Picha", video: "Video", music: "Muziki", createStory: "Unda hadithi", yourStory: "Hadithi yako", feeds: "Machapisho", saved: "Zilizohifadhiwa", groups: "Makundi", pages: "Kurasa", foundations: "Mifuko ya Msaada", events: "Matukio", helpSupport: "Msaada", settingsPrivacy: "Mipangilio na faragha",
  },
  fr: {
    login: "Se connecter", signup: "Créer un compte", email: "Adresse e-mail", password: "Mot de passe",
    fullName: "Nom complet", username: "Nom d'utilisateur", forgot: "Mot de passe oublié ?",
    feed: "Accueil", reels: "Reels", friends: "Amis", messages: "Messages",
    marketplace: "Marketplace", wallet: "Portefeuille", safePay: "Safe-Pay",
    createPost: "Quoi de neuf ?", search: "Rechercher sur ZUKA", logout: "Déconnexion",
    language: "Langue", newContract: "+ Contrat", lockContract: "Verrouiller le contrat", photo: "Photo", video: "Vidéo", music: "Musique", createStory: "Créer une story", yourStory: "Votre story", feeds: "Fils", saved: "Enregistrements", groups: "Groupes", pages: "Pages", foundations: "Fondations", events: "Événements", helpSupport: "Aide et assistance", settingsPrivacy: "Paramètres et confidentialité",
  },
  ar: {
    login: "تسجيل الدخول", signup: "إنشاء حساب جديد", email: "البريد الإلكتروني", password: "كلمة المرور",
    fullName: "الاسم الكامل", username: "اسم المستخدم", forgot: "هل نسيت كلمة المرور؟",
    feed: "الرئيسية", reels: "ريلز", friends: "الأصدقاء", messages: "الرسائل",
    marketplace: "المتجر", wallet: "المحفظة", safePay: "Safe-Pay",
    createPost: "بم تفكر؟", search: "بحث في ZUKA", logout: "تسجيل الخروج",
    language: "اللغة", newContract: "+ عقد", lockContract: "تأمين العقد", photo: "صورة", video: "فيديو", music: "موسيقى", createStory: "إنشاء قصة", yourStory: "قصتك", feeds: "آخر الأخبار", saved: "العناصر المحفوظة", groups: "المجموعات", pages: "الصفحات", foundations: "المؤسسات", events: "المناسبات", helpSupport: "المساعدة والدعم", settingsPrivacy: "الإعدادات والخصوصية",
  },
  es: {
    login: "Iniciar sesión", signup: "Crear cuenta nueva", email: "Correo electrónico", password: "Contraseña",
    fullName: "Nombre completo", username: "Nombre de usuario", forgot: "¿Olvidaste tu contraseña?",
    feed: "Inicio", reels: "Reels", friends: "Amigos", messages: "Mensajes",
    marketplace: "Tienda", wallet: "Billetera", safePay: "Safe-Pay",
    createPost: "¿Qué estás pensando?", search: "Buscar en ZUKA", logout: "Cerrar sesión",
    language: "Idioma", newContract: "+ Contrato", lockContract: "Bloquear contrato", photo: "Foto", video: "Video", music: "Música", createStory: "Crear historia", yourStory: "Tu historia", feeds: "Noticias", saved: "Guardado", groups: "Grupos", pages: "Páginas", foundations: "Fundaciones", events: "Eventos", helpSupport: "Ayuda y soporte", settingsPrivacy: "Configuración y privacidad",
  },
  pt: {
    login: "Entrar", signup: "Criar nova conta", email: "E-mail", password: "Senha",
    fullName: "Nome completo", username: "Nome de usuário", forgot: "Esqueceu a senha?",
    feed: "Início", reels: "Reels", friends: "Amigos", messages: "Mensagens",
    marketplace: "Loja", wallet: "Carteira", safePay: "Safe-Pay",
    createPost: "No que você está pensando?", search: "Pesquisar no ZUKA", logout: "Sair",
    language: "Idioma", newContract: "+ Contrato", lockContract: "Bloquear contrato", photo: "Foto", video: "Vídeo", music: "Música", createStory: "Criar story", yourStory: "Seu story", feeds: "Feeds", saved: "Salvos", groups: "Grupos", pages: "Páginas", foundations: "Fundações", events: "Eventos", helpSupport: "Ajuda e suporte", settingsPrivacy: "Configurações e privacidade",
  },
  zh: {
    login: "登录", signup: "创建新账户", email: "电子邮箱", password: "密码",
    fullName: "全名", username: "用户名", forgot: "忘记密码？",
    feed: "动态", reels: "短视频", friends: "好友", messages: "消息",
    marketplace: "商城", wallet: "钱包", safePay: "安全付",
    createPost: "分享新鲜事...", search: "搜索 ZUKA", logout: "退出登录",
    language: "语言", newContract: "+ 新合同", lockContract: "锁定合同", photo: "照片", video: "视频", music: "音乐", createStory: "创建快拍", yourStory: "你的快拍", feeds: "动态消息", saved: "收藏夹", groups: "小组", pages: "公共主页", foundations: "公益基金", events: "活动", helpSupport: "帮助与支持", settingsPrivacy: "设置与隐私",
  },
};

export function getZukaLang(): ZukaLangCode {
  try {
    const saved = localStorage.getItem("zuka_lang") as ZukaLangCode | null;
    if (saved && DICT[saved]) return saved;
  } catch {}
  return "en";
}

export function setZukaLang(code: ZukaLangCode) {
  try {
    localStorage.setItem("zuka_lang", code);
    document.documentElement.lang = code;
    document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
    window.dispatchEvent(new Event("zuka-lang-change"));
  } catch {}
}

export function useZukaLang() {
  const [lang, setLang] = useState<ZukaLangCode>(getZukaLang);
  useEffect(() => {
    const sync = () => setLang(getZukaLang());
    window.addEventListener("zuka-lang-change", sync);
    return () => window.removeEventListener("zuka-lang-change", sync);
  }, []);
  const t = (key: string) => DICT[lang]?.[key] || DICT.en[key] || key;
  return { lang, setLang: setZukaLang, t };
}

const PHRASE_MAP: Record<string, Record<string, string>> = {
  sw: {
    "Chat with friends": "Piga soga na marafiki", "Ask anything instantly": "Uliza chochote papo hapo",
    "Latest posts & news": "Machapisho na habari mpya", "Saved posts & photos": "Machapisho na picha zilizohifadhiwa",
    "Connect with communities": "Ungana na jamii", "Business & creator pages": "Kurasa za biashara na watayarishi",
    "Global fundraisers & support": "Michango na misaada ya kimataifa", "Upcoming events & meetups": "Matukio na mikutano ijayo",
    "Orders & Escrow": "Oda na Mkataba Salama (Escrow)",
    "Released": "Zilizotolewa",
    "Seller Safe-Pay Rules:": "Sheria za Muuzaji (Safe-Pay):",
    "1. Buyer funds are safely held by ZUKA before you ship.": "1. Fedha za mnunuzi zinashikiliwa kwa usalama na ZUKA kabla hujatuma mzigo.",
    "2. Buyer receives both a": "2. Mnunuzi anapokea",
    "Confirm Link": "Kiungo cha Uthibitisho",
    "and a": "na",
    "4-Digit PIN": "PIN ya Tarakimu 4",
    "—once you deliver, remind the buyer to confirm via link or send you their 4-Digit PIN.": "—ukishafikisha mzigo, mkumbushe mnunuzi athibitishe kwa kiungo au akupe PIN yake ya tarakimu 4.",
    "3. If no dispute is raised after agreed time + 1h grace, funds auto-release to your wallet.": "3. Kama hakuna malalamiko baada ya muda uliokubaliwa + saa 1 ya ziada, fedha zinaachiwa kiotomatiki kwenye pochi yako.",
    "Buyer Safe-Pay Rules:": "Sheria za Mnunuzi (Safe-Pay):",
    "1. Your money stays safely locked in ZUKA until you receive your item.": "1. Fedha zako zinabaki zimefungwa kwa usalama ndani ya ZUKA mpaka upokee mzigo wako.",
    "2. Confirm delivery via link (online) or send your 4-Digit PIN to seller (offline) only after receiving your item.": "2. Thibitisha kupokea mzigo kwa kiungo (mtandaoni) au mpe muuzaji PIN yako ya tarakimu 4 (ana kwa ana) baada ya kupokea mzigo wako tu.",
    "3. Report Not Received before agreed time + 1h grace if item fails to arrive.": "3. Ripoti kutopokea mzigo kabla ya muda uliokubaliwa + saa 1 ya ziada ikiwa mzigo haujafika.",
    "Confirm Delivery & Release": "Thibitisha Kupokea & Achia Fedha",
    "Verify PIN": "Thibitisha PIN",
    "Mark as Shipped": "Weka Kuwa Umetumwa",
    "My Sales": "Mauzo Yangu", "My Purchases": "Manunuzi Yangu", "Wallet": "Pochi", "Marketplace": "Soko",
    "Friends": "Marafiki", "Notifications": "Taarifa", "Profile": "Wasifu", "Settings": "Mipangilio",
    "Save": "Hifadhi", "Cancel": "Ghairi", "Post": "Chapisha", "Send": "Tuma", "Share": "Shiriki",
    "Like": "Penda", "Comment": "Toa maoni", "Follow": "Fuata", "Following": "Unafuata",
    "Edit profile": "Hariri wasifu", "Add friend": "Ongeza rafiki", "Message": "Ujumbe",
    "Search": "Tafuta", "Loading...": "Inapakia...", "Loading notifications...": "Inapakia taarifa...", "Loading Marketplace...": "Inapakia soko...", "Loading Reels...": "Inapakia Reels...", "Loading people...": "Inapakia watu...", "Suggestions": "Mapendekezo", "Requests": "Maombi", "Your friends": "Marafiki zako", "Search people on ZUKA...": "Tafuta watu kwenye ZUKA...", "Search Marketplace": "Tafuta sokoni", "Browse all": "Vinjari vyote", "Your listings": "Bidhaa zako", "Vehicles": "Magari", "Property Rentals": "Nyumba za kupanga", "Electronics": "Vifaa vya umeme", "Filters": "Chuja", "Orders & Payout": "Oda na Malipo", "Create": "Unda", "Get Verified": "Pata Tiki ya Bluu",
  },
  fr: {
    "Chat with friends": "Discuter avec des amis", "Ask anything instantly": "Demandez n'importe quoi",
    "Latest posts & news": "Dernières publications", "Saved posts & photos": "Publications enregistrées",
    "Connect with communities": "Rejoindre des communautés", "Business & creator pages": "Pages professionnelles",
    "Global fundraisers & support": "Collectes de fonds", "Upcoming events & meetups": "Événements à venir",
    "My Sales": "Mes ventes", "My Purchases": "Mes achats", "Wallet": "Portefeuille", "Marketplace": "Marketplace",
    "Friends": "Amis", "Notifications": "Notifications", "Profile": "Profil", "Settings": "Paramètres",
    "Save": "Enregistrer", "Cancel": "Annuler", "Post": "Publier", "Send": "Envoyer", "Share": "Partager",
    "Like": "J'aime", "Comment": "Commenter", "Follow": "Suivre", "Following": "Abonné",
  },
  ar: { "Chat with friends": "الدردشة مع الأصدقاء", "Ask anything instantly": "اسأل أي شيء فوراً", "Latest posts & news": "أحدث المنشورات والأخبار", "Saved posts & photos": "المنشورات والصور المحفوظة", "Connect with communities": "تواصل مع المجتمعات", "Business & creator pages": "صفحات الأعمال والمبدعين", "Global fundraisers & support": "جمع التبرعات والدعم", "Upcoming events & meetups": "الأحداث القادمة", "My Sales": "مبيعاتي", "My Purchases": "مشترياتي", "Wallet": "المحفظة", "Marketplace": "المتجر", "Friends": "الأصدقاء", "Notifications": "الإشعارات", "Profile": "الملف الشخصي", "Settings": "الإعدادات", "Save": "حفظ", "Cancel": "إلغاء", "Post": "نشر", "Send": "إرسال", "Share": "مشاركة" },
  es: { "Chat with friends": "Chatea con amigos", "Ask anything instantly": "Pregunta lo que sea al instante", "Latest posts & news": "Últimas publicaciones y noticias", "Saved posts & photos": "Publicaciones guardadas", "Connect with communities": "Conecta con comunidades", "Business & creator pages": "Páginas de negocios", "Global fundraisers & support": "Recaudación de fondos", "Upcoming events & meetups": "Próximos eventos", "My Sales": "Mis ventas", "My Purchases": "Mis compras", "Wallet": "Billetera", "Marketplace": "Tienda", "Friends": "Amigos", "Notifications": "Notificaciones", "Profile": "Perfil", "Settings": "Configuración", "Save": "Guardar", "Cancel": "Cancelar", "Post": "Publicar", "Send": "Enviar", "Share": "Compartir" },
  pt: { "Chat with friends": "Converse com amigos", "Ask anything instantly": "Pergunte qualquer coisa", "Latest posts & news": "Últimas publicações e notícias", "Saved posts & photos": "Publicações salvas", "Connect with communities": "Conecte-se com comunidades", "Business & creator pages": "Páginas comerciais", "Global fundraisers & support": "Arrecadações globais", "Upcoming events & meetups": "Próximos eventos", "My Sales": "Minhas vendas", "My Purchases": "Minhas compras", "Wallet": "Carteira", "Marketplace": "Loja", "Friends": "Amigos", "Notifications": "Notificações", "Profile": "Perfil", "Settings": "Configurações", "Save": "Salvar", "Cancel": "Cancelar", "Post": "Publicar", "Send": "Enviar", "Share": "Compartilhar" },
  zh: { "Chat with friends": "与好友聊天", "Ask anything instantly": "随时提问", "Latest posts & news": "最新动态与新闻", "Saved posts & photos": "已保存的帖子和照片", "Connect with communities": "加入社区", "Business & creator pages": "商家与创作者主页", "Global fundraisers & support": "全球筹款与支持", "Upcoming events & meetups": "即将举行的活动", "My Sales": "我的销售", "My Purchases": "我的购买", "Wallet": "钱包", "Marketplace": "商城", "Friends": "好友", "Notifications": "通知", "Profile": "个人主页", "Settings": "设置", "Save": "保存", "Cancel": "取消", "Post": "发布", "Send": "发送", "Share": "分享" },
};

export function ZukaAutoTranslator(){const{lang}=useZukaLang();useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";if(lang==="en")return;const m=PHRASE_MAP[lang];if(!m)return;let tmr:any;const run=()=>{o.disconnect();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const r=n.nodeValue?.trim();if(r&&m[r]&&n.nodeValue!==m[r])n.nodeValue=n.nodeValue.replace(r,m[r]);}document.querySelectorAll("input[placeholder]").forEach(e=>{const p=e.placeholder?.trim();if(p&&m[p])e.placeholder=m[p];});o.observe(document.body,{childList:true,subtree:true});};const o=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(run,80);});run();return()=>{clearTimeout(tmr);o.disconnect();};},[lang]);return null;}
