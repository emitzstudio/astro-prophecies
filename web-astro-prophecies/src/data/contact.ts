// Where booking confirmations go. Free, no server: the visitor's own WhatsApp or email app
// opens with the message already written, and they press send.
// Fill these in to switch on the "Send to us" buttons. Empty = buttons hidden (no invented contact details).
import { ORDER_EMAIL } from "./shop";

/** Admin WhatsApp number with country code, digits only, e.g. "919812345678". */
export const ADMIN_WHATSAPP = "";
/** Admin email for booking copies. Falls back to the shop order email. */
const BOOKING_EMAIL: string = "";
export const ADMIN_EMAIL = BOOKING_EMAIL || ORDER_EMAIL;
