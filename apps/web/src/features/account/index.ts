export {
  NotificationsTrigger,
  type NotificationsWords,
} from "@/features/account/components/notifications-trigger";
export { UnreadFrameCount } from "@/features/account/components/unread-frame-count";
export { NotificationsSlot } from "@/features/account/components/notifications-slot";
export { UserMenuSlot } from "@/features/account/components/user-menu-slot";
export { useUnreadCount } from "@/features/account/hooks/use-unread-count";
export { unreadCountSource } from "@/features/account/store/unread-count-store";
export type { NotificationsMenuProps } from "@/features/account/components/notifications-menu";
export type { UserMenuProps } from "@/features/account/components/user-menu";
export {
  notificationsWords,
  type NotificationsWords as NotificationsMenuWords,
  type RawWords,
} from "@/features/account/lib/notification-words";
export {
  type UserMenuWords,
  userMenuWords,
} from "@/features/account/lib/user-menu-words";
export { SignInCard } from "@/features/account/components/sign-in-card-chunk";
export {
  type SignInWords,
  signInWords,
} from "@/features/account/lib/sign-in-words";
export { InvitationCard } from "@/features/account/components/invitation-card-chunk";
export { VerifyCard } from "@/features/account/components/verify-card-chunk";
export { ForgotCard } from "@/features/account/components/forgot-card-chunk";
export { ResetCard } from "@/features/account/components/reset-card-chunk";
export { ExpiredCard } from "@/features/account/components/expired-card-chunk";
export { FailedCard } from "@/features/account/components/failed-card-chunk";
export { passwordWords } from "@/features/account/lib/password-words";
export { invitationWords } from "@/features/account/lib/invitation-words";
export { verifyWords } from "@/features/account/lib/verify-words";
export { forgotWords } from "@/features/account/lib/forgot-words";
export { resetWords } from "@/features/account/lib/reset-words";
export { expiredWords } from "@/features/account/lib/expired-words";
export { failedWords } from "@/features/account/lib/failed-words";
export { NotificationPreferencesPage } from "@/features/account/components/notification-preferences-page-chunk";
export { notificationPreferencesWords } from "@/features/account/lib/notification-preferences-words";
export { ProfilePage } from "@/features/account/components/profile-page-chunk";
export { profileWords } from "@/features/account/lib/profile-words";
// The public entry of the account feature: the bell, O3 and O2 as slots, the sign-in cards (A1 to A7) and their words.
