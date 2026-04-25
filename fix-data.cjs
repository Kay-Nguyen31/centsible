const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/financial-manager').then(async () => {
  const userId = new ObjectId('69e0c4a117719de672d8e713');
  const catId = new ObjectId('69e0e592e801ae2966f921c9');
  const txId = new ObjectId('69e0e59b9cb8466b3f2dfedf');
  const budgetId = new ObjectId('69e0e59b9cb8466b3f2dfee0');

  await mongoose.connection.db.collection('categories').updateOne(
    { _id: catId },
    { $set: { userId: userId } }
  );

  await mongoose.connection.db.collection('transactions').updateOne(
    { _id: txId },
    { $set: { userId: userId, category: catId } }
  );

  await mongoose.connection.db.collection('budgets').updateOne(
    { _id: budgetId },
    { $set: { userId: userId, categoryId: catId } }
  );

  console.log('Fixed!');
  process.exit(0);
});