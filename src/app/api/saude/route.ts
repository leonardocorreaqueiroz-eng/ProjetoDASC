import { obterDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = obterDb();

    await db.$queryRaw`SELECT 1`;

    return Response.json(
      { status: "ok", banco: "conectado" },
      { status: 200 },
    );
  } catch {
    return Response.json(
      { status: "indisponivel", banco: "desconectado" },
      { status: 503 },
    );
  }
}