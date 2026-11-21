import axios from "axios";

export type SubscribeResult = "subscribed" | "already";

/**
 * Subscribes an address to the newsletter. New or unverified subscribers are
 * sent a confirmation email; verified ones are reported as already subscribed.
 */
export async function subscribeToNewsletter(
  email: string
): Promise<SubscribeResult> {
  const { data: response } = await axios.post<{
    data: { isSubscribed: boolean; isVerified: boolean };
  }>("/api/newsletters", { email });

  if (response.data.isSubscribed && response.data.isVerified) {
    return "already";
  }
  await axios.post("/api/newsletters/confirmation/send", { email });
  return "subscribed";
}

export async function unsubscribeFromNewsletter(email: string, token: string) {
  await axios.post("/api/newsletters/unsubscribe", { email, token });
}
