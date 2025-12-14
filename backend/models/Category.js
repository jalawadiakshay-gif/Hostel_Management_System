import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      enum: ['Plumbing', 'Electrical', 'Carpentry', 'Cleaning', 'Other'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    icon: {
      type: String,
      default: '🔧', // Emoji or icon class
    },
    complaintCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Static method to increment complaint count
categorySchema.statics.incrementCount = async function (categoryName) {
  return await this.findOneAndUpdate(
    { name: categoryName },
    { $inc: { complaintCount: 1 } },
    { new: true, upsert: true }
  );
};

// Static method to decrement complaint count
categorySchema.statics.decrementCount = async function (categoryName) {
  return await this.findOneAndUpdate(
    { name: categoryName },
    { $inc: { complaintCount: -1 } },
    { new: true }
  );
};

// Static method to get all categories with counts
categorySchema.statics.getAllWithCounts = async function () {
  return await this.find({ isActive: true }).sort({ complaintCount: -1 });
};

// Static method to initialize default categories
categorySchema.statics.initializeCategories = async function () {
  const defaultCategories = [
    { name: 'Plumbing', description: 'Water leaks, pipe issues, drainage', icon: '🚰' },
    { name: 'Electrical', description: 'Power issues, lights, switches', icon: '💡' },
    { name: 'Carpentry', description: 'Furniture, doors, windows', icon: '🪛' },
    { name: 'Cleaning', description: 'Room cleaning, waste disposal', icon: '🧹' },
    { name: 'Other', description: 'General maintenance issues', icon: '🔧' },
  ];

  for (const category of defaultCategories) {
    await this.findOneAndUpdate(
      { name: category.name },
      { $setOnInsert: category },
      { upsert: true, new: true }
    );
  }

  console.log('✅ Default categories initialized');
};

const Category = mongoose.model('Category', categorySchema);

export default Category;