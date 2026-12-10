export {
  sendIsHeld,
  type SendSources,
} from "@/lib/external-sends/external-sends";
export { heldSend } from "@/lib/external-sends/held-send";
// The public entry of lib/external-sends: whether an external send is held because O6 cannot confirm it yet, and the refusal it gets.
