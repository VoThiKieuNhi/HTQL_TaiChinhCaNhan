import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import app from './app.js';
import { connectDB } from './config/db.js';
import { resumeAccountDeletions } from './services/accountService.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });


const PORT = process.env.PORT || 5000;
const BIND_ADDRESS = process.env.APP_BIND_HOST || '0.0.0.0';

const startServer = async () => {
  await connectDB();
  const retryDeletions = () => resumeAccountDeletions().catch(() => console.error('Account deletion cleanup pending; retry scheduled.'));
  await retryDeletions();
  setInterval(retryDeletions, 60000).unref();

 
app.listen(PORT, BIND_ADDRESS, () => {
  console.log(`Server running on ${BIND_ADDRESS}:${PORT} [${process.env.NODE_ENV || 'development'}]`);
});
};

startServer();

