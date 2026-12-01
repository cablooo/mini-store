import { createApp } from './app';
import { config } from './config';
import { openDatabase } from './db';

const app = createApp(openDatabase(config.dbPath));

app.listen(config.port, () => {
  console.log(`Kiln store API listening on http://localhost:${config.port}`);
  console.log(`SQLite database: ${config.dbPath}`);
});
