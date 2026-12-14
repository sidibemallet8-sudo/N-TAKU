export interface AuthenticatedUser {
  uid: string;
  emailVerified: boolean;
  authTime?: number;
  isAdmin: boolean;
  claims: Record<string, unknown>;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthenticatedUser;
    }
  }
}
