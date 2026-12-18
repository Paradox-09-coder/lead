import mongoose, { Schema } from "mongoose";

// One subscription payment, recorded when an admin activates or extends a client's subscription.
export interface PaymentDocument extends mongoose.Document {
  user: mongoose.Types.ObjectId;
  months: number;
  amount: number;
  grantedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const paymentSchema = new Schema<PaymentDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    months: { type: Number, required: true },
    amount: { type: Number, required: true },
    grantedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export const Payment =
  (mongoose.models.Payment as mongoose.Model<PaymentDocument>) ??
  mongoose.model<PaymentDocument>("Payment", paymentSchema);
