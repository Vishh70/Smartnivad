import { Deal, SocialPostQueue } from "@prisma/client";
import { SocialProvider, ProviderResult } from "./interface";
import { formatNumber } from "@/lib/format";

/**
 * WhatsApp Business Cloud API adapter.
 * Requires WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_RECIPIENT_ID (channel/broadcast/opted-in group).
 */
export class WhatsAppProvider implements SocialProvider {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async publish(deal: Deal, _job: SocialPostQueue): Promise<ProviderResult> {
    const token = process.env.WHATSAPP_CLOUD_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const recipient = process.env.WHATSAPP_RECIPIENT_ID;
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || "https://smartnivad.vercel.app";

    if (!token || !phoneNumberId || !recipient) {
      return {
        success: false,
        error:
          "WhatsApp Business API credentials not configured (WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_RECIPIENT_ID).",
      };
    }

    const dealUrl = `${siteUrl}/product/${deal.slug}`;
    const bodyText = [
      deal.dealType === "HOT"
        ? "🔥 *HOT DEAL ON SMARTNIVAD*"
        : "⚡ *New Deal on SmartNivad*",
      "",
      `*${deal.title}*`,
      `💰 Price: ₹${formatNumber(deal.currentPrice)}${deal.originalPrice > deal.currentPrice ? ` (MRP ₹${formatNumber(deal.originalPrice)})` : ""}`,
      deal.discount > 0 ? `🏷️ Discount: ${deal.discount}% OFF` : "",
      `👉 Grab Deal: ${dealUrl}`,
      "",
      "Reply STOP to unsubscribe from deal alerts.",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const response = await fetch(
        `https://graph.facebook.com/v20.0/${encodeURIComponent(phoneNumberId)}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipient,
            type: "text",
            text: {
              preview_url: true,
              body: bodyText,
            },
          }),
        },
      );

      const data = await response.json();
      if (!response.ok) {
        return {
          success: false,
          error:
            data?.error?.message || `WhatsApp API error (${response.status})`,
          data,
        };
      }

      return { success: true, data };
    } catch (error: unknown) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "WhatsApp API connection failed",
      };
    }
  }
}
