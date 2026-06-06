import mongoose from 'mongoose';

const lectureSchema = new mongoose.Schema(
  {
    lectureName: { type: String },
    popId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    popName: { type: String },
    coordinatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    department: { type: String },
    lectureDate: { type: Date },
    status: {
      type: String,
      enum: ['UPCOMING', 'COMPLETED', 'CANCELLED'],
      default: 'UPCOMING',
    },
    conceptsExplained: { type: String },
    subject: { type: String, default: "N/A" },
    subjectCode: { type: String, default: "N/A" },
    teachingHours: { type: Number, default: 1 },
    numberOfDays: { type: Number, default: 1 },
    attendeesCount: { type: Number },
    attendeesList: [{ type: String }],
    isCompletedByPOP: { type: Boolean, default: false },
    amountPerSession: { type: Number, default: 10000 },
    isDraft: { type: Boolean, default: false },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId },
    cancellationReason: { type: String },
    lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'lectures' }
);

lectureSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model('Lecture', lectureSchema);
