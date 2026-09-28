import { jwtVerify } from "jose";
import { createSecretKey } from "crypto";
import dotenv from "dotenv";
dotenv.config();

const secretKeyUtf8 = createSecretKey(Buffer.from(process.env.SUPABASE_JWT_SECRET, "utf-8"));

async function test() {
  try {
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    await jwtVerify(anonKey, secretKeyUtf8);
    console.log("Secret is correct for Buffer.from(..., 'utf-8')");
  } catch (e) {
    console.error("Buffer.from failed:", e.message);
  }
}
test();
