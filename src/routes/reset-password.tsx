import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — My Market" },
      { name: "description", content: "Choose a new password for your My Market account." },
      { property: "og:title", content: "Set a new password — My Market" },
      { property: "og:description", content: "Choose a new password for your My Market account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState("");
  const navigate = useNavigate();
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) { toast.error("Use at least 8 characters"); return; }
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    navigate({ to: "/account" });
  };
  return (
    <form onSubmit={save} className="mx-auto max-w-md space-y-4 px-4 py-24">
      <h1 className="text-3xl font-bold">Set a new password</h1>
      <Input type="password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
      <Button type="submit" variant="gold" className="w-full">Save password</Button>
    </form>
  );
}
