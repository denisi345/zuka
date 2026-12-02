import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 110 }, (_, i) => CURRENT_YEAR - i);

const Signup = () => {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [month, setMonth] = useState("01");
  const [day, setDay] = useState("01");
  const [year, setYear] = useState("2000");
  const [gender, setGender] = useState("Female");
  const [loading, setLoading] = useState(false);


  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return toast({ title: "Enter first and last name", variant: "destructive" });
    setLoading(true);
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const username = `${firstName.trim()}_${lastName.trim()}_${Math.floor(100 + Math.random() * 900)}`.toLowerCase().replace(/[^a-z0-9_]/g, "");
      const birthDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { username, full_name: fullName, birth_date: birthDate, gender } } });
      if (error) throw error;
      if (data.user) await supabase.from("profiles").upsert({ id: data.user.id, username, full_name: fullName, email: email.trim(), birth_date: birthDate } as any);
      toast({ title: "Account created!" });
      navigate("/dashboard");
    } catch (err: any) { toast({ title: "Signup failed", description: err.message, variant: "destructive" }); } finally { setLoading(false); }
  };
  return (
    <div className="min-h-screen bg-[#F0F2F5] flex flex-col items-center justify-center px-4 py-8">
      <h1 className="text-[42px] font-bold text-[#1877F2] tracking-tight mb-4">zuka</h1>
      <div className="w-full max-w-[432px] bg-white rounded-lg shadow-md border border-[#DADDE1] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DADDE1] text-center">
          <h2 className="text-[24px] font-bold text-[#1C1E21]">Create a new account</h2>
          <p className="text-[15px] text-[#606770]">It's quick and easy.</p>
        </div>
        <form onSubmit={handleSignup} className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <input type="text" placeholder="First name" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3 py-2.5 bg-[#F5F6F7] border border-[#CCD0D5] rounded-[5px] text-[15px]" />
            <input type="text" placeholder="Last name" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3 py-2.5 bg-[#F5F6F7] border border-[#CCD0D5] rounded-[5px] text-[15px]" />
          </div>
          <input type="email" placeholder="Email address" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2.5 bg-[#F5F6F7] border border-[#CCD0D5] rounded-[5px] text-[15px]" />
          <input type="password" placeholder="New password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2.5 bg-[#F5F6F7] border border-[#CCD0D5] rounded-[5px] text-[15px]" />
          <div className="grid grid-cols-3 gap-2">
            <select value={month} onChange={(e) => setMonth(e.target.value)} className="p-2 border rounded">{MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}</select>
            <select value={day} onChange={(e) => setDay(e.target.value)} className="p-2 border rounded">{DAYS.map((d) => <option key={d} value={String(d).padStart(2, "0")}>{d}</option>)}</select>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="p-2 border rounded">{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</select>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["Female", "Male", "Custom"].map((g) => (
          <label key={g} className="flex items-center justify-between px-3 py-2 border border-[#CCD0D5] rounded-[5px] text-[15px] cursor-pointer">
            <span>{g}</span>
            <input type="radio" name="gender" value={g} checked={gender === g} onChange={() => setGender(g)} />
          </label>
        ))}
      </div>
      <button type="submit" disabled={loading} className="w-full bg-[#00A400] hover:bg-[#008f00] text-white py-2.5 rounded-[6px] font-bold text-[18px] disabled:opacity-50">
        {loading ? "Signing Up..." : "Sign Up"}
      </button>
      <div className="text-center pt-1">
        <Link to="/login" className="text-[#1877F2] text-[15px] hover:underline">Already have an account?</Link>
      </div>
    </form></div></div>);};export default Signup;
