import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import axios from "axios";
import bcrypt from "bcryptjs";
import { getDb } from "./lib/db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";
const WEB_ORIGIN = process.env.WEB_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: WEB_ORIGIN, credentials: true }));
app.use(express.json());

function requireAuth(req, res, next) {
	const header = req.headers.authorization || "";
	const token = header.startsWith("Bearer ") ? header.slice(7) : null;
	if (!token) {
		return res.status(401).json({ message: "Missing token" });
	}
	try {
		const payload = jwt.verify(token, JWT_SECRET);
		req.user = payload;
		return next();
	} catch {
		return res.status(401).json({ message: "Invalid token" });
	}
}

app.get("/api/health", (req, res) => {
	return res.json({ status: "ok" });
});

app.post("/api/login", (req, res) => {
	const { email, password } = req.body || {};
	if (!email || !password) {
		return res.status(400).json({ message: "Email and password are required" });
	}
	try {
		const db = getDb();
		const user = db
			.prepare("SELECT id, email, name, password_hash FROM users WHERE email = ?")
			.get(email);
		if (!user) {
			return res.status(401).json({ message: "Invalid credentials" });
		}
		const ok = bcrypt.compareSync(password, user.password_hash);
		if (!ok) {
			return res.status(401).json({ message: "Invalid credentials" });
		}
		const token = jwt.sign(
			{ id: user.id, email: user.email, name: user.name },
			JWT_SECRET,
			{ expiresIn: "1d" }
		);
		return res.json({
			token,
			user: { id: user.id, email: user.email, name: user.name }
		});
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error("Login error:", err);
		return res.status(500).json({ message: "Server error" });
	}
});

app.get("/api/me", requireAuth, (req, res) => {
	return res.json({ user: req.user });
});

app.get("/api/geo", requireAuth, async (req, res) => {
	const { ip } = req.query;
	const token = process.env.IPINFO_TOKEN;
	const base = "https://ipinfo.io";
	const url = ip ? `${base}/${encodeURIComponent(ip)}/geo` : `${base}/geo`;
	const params = token ? { token } : undefined;
	try {
		const { data } = await axios.get(url, { params, timeout: 8000 });
		return res.json(data);
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error("ipinfo error:", err?.response?.status, err?.message);
		const status = err?.response?.status || 500;
		return res.status(status).json({ message: "Failed to fetch geolocation" });
	}
});

app.listen(PORT, () => {
	// eslint-disable-next-line no-console
	console.log(`API listening on http://localhost:${PORT}`);
});


