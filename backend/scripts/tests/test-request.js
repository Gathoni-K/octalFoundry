import { SignJWT } from "jose";
import { createSecretKey } from "crypto";
import dotenv from "dotenv";
dotenv.config();

const secretKeyUtf8 = createSecretKey(Buffer.from(process.env.SUPABASE_JWT_SECRET, "utf-8"));

async function test() {
  const jwt = await new SignJWT({ sub: '12345678-1234-1234-1234-123456789012', role: 'student' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(secretKeyUtf8);
  
  const res = await fetch("http://localhost:5000/api/roadmap/roadmaps/active", {
    headers: {
      Authorization: `Bearer ${jwt}`
    }
  });
  console.log("Status:", res.status);
  console.log("Body:", await res.text());
}
test();
