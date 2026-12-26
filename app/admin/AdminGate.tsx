"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/adminClient";

type State = "checking" | "signed_out" | "admin";

export default function AdminGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // The database decides who is an admin, this only picks which screen to show.
  const checkAdmin = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return false;
    const { data: isAdmin } = await supabase.rpc("is_admin");
    return isAdmin === true;
  };

  useEffect(() => {
    checkAdmin()
      .then((ok) => setState(ok ? "admin" : "signed_out"))
      .catch(() => setState("signed_out"));
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setState("signed_out");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const handleLogin = async () => {
    if (!email || !password || busy) return;
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setError("Incorrect email or password");
    } else if (await checkAdmin()) {
      setPassword("");
      setState("admin");
    } else {
      await supabase.auth.signOut();
      setError("This account has no admin access");
    }
    setBusy(false);
  };

  if (state === "checking") {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400 text-sm">Loading...</div>;
  }

  if (state === "signed_out") {
    const inputClass = "border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors";
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 w-full max-w-sm">
          <h1 className="text-2xl font-bold text-dark mb-2 text-center">Admin Access</h1>
          <p className="text-gray-400 text-sm text-center mb-8">GHAR Organization — Admin Panel</p>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
            <input type="email" autoComplete="username" aria-label="Email" placeholder="Email" value={email}
              onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            <input type="password" autoComplete="current-password" aria-label="Password" placeholder="Password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            {error && <p role="alert" className="text-red-500 text-xs text-center">{error}</p>}
            <button type="submit" disabled={busy}
              className="bg-primary hover:bg-secondary text-white py-3 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50">
              {busy ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-gray-50 px-6 pt-4 flex justify-end">
        <button onClick={() => supabase.auth.signOut()} className="text-xs text-gray-500 hover:text-primary underline">
          Log out
        </button>
      </div>
      {children}
    </>
  );
}
