import * as fs from 'fs';
import * as path from 'path';

const LOG_FILE = path.join(__dirname, '../../auth-debug.log');

function logToFile(message: string, data?: any) {
  const timestamp = new Date().toISOString();
  let logMessage = `[${timestamp}] ${message}\n`;
  
  if (data) {
    logMessage += `Data: ${JSON.stringify(data, null, 2)}\n`;
  }
  
  logMessage += '\n';
  
  fs.appendFileSync(LOG_FILE, logMessage, 'utf-8');
}

export { logToFile };
