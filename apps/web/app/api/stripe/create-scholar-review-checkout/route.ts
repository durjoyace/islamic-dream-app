import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Stripe from "stripe";

// Lazy initialization to avoid build-time errors when env vars not set
function getStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY environment variable is not configured");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2025-12-15.clover",
  });
}

interface RequestBody {
  dreamId?: string;
}

export async function POST(request: Request) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body: RequestBody = await request.json();
    const { dreamId } = body;

    const stripe = getStripeClient();

    if (!process.env.STRIPE_SCHOLAR_REVIEW_PRICE_ID) {
      throw new Error("STRIPE_SCHOLAR_REVIEW_PRICE_ID is not configured");
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Determine success and cancel URLs based on whether a specific dream is being reviewed
    const successUrl = dreamId
      ? `${appUrl}/dreams/${dreamId}?review_requested=true`
      : `${appUrl}/dreams/history?review_purchased=true`;

    const cancelUrl = dreamId
      ? `${appUrl}/dreams/${dreamId}`
      : `${appUrl}/dreams/history`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price: process.env.STRIPE_SCHOLAR_REVIEW_PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        user_id: user.id,
        product_type: "scholar_review",
        dream_id: dreamId || "",
        price_id: process.env.STRIPE_SCHOLAR_REVIEW_PRICE_ID,
      },
      client_reference_id: user.id,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Scholar review checkout session creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
