import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String },
    title: { type: String },
    message: { type: String },
    relatedEntityType: {
      type: String,
      enum: ['LECTURE', 'PAYMENT', 'USER'],
    },
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId },
    actionUrl: { type: String },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'notifications' }
);

export default mongoose.model('Notification', notificationSchema);
