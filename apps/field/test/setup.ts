import { resetMockVault } from "@/lib/session/services/vault.mock";

afterEach(() => {
  resetMockVault();
});
// Jest set-up for the field app: the mock vault starts empty in every test.
