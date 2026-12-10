export { notificationsService } from "@/features/account/services/notifications-service.mock";
export type { NotificationsService } from "@/features/account/services/notifications-service";
export { notificationListService } from "@/features/account/services/notification-list-service.mock";
export type { NotificationListService } from "@/features/account/services/notification-list-service";
export { invitationsService } from "@/features/account/services/invitations-service.mock";
export type { InvitationsService } from "@/features/account/services/invitations-service";
export { viewerService } from "@/features/account/services/viewer-service.mock";
export type { ViewerService } from "@/features/account/services/viewer-service";
export { verificationService } from "@/features/account/services/verification-service.mock";
export type { VerificationService } from "@/features/account/services/verification-service";
export { passwordResetService } from "@/features/account/services/password-reset-service.mock";
export type { PasswordResetService } from "@/features/account/services/password-reset-service";
export { profileService } from "@/features/account/services/profile-service.mock";
export type {
  ProfileRead,
  ProfileService,
} from "@/features/account/services/profile-service";
export { notificationPreferencesService } from "@/features/account/services/notification-preferences-service.mock";
export type { NotificationPreferencesService } from "@/features/account/services/notification-preferences-service";
// Picks the account services the build names (06 §7): the mocks here, swapped for their .http twins by the live build's alias.
