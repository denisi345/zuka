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
  return null;
};
export default Signup;
