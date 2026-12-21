import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';

const password = randomBytes(24).toString('base64url');
try {
  writeFileSync('.env.local','ADMIN_PASSWORD='+password+'\n',{flag:'wx',mode:0o600});
  console.log('Admin login: admin\nPassword: '+password+'\nSaved locally in .env.local');
} catch (error) {
  if(error.code !== 'EEXIST') throw error;
  console.log('Existing .env.local preserved. Check ADMIN_PASSWORD in that file.');
}
