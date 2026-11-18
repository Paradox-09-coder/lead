// One-off script: create or promote an admin account.
// Run with Railway env injected: `railway run --service leadsync -- node scripts/create-admin.mjs <email> <password> [fullName]`
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const [, , email, password, fullName = "Admin"] = process.argv;
if (!email || !password) {
  console.error("Usage: node create-admin.mjs <email> <password> [fullName]");
  process.exit(1);
}

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error("MONGO_URI not set in environment");
  process.exit(1);
}

const userSchema = new mongoose.Schema(
  {
    fullName: String,
    email: { type: String, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true },
    telegramId: { type: String, unique: true, sparse: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
  },
  { timestamps: true },
);

async function main() {
  await mongoose.connect(uri);
  const User = mongoose.models.User ?? mongoose.model("User", userSchema);

  const hashed = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email: email.toLowerCase() });

  if (existing) {
    existing.role = "admin";
    existing.password = hashed;
    await existing.save();
    console.log(`UPDATED existing user ${email} -> role=admin, password reset`);
  } else {
    await User.create({
      fullName,
      email: email.toLowerCase(),
      password: hashed,
      role: "admin",
    });
    console.log(`CREATED new admin user ${email}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("FAILED:", err.message);
  process.exit(1);
});
