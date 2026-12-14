// Generates a ZEGOCLOUD "token04" on the server, so the ServerSecret never reaches the browser.
// Follows the token04 format from ZEGOCLOUD's official server assistant:
// AES-CBC(secret as key, random 16 char IV) over a JSON payload, then base64 with a "04" prefix.
const crypto = require("crypto");

function generateToken04(appId, userId, secret, effectiveTimeInSeconds, payload = "") {
  if (!appId || !Number.isInteger(appId)) throw new Error("ZEGO_APP_ID must be a number");
  if (!userId) throw new Error("userId is required");
  if (![16, 24, 32].includes(Buffer.byteLength(secret || ""))) {
    throw new Error("ZEGO_SERVER_SECRET must be 16, 24 or 32 characters long");
  }

  const createTime = Math.floor(Date.now() / 1000);
  const tokenInfo = {
    app_id: appId,
    user_id: userId,
    nonce: crypto.randomInt(-2147483648, 2147483647),
    ctime: createTime,
    expire: createTime + effectiveTimeInSeconds,
    payload,
  };

  const iv = crypto.randomBytes(16).toString("hex").slice(0, 16);
  const algorithm = `aes-${Buffer.byteLength(secret) * 8}-cbc`;
  const cipher = crypto.createCipheriv(algorithm, secret, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokenInfo), "utf8"), cipher.final()]);

  const expireBuf = Buffer.alloc(8);
  expireBuf.writeBigInt64BE(BigInt(tokenInfo.expire));
  const ivLen = Buffer.alloc(2);
  ivLen.writeUInt16BE(iv.length);
  const encLen = Buffer.alloc(2);
  encLen.writeUInt16BE(encrypted.length);

  return "04" + Buffer.concat([expireBuf, ivLen, Buffer.from(iv), encLen, encrypted]).toString("base64");
}

module.exports = { generateToken04 };
