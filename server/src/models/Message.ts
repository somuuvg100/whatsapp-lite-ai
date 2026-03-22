import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type MessageType = "text" | "image" | "file" | "pdf";

export interface IReadReceipt {
  userId: Types.ObjectId;
  readAt: Date;
}

export interface IMessage extends Document {
  conversation: Types.ObjectId;
  sender: Types.ObjectId;
  type: MessageType;
  content: string;
  mediaUrl?: string;
  fileName?: string;
  mimeType?: string;
  /** User IDs who have received the message (delivered) — for direct/group */
  deliveredTo: Types.ObjectId[];
  readBy: IReadReceipt[];
  createdAt: Date;
  updatedAt: Date;
}

const readReceiptSchema = new Schema<IReadReceipt>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    readAt: { type: Date, required: true },
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["text", "image", "file", "pdf"],
      default: "text",
    },
    content: { type: String, default: "" },
    mediaUrl: { type: String },
    fileName: { type: String },
    mimeType: { type: String },
    deliveredTo: [{ type: Schema.Types.ObjectId, ref: "User" }],
    readBy: [readReceiptSchema],
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: -1 });

export const Message: Model<IMessage> =
  mongoose.models.Message ?? mongoose.model<IMessage>("Message", messageSchema);
