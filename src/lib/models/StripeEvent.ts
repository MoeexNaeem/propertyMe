import mongoose, { Document, Model, Schema } from "mongoose";

/**
 * StripeEvent
 *
 * Used to make our /api/webhooks/stripe handler idempotent. Stripe will retry
 * webhooks until it gets a 2xx response, and the same event id can arrive
 * multiple times. Before processing, we try to insert a document with the
 * event id. If insert fails on the unique index, we know we have already
 * processed (or are concurrently processing) the event and we skip.
 *
 * The TTL index drops rows automatically after 30 days so this collection
 * does not grow unbounded.
 */

export interface IStripeEvent {
  eventId: string;
  type: string;
  livemode: boolean;
  receivedAt: Date;
}

export interface IStripeEventDocument extends IStripeEvent, Document {}

const StripeEventSchema = new Schema<IStripeEventDocument>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    type: { type: String, required: true, index: true },
    livemode: { type: Boolean, required: true, default: false },
    receivedAt: { type: Date, required: true, default: () => new Date() },
  },
  { collection: "stripeEvents" }
);

// Auto-expire records after 30 days (Stripe never retries beyond that window)
StripeEventSchema.index({ receivedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export const StripeEvent: Model<IStripeEventDocument> =
  mongoose.models.StripeEvent ||
  mongoose.model<IStripeEventDocument>("StripeEvent", StripeEventSchema);

export default StripeEvent;
