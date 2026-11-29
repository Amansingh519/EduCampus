import "dotenv/config";
import dns from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.log("FAIL: MONGODB_URI .env mein missing hai");
  process.exit(1);
}

// URI ke hosts extract karta hai; password print nahi hota
const authority = uri.split("://")[1]?.split("/")[0];
const hostPart = authority?.substring(authority.lastIndexOf("@") + 1);
const hosts = hostPart?.split(",").map((entry) => {
  const [host, port] = entry.split(":");
  return { host, port: Number(port || 27017) };
});

console.log("\n--- ENVIRONMENT ---");
console.log("Node:", process.version);
console.log("OpenSSL:", process.versions.openssl);
console.log("MongoDB driver:", (await import("mongodb")).version || "loaded");

if (!hosts?.length) {
  console.log("FAIL: URI se hosts parse nahi hue");
  process.exit(1);
}

for (const { host, port } of hosts) {
  console.log(`\n--- ${host}:${port} ---`);

  // 1. DNS
  try {
    const addresses = await dns.lookup(host, { all: true });
    console.log("DNS PASS:", addresses.map((x) => x.address).join(", "));
  } catch (e) {
    console.log("DNS FAIL:", e.code, e.message);
    continue;
  }

  // 2. TCP
  await new Promise((resolve) => {
    const socket = net.connect({ host, port, timeout: 8000 });

    socket.once("connect", () => {
      console.log("TCP PASS: port reachable");
      socket.destroy();
      resolve();
    });

    socket.once("timeout", () => {
      console.log("TCP FAIL: timeout");
      socket.destroy();
      resolve();
    });

    socket.once("error", (e) => {
      console.log("TCP FAIL:", e.code, e.message);
      resolve();
    });
  });

  // 3. TLS handshake
  await new Promise((resolve) => {
    const socket = tls.connect({
      host,
      port,
      servername: host,
      minVersion: "TLSv1.2",
      timeout: 10000,
    });

    socket.once("secureConnect", () => {
      console.log("TLS PASS:", socket.getProtocol());
      console.log("Certificate authorized:", socket.authorized);
      socket.end();
      resolve();
    });

    socket.once("timeout", () => {
      console.log("TLS FAIL: timeout");
      socket.destroy();
      resolve();
    });

    socket.once("error", (e) => {
      console.log("TLS FAIL:", e.code, e.message);
      resolve();
    });
  });
}

// 4. MongoDB authentication / handshake / ping
console.log("\n--- MONGODB DRIVER ---");
const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 12000,
  connectTimeoutMS: 10000,
});

try {
  await client.connect();
  console.log("MongoDB CONNECT PASS");
  console.log("Ping:", await client.db("admin").command({ ping: 1 }));
} catch (e) {
  console.log("MongoDB CONNECT FAIL:", e.name);
  console.log("Message:", e.message);

  if (e.reason?.servers) {
    for (const [host, server] of e.reason.servers) {
      console.log("Server:", host);
      console.log("Server error:", server.error?.message);
    }
  }
} finally {
  await client.close().catch(() => {});
}