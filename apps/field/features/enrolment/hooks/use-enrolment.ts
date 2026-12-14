import { useRouter } from "expo-router";
import { useEffect } from "react";

import { defaultServer } from "@/lib/config/app-config";
import {
  useClearNotice,
  useOpenToday,
  useSavedServer,
} from "@/lib/session/hooks";

import { enrol, forgetAccount, retrySetUp } from "../store/enrol-actions";
import {
  patchEnrolment,
  useEnrolmentStore,
  type EnrolmentState,
} from "../store/enrolment-store";
import {
  checkScreenLock,
  connect,
  readServer,
  resetToDefaultServer,
  signIn,
} from "../store/sign-in-actions";

export const useEnrolment = <T>(select: (state: EnrolmentState) => T): T =>
  useEnrolmentStore(select);

export function useReadServerOnOpen(): void {
  const saved = useSavedServer();
  useEffect(() => {
    if (saved)
      patchEnrolment({ server: saved, customServer: saved !== defaultServer });
    void readServer();
  }, [saved]);
}

export function useEnrolmentActions() {
  const router = useRouter();
  const clearNotice = useClearNotice();
  const openToday = useOpenToday();
  const finish = (done: boolean) => {
    if (done) router.replace("/sign-in/ready");
  };
  return {
    retryServer: () => void readServer(),
    signIn: async () => {
      clearNotice();
      if (await signIn()) router.push("/sign-in/code");
    },
    openServer: () => router.push("/sign-in/server"),
    connect: async (typed: string) => {
      if (await connect(typed)) router.back();
    },
    chooseDefaultServer: async () => {
      await resetToDefaultServer();
      router.back();
    },
    switchAccount: async () => {
      forgetAccount();
      await signIn();
    },
    enrol: async (code: string) => finish(await enrol(code)),
    signInAgain: async (code: string) => {
      if (await signIn()) finish(await enrol(code));
    },
    retrySetUp: async () => finish(await retrySetUp()),
    checkScreenLock: () => void checkScreenLock(),
    openToday,
  };
}

export function useWaitCountdown(): void {
  const seconds = useEnrolmentStore((state) => state.waitSeconds);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(
      () =>
        patchEnrolment({
          waitSeconds: seconds > 1 ? seconds - 1 : null,
          banner: seconds > 1 ? { key: "rateLimited" } : null,
        }),
      1000,
    );
    return () => clearTimeout(timer);
  }, [seconds]);
}
// K1's hooks: selectors on the enrolment store, the step actions with their navigation, and the wait after too many tries.
