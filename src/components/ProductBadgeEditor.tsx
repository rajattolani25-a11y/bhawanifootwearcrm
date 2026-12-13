import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { badges, ProductBadge } from "./ProductBadge";

export function ProductBadgeEditor({ productId }: { productId: string }) {
  const { isOwner, loading } = useAuth();
  const client = useQueryClient();
  const queryKey = ["product-badge", productId];
  const query = useQuery({
    queryKey,
    enabled: isOwner && !loading,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("catalog_badge")
        .eq("id", productId)
        .single();
      if (error) throw error;
      return data;
    },
  });
  const [draft, setDraft] = useState<string>();
  const [saving, setSaving] = useState(false);
  if (!isOwner || loading) return null;
  if (query.isError)
    return (
      <p>
        Badge unavailable. Check setup or{" "}
        <button type="button" onClick={() => void query.refetch()}>
          retry
        </button>
        .
      </p>
    );
  if (!query.data) return null;
  const saved = query.data.catalog_badge ?? "";
  const value = draft ?? saved;
  async function save() {
    if (saving || !query.data) return;
    setSaving(true);
    try {
      const update = supabase
        .from("products")
        .update({ catalog_badge: value || null })
        .eq("id", productId);
      const guarded = saved ? update.eq("catalog_badge", saved) : update.is("catalog_badge", null);
      const { data, error } = await guarded.select("catalog_badge").single();
      if (error || !data || (data.catalog_badge ?? "") !== value) throw Error();
      client.setQueryData(queryKey, data);
      setDraft(undefined);
      toast.success("Catalogue badge saved");
    } catch {
      toast.error("Could not save badge. Reload product details and retry.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="space-y-2 border-t pt-3">
      <label className="block text-sm font-medium">
        Catalogue badge
        <select
          className="mt-1 block h-11 w-full rounded-md border bg-background px-2"
          disabled={saving}
          value={value}
          onChange={(e) => setDraft(e.target.value)}
        >
          <option value="">Off</option>
          {badges.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <ProductBadge value={value} />
      <p className="text-xs text-muted-foreground">
        Manual label. Hidden when sold out. Review stock labels after restocking.
      </p>
      <Button type="button" disabled={saving || value === saved} onClick={() => void save()}>
        {saving ? "Saving…" : "Save badge"}
      </Button>
    </div>
  );
}
