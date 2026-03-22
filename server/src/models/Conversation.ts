import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type ConversationType = "direct" | "group";

export interface IConversation extends Document {
  type: ConversationType;
  participants: Types.ObjectId[];
  name?: string;
  createdBy: Types.ObjectId;
  lastMessageAt: Date;
  lastMessagePreview?: string;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    type: { type: String, enum: ["direct", "group"], required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    name: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lastMessageAt: { type: Date, default: () => new Date() },
    lastMessagePreview: { type: String, default: "" },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

export const Conversation: Model<IConversation> =
  mongoose.models.Conversation ??
  mongoose.model<IConversation>("Conversation", conversationSchema);
