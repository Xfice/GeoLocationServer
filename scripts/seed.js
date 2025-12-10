import bcrypt from "bcryptjs";
import { getDb } from "../lib/db.js";

function main() {
	const db = getDb();
	db.exec(`
		CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			email TEXT NOT NULL UNIQUE,
			password_hash TEXT NOT NULL
		);
	`);

	const defaultEmail = "admin@example.com";
	const defaultPassword = "Password123!";
	const defaultName = "Admin User";
	const hash = bcrypt.hashSync(defaultPassword, 10);

	const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(defaultEmail);
	if (!existing) {
		db.prepare(
			"INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)"
		).run(defaultName, defaultEmail, hash);
		// eslint-disable-next-line no-console
		console.log("Seeded default user:", defaultEmail, "password:", defaultPassword);
	} else {
		// eslint-disable-next-line no-console
		console.log("Default user already exists:", defaultEmail);
	}
}

main();


