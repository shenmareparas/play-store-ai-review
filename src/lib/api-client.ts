type Responses = {
  "generate-reply": {
    replyText: string;
    translatedReplyText?: string;
    model: string;
    fallbackReason?: string;
  };
  "push-reply": { success: boolean; pushedAt: string };
  themes: { summary: string };
};
export async function request<Route extends keyof Responses>(
  route: Route,
  body: object,
): Promise<Responses[Route]> {
  const res = await fetch("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || data.success === false)
    throw Error(data.error || "Request failed. Check your settings and retry.");
  return data;
}
