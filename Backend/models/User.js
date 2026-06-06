import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: ['POP', 'HOD', 'COORDINATOR'],
    },
    popId: { type: String, unique: true, sparse: true },
    employeeId: { type: String, unique: true, sparse: true },
    department: { type: String },
    phone: { type: String },
    designation: { type: String },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
    },
    profileImageId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfileImage' },
    lastLogin: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'users' }
);

userSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model('User', userSchema);
