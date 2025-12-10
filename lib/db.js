import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let dbInstance = null;

export function getDb() {
	if (dbInstance) return dbInstance;
	const dataDir = path.resolve(__dirname, "..", "data");
	if (!fs.existsSync(dataDir)) {
		fs.mkdirSync(dataDir, { recursive: true });
	}
	const dbPath = path.join(dataDir, "app.db");
	dbInstance = new Database(dbPath);
	dbInstance.pragma("journal_mode = WAL");
	return dbInstance;
}


