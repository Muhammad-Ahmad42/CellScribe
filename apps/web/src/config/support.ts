export interface DeploymentAddresses {
  supportUrl: string | undefined;
  statusUrl: string | undefined;
}

export const DEPLOYMENT_ADDRESSES: DeploymentAddresses = {
  supportUrl: process.env.NEXT_PUBLIC_CELLSCRIBE_SUPPORT_URL,
  statusUrl: process.env.NEXT_PUBLIC_CELLSCRIBE_STATUS_URL,
};
// The build's support and status addresses (P97), read only by the live public settings service until 06 Q24 serves them in Phase 4.
