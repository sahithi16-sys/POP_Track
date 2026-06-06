import mongoose from 'mongoose';

const userProfileImageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    imageBase64: { type: String },
    fileType: { type: String },
    fileSize: { type: Number },
    uploadedAt: { type: Date, default: Date.now },
  },
  { collection: 'userProfileImages' }
);

export default mongoose.model('UserProfileImage', userProfileImageSchema);
