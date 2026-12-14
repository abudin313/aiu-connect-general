import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload, Wallet, QrCode, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: {
    id: string;
    title: string;
    price: number;
    user_id: string;
    instructor: string | null;
  };
};

export function CourseEnrollModal({ open, onOpenChange, course }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setMessage("");
      setProofFile(null);
      setProofPreview(null);
    }
  }, [open]);

  const { data: seller, isLoading: sellerLoading } = useQuery({
    queryKey: ["instructor-payment", course.user_id],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, payment_method, payment_account, payment_qr_url")
        .eq("user_id", course.user_id)
        .maybeSingle();
      return data;
    },
  });

  const onPickFile = (file: File | null) => {
    setProofFile(file);
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofPreview(file ? URL.createObjectURL(file) : null);
  };

  const submit = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in first");
      if (!proofFile) throw new Error("Upload a payment proof image");
      if (!/^image\/(jpe?g|png|webp)$/.test(proofFile.type)) {
        throw new Error("Proof must be a JPG, PNG, or WebP image");
      }
      if (proofFile.size > 10 * 1024 * 1024) {
        throw new Error("Image too large (max 10 MB)");
      }

      const ext = proofFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `course-${course.id}/${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("payment-proofs")
        .upload(path, proofFile, { contentType: proofFile.type, upsert: false });
      if (upErr) throw upErr;

      const { data: signed } = await supabase.storage
        .from("payment-proofs")
        .createSignedUrl(path, 60 * 60 * 24 * 365);

      const { error: enrErr } = await supabase.from("course_enrollments").upsert(
        {
          course_id: course.id,
          student_id: user.id,
          instructor_id: course.user_id,
          status: "proof_submitted",
          payment_proof_url: signed?.signedUrl ?? path,
          message: message || null,
        },
        { onConflict: "course_id,student_id" },
      );
      if (enrErr) throw enrErr;

      const { data: me } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      const studentName = me?.full_name ?? "A student";
      await supabase.from("notifications").insert({
        user_id: course.user_id,
        type: "enrollment_requested",
        message: `${studentName} requested access to your course: ${course.title}`,
      });
    },
    onSuccess: () => {
      toast.success("Payment proof sent! Instructor will confirm shortly.");
      qc.invalidateQueries({ queryKey: ["my-enrollment", course.id] });
      qc.invalidateQueries({ queryKey: ["enrollments", course.id] });
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enroll in course</DialogTitle>
          <DialogDescription>
            Transfer RM {Number(course.price).toFixed(0)} to the instructor, then upload your proof.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Wallet className="h-3.5 w-3.5" /> Pay the instructor
            </div>
            {sellerLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : seller?.payment_method || seller?.payment_account || seller?.payment_qr_url ? (
              <div className="space-y-2 text-sm">
                {seller.payment_method && (
                  <p><span className="font-medium">Method:</span> {seller.payment_method}</p>
                )}
                {seller.payment_account && (
                  <p className="break-all"><span className="font-medium">Account:</span> {seller.payment_account}</p>
                )}
                {seller.payment_qr_url && (
                  <div className="mt-2">
                    <div className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <QrCode className="h-3 w-3" /> Scan QR
                    </div>
                    <img src={seller.payment_qr_url} alt="Payment QR" className="h-40 w-40 rounded-xl border bg-white object-contain" />
                  </div>
                )}
                <p className="pt-2 text-xs text-muted-foreground">
                  Amount: <span className="font-semibold text-foreground">RM {Number(course.price).toFixed(2)}</span>
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Instructor hasn't set payment details in their profile. Contact them directly to coordinate.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Message to instructor (optional)</label>
            <Textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi, I've transferred the payment. Please give me access."
              maxLength={1000}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Upload payment proof</label>
            {proofPreview ? (
              <div className="relative inline-block">
                <img src={proofPreview} alt="Proof preview" className="max-h-56 rounded-xl border bg-muted object-contain" />
                <button
                  type="button"
                  onClick={() => onPickFile(null)}
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-background/95 text-destructive shadow"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-8 text-sm text-muted-foreground hover:bg-muted/50">
                <Upload className="h-5 w-5" />
                <span>Tap to upload a screenshot</span>
                <span className="text-xs">JPG, PNG, or WebP — max 10 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>

          <Button
            onClick={() => submit.mutate()}
            disabled={submit.isPending || !proofFile}
            variant="hero"
            className="w-full"
            size="lg"
          >
            {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send proof & request access
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
