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

export async function POST() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const stripe = getStripeClient();

    if (!process.env.STRIPE_INTERPRETATION_PRICE_ID) {
      throw new Error("STRIPE_INTERPRETATION_PRICE_ID is not configured");
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price: process.env.STRIPE_INTERPRETATION_PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/purchase/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/purchase/cancel`,
      metadata: {
        user_id: user.id,
        product_type: "interpretation_credit",
        price_id: process.env.STRIPE_INTERPRETATION_PRICE_ID,
      },
      client_reference_id: user.id,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe session creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
