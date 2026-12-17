const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const archiver = require("archiver");
const { version } = require("../package.json");
const { browser } = require("../../config/dist/config.build.json");

const CRX_MAGIC = Buffer.from("Cr24", "ascii");
const CRX_VERSION = 3;
const SIGNATURE_CONTEXT = Buffer.from("CRX3 SignedData\x00", "ascii");

const getArg = (name) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
};

const encodeVarint = (value) => {
  const bytes = [];
  while (value > 0x7f) {
    bytes.push((value & 0x7f) | 0x80);
    value >>>= 7;
  }
  bytes.push(value);
  return Buffer.from(bytes);
};

const encodeLengthDelimited = (fieldNumber, data) => {
  return Buffer.concat([encodeVarint((fieldNumber << 3) | 2), encodeVarint(data.length), data]);
};

const uint32LE = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value, 0);
  return buffer;
};

const loadPrivateKey = () => {
  const keyFromEnv = process.env.CRX_PRIVATE_KEY;
  const keyFile = getArg("--key-file");

  if (keyFromEnv && keyFromEnv.trim()) {
    return keyFromEnv.replace(/\\n/g, "\n");
  }

  if (keyFile && fs.existsSync(keyFile)) {
    return fs.readFileSync(keyFile, "utf8");
  }

  console.warn(
    "WARNING: CRX_PRIVATE_KEY not provided; generating a temporary key. Extension ID will change on every build."
  );
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "der" },
  });
};

const createZipBuffer = (sourceDir) => {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const archive = archiver("zip", { zlib: { level: 9 } });

    archive.on("data", (chunk) => chunks.push(chunk));
    archive.on("warning", (err) => console.warn("Archive warning:", err));
    archive.on("error", reject);
    archive.on("end", () => resolve(Buffer.concat(chunks)));

    archive.directory(sourceDir, false);
    archive.finalize();
  });
};

const buildCrx = (zipBuffer, privateKeyOrKeyPair) => {
  let privateKey = privateKeyOrKeyPair;
  let publicKeyDer;

  if (typeof privateKeyOrKeyPair === "object") {
    privateKey = privateKeyOrKeyPair.privateKey;
    publicKeyDer = privateKeyOrKeyPair.publicKey;
  } else {
    publicKeyDer = crypto.createPublicKey(privateKey).export({ type: "spki", format: "der" });
  }

  const crxId = crypto.createHash("sha256").update(publicKeyDer).digest().subarray(0, 16);
  const signedHeaderData = encodeLengthDelimited(1, crxId);

  const signatureInput = Buffer.concat([
    SIGNATURE_CONTEXT,
    uint32LE(signedHeaderData.length),
    signedHeaderData,
    zipBuffer,
  ]);
  const signature = crypto.sign("sha256", signatureInput, privateKey);

  const proof = Buffer.concat([encodeLengthDelimited(1, publicKeyDer), encodeLengthDelimited(2, signature)]);
  const header = Buffer.concat([encodeLengthDelimited(2, proof), encodeLengthDelimited(10000, signedHeaderData)]);

  return {
    crxId,
    buffer: Buffer.concat([CRX_MAGIC, uint32LE(CRX_VERSION), uint32LE(header.length), header, zipBuffer]),
  };
};

const getExtensionId = (crxId) => {
  return crxId
    .toString("hex")
    .split("")
    .map((char) => String.fromCharCode(97 + parseInt(char, 16)))
    .join("");
};

const verifyCrx = (filePath, expectedVersion) => {
  const buffer = fs.readFileSync(filePath);

  if (buffer.subarray(0, 4).toString("ascii") !== "Cr24") {
    throw new Error("Invalid CRX magic");
  }

  const crxVersion = buffer.readUInt32LE(4);
  const headerSize = buffer.readUInt32LE(8);
  if (crxVersion !== CRX_VERSION) {
    throw new Error(`Invalid CRX version: ${crxVersion}`);
  }

  const payload = buffer.subarray(12 + headerSize);
  if (payload.subarray(0, 4).toString("hex") !== "504b0304") {
    throw new Error("CRX payload is not a zip archive");
  }

  const manifestPath = path.join("dist", "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.version !== expectedVersion) {
    throw new Error(`Manifest version ${manifest.version} does not match ${expectedVersion}`);
  }

  console.log(
    `Verified ${filePath}: ${buffer.length} bytes, header ${headerSize} bytes, zip payload ${payload.length} bytes`
  );
};

const readZipEntryNames = (buffer) => {
  const EOCD_SIGNATURE = 0x06054b50;
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 22 - 0xffff);
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid zip: EOCD not found");
  }

  const entryCount = buffer.readUInt16LE(eocdOffset + 10);
  let offset = buffer.readUInt32LE(eocdOffset + 16);
  const names = [];
  for (let i = 0; i < entryCount; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error("Invalid zip: central directory entry not found");
    }
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    names.push(buffer.toString("utf8", offset + 46, offset + 46 + nameLength));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return names;
};

const verifyZip = (filePath, expectedVersion) => {
  const buffer = fs.readFileSync(filePath);
  if (buffer.subarray(0, 4).toString("hex") !== "504b0304") {
    throw new Error("Invalid zip header");
  }

  const names = readZipEntryNames(buffer);
  if (!names.includes("manifest.json")) {
    throw new Error("Zip root is missing manifest.json");
  }

  const manifestPath = path.join("dist", "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.version !== expectedVersion) {
    throw new Error(`Manifest version ${manifest.version} does not match ${expectedVersion}`);
  }

  console.log(`Verified ${filePath}: ${buffer.length} bytes, ${names.length} entries, manifest.json at zip root`);
};

const main = async () => {
  const distDir = path.join("dist");
  const manifestPath = path.join(distDir, "manifest.json");

  if (!fs.existsSync(manifestPath)) {
    console.error("dist/manifest.json not found. Build the extension first.");
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.version !== version) {
    console.error(`dist/manifest.json version ${manifest.version} does not match package.json version ${version}`);
    process.exit(1);
  }

  const key = loadPrivateKey();
  const zipBuffer = await createZipBuffer(distDir);
  const { crxId, buffer } = buildCrx(zipBuffer, key);

  const outputDir = path.join("builds");
  fs.mkdirSync(outputDir, { recursive: true });
  const crxFile = path.join(outputDir, `requestly_v${version}.crx`);
  fs.writeFileSync(crxFile, buffer);
  verifyCrx(crxFile, version);

  const zipFile = path.join(outputDir, `requestly_v${version}.zip`);
  fs.writeFileSync(zipFile, zipBuffer);
  verifyZip(zipFile, version);

  console.log(`Generated ${crxFile}: ${buffer.length} bytes`);
  console.log(`Generated ${zipFile}: ${zipBuffer.length} bytes`);
  console.log(`Extension ID: ${getExtensionId(crxId)}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
