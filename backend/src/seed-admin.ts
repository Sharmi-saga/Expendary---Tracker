import { PASSWORD_MESSAGE, PASSWORD_REGEX } from './common/validators/password';
import * as dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
import * as mongoose from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import { UserSchema } from './users/schemas/user.schema';

dotenv.config();

async function run() {
  const uri = process.env.MONGODB_URI;
  const email = (process.env.SUPERADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.SUPERADMIN_PASSWORD || '';
  const name = process.env.SUPERADMIN_NAME || 'Super Admin';

  if (!uri) throw new Error('MONGODB_URI is not set in backend/.env');
  if (!email) throw new Error('SUPERADMIN_EMAIL is not set in backend/.env');
  if (!PASSWORD_REGEX.test(password)) throw new Error('SUPERADMIN_PASSWORD: ' + PASSWORD_MESSAGE);

  console.log('Connecting to MongoDB (waits up to 20 seconds)...');
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });
  } catch (e: any) {
    console.error('\nCOULD NOT CONNECT: ' + (e.message || e));
    console.error('Most likely: Atlas Network Access does not allow your IP, or the password in MONGODB_URI is wrong.');
    process.exit(1);
  }
  console.log('Connected.');
  const User = mongoose.model('User', UserSchema);
  const passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10));

  const existing = await User.findOne({ email });
  if (existing) {
    existing.set({ systemRole: 'superadmin', isActive: true, passwordHash });
    await existing.save();
    console.log(`Updated existing user ${email} -> super admin (password reset to the .env value).`);
  } else {
    await User.create({ name, email, passwordHash, role: 'Super Admin', systemRole: 'superadmin', isActive: true });
    console.log(`Created super admin ${email}.`);
  }
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
