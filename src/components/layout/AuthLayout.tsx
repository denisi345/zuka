import type { ReactNode } from "react";
import { ZUKA_LANGS, useZukaLang } from "@/lib/i18n";

interface AuthLayoutProps {
  children: ReactNode;
}

const AuthLayout = ({ children }: AuthLayoutProps) => {
  const { lang, setLang } = useZukaLang();
  return (
    <div className="min-h-screen flex flex-col bg-vercel-black">
      <div className="container mx-auto flex flex-col justify-center items-center px-4 py-12">
        <div className="mb-8 flex items-center justify-center">
          <h1 className="text-3xl font-bold text-gradient">ZUKA</h1>
        </div>

        <div className="w-full max-w-md vercel-card">
          {children}
        </div>

        <div className="mt-6 pt-3 border-t border-white/10 flex flex-wrap justify-center gap-x-3 gap-y-1.5 max-w-md text-xs">
          {ZUKA_LANGS.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLang(item.code)}
              className={`px-2.5 py-1 rounded-full text-xs border transition ${
                lang === item.code
                  ? "bg-blue-600 text-white border-blue-500 font-bold"
                  : "bg-white/5 text-gray-300 border-white/10 hover:bg-white/10"
              }`}
            >
              {item.flag} {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
