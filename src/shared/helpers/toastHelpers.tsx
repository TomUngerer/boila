import { toast } from "../../web/ui/toast"

/** Kept for the data hooks that still call these names. */
export const showSuccessToast = (message: string, _position?: string) => toast(message, "success")
export const showErrorToast = (message: string, _position?: string) => toast(message, "error")
