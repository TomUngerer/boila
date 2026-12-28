import { toast } from "../../web/ui/toast"
export const showErrorToast = (message: string, _position?: string) => toast(message, "error")
