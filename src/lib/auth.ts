import { MongoError, ObjectId } from "mongodb";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { Collections, getCollection } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import type { User } from "@/types/models";

const CredentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
}

export class UnauthorizedError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export function getAuthSecret(): string | undefined {
  const rawSecret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  const trimmed = rawSecret?.trim();
  return trimmed || undefined;
}

function resolveUseSecureCookies(): boolean | undefined {
  const configuredUrl = (
    process.env.NEXTAUTH_URL ??
    process.env.AUTH_URL ??
    ""
  ).trim();
  if (!configuredUrl) {
    return undefined;
  }
  return configuredUrl.startsWith("https://");
}

const configuredUseSecureCookies = resolveUseSecureCookies();

export const authOptions: NextAuthOptions = {
  secret: getAuthSecret(),
  ...(configuredUseSecureCookies !== undefined
    ? { useSecureCookies: configuredUseSecureCookies }
    : {}),
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = CredentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const normalizedEmail = parsed.data.email.toLowerCase();

        if (!process.env.MONGODB_URI) {
          throw new Error("Authentication service is not configured.");
        }

        try {
          const users = await getCollection<User>(Collections.USERS);
          const user = await users.findOne({ email: normalizedEmail });

          if (!user || !user._id || !user.password) {
            return null;
          }

          const isValid = await verifyPassword(parsed.data.password, user.password);
          if (!isValid) {
            return null;
          }

          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            image: user.image ?? null,
          };
        } catch (error: unknown) {
          if (error instanceof MongoError) {
            console.error("Authentication lookup failed:", error.message);
            throw new Error("Authentication service is temporarily unavailable.");
          }
          throw error;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId ?? token.sub ?? "";
      }
      return session;
    },
  },
};

export async function getAdminSession(): Promise<AdminSession | null> {
  await connection();

  const secret = getAuthSecret();
  if (!secret || !process.env.MONGODB_URI) {
    return null;
  }

  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId || !ObjectId.isValid(userId)) {
    return null;
  }

  try {
    const users = await getCollection<User>(Collections.USERS);
    const adminUser = await users.findOne(
      { _id: new ObjectId(userId) },
      { projection: { name: 1, email: 1 } },
    );

    if (!adminUser || !adminUser._id) {
      return null;
    }

    return {
      userId: adminUser._id.toString(),
      email: adminUser.email,
      name: adminUser.name,
    };
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to verify admin session:", error.message);
      return null;
    }
    throw error;
  }
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}

export async function requireAdminPageSession(
  callbackPath = "/admin",
): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    const loginUrl = callbackPath
      ? `/admin/login?callbackUrl=${encodeURIComponent(callbackPath)}`
      : "/admin/login";
    redirect(loginUrl);
  }
  return session;
}
