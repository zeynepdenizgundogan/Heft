/** Whether something could not be kept because Cloudflare has no room left. */
export const isFull = (error: unknown): boolean =>
  /SQLITE_FULL|disk is full|storage limit|exceeded.*storage/i.test(String(error));

/** Says no, with a reason the app can explain. */
export function refuse(status: number, problem: string): Response {
  return Response.json({ problem }, { status });
}
