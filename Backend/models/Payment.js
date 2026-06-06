import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    lectureId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lecture',
      required: true,
      unique: true,
    },
    popId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    popName: { type: String },
    coordinatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['TO_BE_PAID', 'CONFIRMATION_PENDING', 'COMPLETED', 'CANCELLED'],
      default: 'TO_BE_PAID',
    },
    paidByCoordinatorAt: { type: Date },
    receivedByPOPAt: { type: Date },
    paymentMode: { type: String },
    transactionReference: { type: String },
    remarks: { type: String },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'payments' }
);

paymentSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model('Payment', paymentSchema);
