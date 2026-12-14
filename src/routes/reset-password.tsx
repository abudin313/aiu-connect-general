import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset password — AIU Connect" }] }),
  component: ResetPage,
});

function ResetPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"request" | "set">("request");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      setMode("set");
    }
  }, []);

  const requestReset = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Check your email for the reset link.");
  };

  const setNewPassword = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated. You can now sign in.");
  };

  return (
    <div className="bg-hero-gradient flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="glass w-full max-w-md rounded-3xl p-8">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <h1 className="text-center font-display text-3xl font-bold">
          {mode === "request" ? "Reset password" : "Set new password"}
        </h1>
        {mode === "request" ? (
          <form onSubmit={requestReset} className="mt-6 space-y-3">
            <input type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm" />
            <Button type="submit" variant="hero" size="lg" disabled={loading} className="w-full">{loading ? "Sending…" : "Send reset link"}</Button>
          </form>
        ) : (
          <form onSubmit={setNewPassword} className="mt-6 space-y-3">
            <input type="password" required minLength={6} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm" />
            <Button type="submit" variant="hero" size="lg" disabled={loading} className="w-full">{loading ? "Updating…" : "Update password"}</Button>
          </form>
        )}
        <p className="mt-5 text-center text-xs text-muted-foreground">
          <Link to="/login" className="hover:text-primary">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
