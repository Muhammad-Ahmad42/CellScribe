export interface Viewer {
  email: string;
  verified: boolean;
}

export interface ViewerService {
  current(): Promise<Viewer | null>;
  beginSignIn(email: string): Promise<void>;
  startSignIn(): Promise<void>;
}
// The signed-in person as A2 needs them (A2 §6): their address and whether it is verified, or none; and a sign-in that begins.
