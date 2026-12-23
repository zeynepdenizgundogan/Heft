/** Says no, with a reason the app can explain. */
export function refuse(status: number, problem: string): Response {
  return Response.json({ problem }, { status });
}
