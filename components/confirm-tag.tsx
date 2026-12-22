import { CONFIRM_LABEL } from "@/lib/config";

/** Visible placeholder for a detail that is not confirmed from the brand's channels yet. */
export function ConfirmTag({ dark = false }: { dark?: boolean }) {
  return (
    <span className={dark ? "confirm confirm-dark" : "confirm"} title="This detail still needs to be confirmed from Instagram">
      {CONFIRM_LABEL}
    </span>
  );
}
